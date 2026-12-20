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

  log="$work/$name.jsonl"
  (cd "$dir" && claude -p "$prompt" --model "$model" --max-turns 6 --setting-sources project \
    --strict-mcp-config --no-session-persistence --output-format stream-json --verbose \
    --allowedTools "Skill" "Read" "Glob" "Grep" "Bash(nomiss:*)" >"$log" 2>&1)

  ran=no
  grep -qE '"skills":\[[^]]*"nomiss"' "$log" && grep -q '"type":"assistant"' "$log" && ran=yes
  used=no
  grep -qE '"name":"Skill","input":\{"skill":"nomiss' "$log" && used=yes
  inited=no
  grep -qE '"command":"[^"]*nomiss init' "$log" && inited=yes
  if [ "$ran" = yes ] && { { [ "$expect" = use ] && [ "$used" = yes ]; } || { [ "$expect" = skip ] && [ "$used" = no ] && [ "$inited" = no ]; }; }; then
    echo "pass  $name: skill used=$used"
  else
    echo "FAIL  $name: expected $expect, agent ran with the skill=$ran, skill used=$used, nomiss init run=$inited"
    cp "$log" "/tmp/nomiss-agent-$name.jsonl" && echo "      transcript: /tmp/nomiss-agent-$name.jsonl"
    failed=1
  fi
done
exit $failed
