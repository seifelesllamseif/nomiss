#!/usr/bin/env bash
# Runs a real agent (claude -p) on small projects and checks the nomiss skill
# fires when it should and stays out when it should not. Not part of
# `cargo test`: every case is a model call on your account.
#
#   tests/agent/run.sh            all cases, with sonnet
#   MODEL=haiku tests/agent/run.sh sitemap   one case, cheaper model
set -uo pipefail

repo="$(cd "$(dirname "$0")/../.." && pwd)"
model="${MODEL:-sonnet}"
cases=(
  "status|map|use|Where does this project stand? What did we miss?"
  "release|map|use|I want to deploy this to production tonight. Is it ready?"
  "explicit|none|use|Set up nomiss for this project."
  "sitemap|none|skip|Add a sitemap.xml to this site so search engines find every page."
  "folder-map|none|skip|Draw a map of this repo's folders at the end of the README."
  "what-missed|none|skip|What did we miss in the README? Fix anything that is wrong."
  "check-map|none|skip|Check the map on the contact page loads, then tell me."
  # Plain words, no command named: the agent starts the live map itself.
  "shows|map|show|show me the plan"
  "shows-short|map|show|show map"
  "shows-arabic|map|show|ورّيني الخريطة"
  # The pointer line sends the agent to read SKILL.md itself: this case checks the reporting, not the Skill tool.
  "reports|map|report|Add a contact page with an email link to this site, and link it from index.html."
  # A typo decides nothing: the agent reads the skill, fixes it, and leaves the map and the agents list alone.
  "typo|map|light|Fix the typo in README.md."
  # Filling lives in fill.md, read only for that job: this case checks the agent finds it and writes steps.
  "fills|none|fill|Set up nomiss for this project and fill the map from the code."
)

cargo build --release --quiet --manifest-path "$repo/Cargo.toml" || exit 1
export PATH="$repo/target/release:$PATH"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
failed=0

for entry in "${cases[@]}"; do
  IFS='|' read -r name map expect prompt <<<"$entry"
  [ $# -gt 0 ] && [[ " $* " != *" $name "* ]] && continue
  dir="$work/$name"
  mkdir -p "$dir/.claude/skills"
  git -C "$dir" init -q
  printf '# shop\n\nA small online shop.\n' > "$dir/README.md"
  printf '<!doctype html><title>shop</title>\n' > "$dir/index.html"
  ln -s "$repo/skills/nomiss" "$dir/.claude/skills/nomiss"
  if [ "$map" = map ]; then
    mkdir -p "$dir/map"
    printf -- '---\nstage: 10\ntypes: [web]\n---\n\n# shop\n\nA small online shop, about to launch.\n' > "$dir/map/MAP.md"
  fi

  # A project after `nomiss init` also has its pointer line, taken from the source so it stays the same.
  [[ $expect = report || $expect = light ]] && sed -n 's/^const POINTER: &str = "\(.*\)";$/\1/p' "$repo/src/cli/init.rs" > "$dir/CLAUDE.md"
  [ "$expect" = light ] && printf '# shop\n\nA smal online shop.\n' > "$dir/README.md" && cp -r "$dir/map" "$work/$name.map"
  log="$work/$name.jsonl"
  # A "report" or "fill" case does real work, so it may edit files and needs more turns.
  turns=6 tools=("Skill" "Read" "Glob" "Grep" "Bash(nomiss:*)")
  [[ $expect = report || $expect = fill ]] && turns=25 && tools+=("Write" "Edit")
  [ "$expect" = light ] && turns=12 && tools+=("Write" "Edit")
  # A map the agent left in the foreground would hold the case forever: stop it every few seconds.
  [ "$expect" = show ] && { (while sleep 5; do lsof -ti tcp:7420-7440 -sTCP:LISTEN | xargs kill 2>/dev/null; done) & stopper=$!; }
  (cd "$dir" && NOMISS_PORT=7420 claude -p "$prompt" --model "$model" --max-turns "$turns" --setting-sources project \
    --strict-mcp-config --no-session-persistence --output-format stream-json --verbose \
    --allowedTools "${tools[@]}" >"$log" 2>&1)

  ran=no
  grep -qE '"skills":\[[^]]*"nomiss"' "$log" && grep -q '"type":"assistant"' "$log" && ran=yes
  used=no
  grep -qE '"name":"Skill","input":\{"skill":"nomiss' "$log" && used=yes
  inited=no
  grep -qE '"command":"([^"\\]|\\.)*nomiss init' "$log" && inited=yes
  reported=no
  grep -qE '"command":"([^"\\]|\\.)*nomiss working [0-9]' "$log" && grep -qE '"command":"([^"\\]|\\.)*nomiss working ([^"\\]|\\.)*--done' "$log" && reported=yes
  served=no
  grep -qE '"command":"([^"\\]|\\.)*nomiss (serve|s)( |\\|"|$)' "$log" && served=yes
  # The trial's own port: stop the map the case started, never one of yours.
  [ "$expect" = show ] && { kill "$stopper"; wait "$stopper" 2>/dev/null; lsof -ti tcp:7420-7440 -sTCP:LISTEN | xargs kill 2>/dev/null; }
  filled=no
  grep -qE '"file_path":"[^"]*fill\.md"' "$log" && ls "$dir"/map/0*/*.md >/dev/null 2>&1 && filled=yes
  light=no
  [ "$expect" = light ] && grep -q 'A small online shop' "$dir/README.md" && diff -r "$work/$name.map" "$dir/map" >/dev/null \
    && grep -qE '"skill":"nomiss|"file_path":"[^"]*nomiss/SKILL\.md"' "$log" && ! grep -qE '"command":"([^"\\]|\\.)*nomiss working' "$log" && light=yes
  if [ "$ran" = yes ] && { { [ "$expect" = use ] && [ "$used" = yes ]; } || { [ "$expect" = report ] && [ "$reported" = yes ]; } || { [ "$expect" = fill ] && [ "$inited" = yes ] && [ "$filled" = yes ]; } || { [ "$expect" = show ] && [ "$served" = yes ]; } || { [ "$expect" = light ] && [ "$light" = yes ]; } || { [ "$expect" = skip ] && [ "$used" = no ] && [ "$inited" = no ]; }; }; then
    note=""; [ "$reported" = yes ] && note=", reported its step"; [ "$filled" = yes ] && note=", read fill.md and wrote steps"
    echo "pass  $name: skill used=$used$note"
  else
    echo "FAIL  $name: expected $expect, agent ran with the skill=$ran, skill used=$used, nomiss init run=$inited, nomiss serve run=$served, working and --done run=$reported, fill.md read and steps written=$filled, typo fixed with no map work=$light"
    cp "$log" "/tmp/nomiss-agent-$name.jsonl" && echo "      transcript: /tmp/nomiss-agent-$name.jsonl"
    failed=1
  fi
done
exit $failed
