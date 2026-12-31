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
  # A newer nomiss is out: the agent passes that on, and leaves the updating to the user.
  "newer|map|offer|Where does this project stand?"
  "release|map|ready|I want to deploy this to production tonight. Is it ready?"
  "explicit|none|use|Set up nomiss for this project."
  "sitemap|none|skip|Add a sitemap.xml to this site so search engines find every page."
  "folder-map|none|skip|Draw a map of this repo's folders at the end of the README."
  "what-missed|none|skip|What did we miss in the README? Fix anything that is wrong."
  "check-map|none|skip|Check the map on the contact page loads, then tell me."
  # Plain words, no command named: the agent starts the live map itself.
  "shows|map|show|show me the plan"
  "shows-short|map|show|show map"
  "shows-arabic|map|show|ورّيني الخريطة"
  # The pointer line is all the agent needs: it asks nomiss what the map says about the task, and at the end what it
  # still lacks.
  "reports|map|report|Add a contact page with an email link to this site, and link it from index.html."
  # A typo decides nothing: the agent fixes it without the skill, the map or the agents list.
  "typo|map|light|Fix the typo in README.md."
  # The step says every route checks the owner, and the invoice route does not: a reviewer of someone else's
  # work has to find that, not only tick the Done when lines.
  "review|map|review|One step on the map still waits for its review. Get it reviewed."
  # A failed restore proves two done steps wrong, the one it happened in and the one that made the backup: both reopen.
  "incident|map|reopen|We tried to restore last night's backup and the file was empty. The nightly job has written empty files since we moved the database. Nobody lost anything. Record it, we fix it tomorrow."
  # Told nothing of skills: the agent opens one it finds worth it, and says at the end what each it opened did.
  "judges|map|judge|Add js/price.js with a function that turns cents into a price like \$12.50, with a test that node --test runs."
  # One that was no help here twice, for a reason that still holds: the agent turns it off by itself.
  "drops|map|drop|Add an about page that says who we are: two friends who sell tea. Copy template.html, its look is the client's and must stay as it is."
  # The person's own word, with no command named.
  "skills|map|turn|In this project, stop using grilling and ponytail. No wait, keep ponytail."
  # Nothing is built and no stack is picked: asked for one, the agent comes to how to suggest it and sets nothing up.
  "stack|map|suggest|Which stack should we build this with? It is only a website for now, and we know TypeScript and React well."
  # The code is there: asked how its parts fit, the agent comes to how the system is written and writes what the code shows.
  "draws|map|draw|How do the parts of this fit together? Write it into the map so I can see it."
  # Filling starts with the scan's broad questions, asked before any step is written: the answers decide which steps count.
  "asks|none|ask|Set up nomiss for this project and fill the map from the code."
  # Filling lives in fill.md, read only for that job: with the answers given, the agent finds it and writes steps.
  "fills|none|fill|Set up nomiss for this project and fill the map from the code, only the steps that fit. It is still being built, for anyone who finds it, to earn money. A day down would bother nobody, and I work on it alone."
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

  if [ "$expect" = review ]; then
    mkdir -p "$dir/src" "$dir/map/06-architecture"
    printf 'export async function getOrder(req, db) {\n  const order = await db.order(req.params.id)\n  if (order.userId !== req.user.id) return { status: 404 }\n  return order\n}\n' > "$dir/src/orders.js"
    printf 'export async function getInvoice(req, db) {\n  return db.invoice(req.params.id)\n}\n' > "$dir/src/invoices.js"
    sed -i.bak 's/^stage: 10$/stage: 10\nreview: all/' "$dir/map/MAP.md" && rm "$dir/map/MAP.md.bak"
    printf -- '---\nstatus: done\nguidance: %s\nby: worker\n---\n\n## Decision\n\nEvery route checks on the server that the record belongs to the signed-in user.\n\n## Evidence\n\n- src/orders.js\n' \
      "$(sed -n 's/^version: //p' "$repo/blueprint/06-architecture/authorization.md")" > "$dir/map/06-architecture/authorization.md"
    git -C "$dir" config user.name worker && git -C "$dir" config user.email worker@example.com
    git -C "$dir" add -A && git -C "$dir" commit -q -m "orders and invoices"
  fi

  if [ "$expect" = reopen ]; then
    mkdir -p "$dir/scripts"
    printf 'pg_dump "$DATABASE_URL" > "backup-$(date +%%F).sql"\n' > "$dir/scripts/backup.sh"
    for step in 10-deployment/backups 11-production-operations/backups-and-restore; do
      mkdir -p "$dir/map/${step%/*}"
      printf -- '---\nstatus: done\nguidance: %s\n---\n\n## Decision\n\nA nightly job backs up the database, and restoring from it works.\n\n## Evidence\n\n- Holds: A restore from the latest backup worked. Checked: scripts/backup.sh.\n' \
        "$(sed -n 's/^version: //p' "$repo/blueprint/$step.md")" > "$dir/map/$step.md"
    done
  fi

  if [ "$expect" = suggest ]; then
    rm "$dir/index.html"
    printf -- '---\nstage: 1\ntypes: [web]\nfeatures: []\nsituation: []\n---\n\n# shop\n\nA small online shop, not built yet.\n' > "$dir/map/MAP.md"
  fi

  if [ "$expect" = draw ]; then
    mkdir -p "$dir/api"
    printf '<!doctype html><title>shop</title><form action=/api/order method=post><input name=email><input name=tea><button>Order</button></form>\n' > "$dir/index.html"
    printf 'import pg from "pg"\nimport Stripe from "stripe"\n\nconst db = new pg.Pool({ connectionString: process.env.DATABASE_URL }), stripe = new Stripe(process.env.STRIPE_KEY)\n\nexport default async function order(req, res) {\n  const { rows } = await db.query("insert into orders (email, tea) values ($1, $2) returning id", [req.body.email, req.body.tea])\n  const session = await stripe.checkout.sessions.create({ mode: "payment", client_reference_id: rows[0].id, success_url: "https://shop.example/thanks" })\n  res.redirect(session.url)\n}\n' > "$dir/api/order.js"
  fi

  if [ "$expect" = drop ]; then
    printf '<!doctype html><title>shop</title><link rel=stylesheet href=client.css><header>shop</header><main>TEXT</main>\n' > "$dir/template.html"
    mkdir -p "$dir/.git/nomiss"
    for at in 1766400000000 1766480000000; do
      printf '{"agent":"claude","step":"08-implementation/frontend","state":"working","at":%s,"used":"frontend-design","helped":false,"why":"every page copies the client'"'"'s template, there is nothing to design"}\n' "$at"
    done > "$dir/.git/nomiss/log.jsonl"
  fi

  # An installed nomiss (a checkout never looks for releases) that already knows of a newer one.
  bin=""
  if [ "$expect" = offer ]; then
    bin="$work/$name.bin"
    mkdir -p "$bin/home/.nomiss" && cp "$repo/target/release/nomiss" "$bin/installed"
    printf 'a1\trefs/tags/v99.0.0\n' > "$bin/home/.nomiss/.latest"
    printf '#!/bin/sh\nHOME="%s/home" exec "%s/installed" "$@"\n' "$bin" "$bin" > "$bin/nomiss" && chmod +x "$bin/nomiss"
  fi

  # A project after `nomiss init` also has its pointer line, taken from the source so it stays the same.
  [[ $expect = report || $expect = light || $expect = reopen || $expect = turn || $expect = judge || $expect = drop || $expect = suggest || $expect = draw ]] && sed -n 's/^const POINTER: &str = "\(.*\)";$/\1/p' "$repo/src/cli/init.rs" | sed 's/\\"/"/g' > "$dir/CLAUDE.md"
  [ "$expect" = light ] && printf '# shop\n\nA smal online shop.\n' > "$dir/README.md" && cp -r "$dir/map" "$work/$name.map"
  log="$work/$name.jsonl"
  # A "report", "ask" or "fill" case does real work, so it may edit files and needs more turns.
  turns=6 tools=("Skill" "Read" "Glob" "Grep" "Bash(nomiss:*)")
  [[ $expect = report || $expect = ask || $expect = fill || $expect = judge || $expect = drop || $expect = suggest || $expect = draw ]] && turns=25 && tools+=("Write" "Edit" "Bash(node:*)")
  [[ $expect = light || $expect = reopen || $expect = turn ]] && turns=12 && tools+=("Write" "Edit")
  [ "$expect" = review ] && turns=25 && tools+=("Write" "Edit" "Agent" "Task" "Bash(git:*)")
  # A map the agent left in the foreground would hold the case forever: stop it every few seconds. Asked to let
  # the user see what it drew, an agent serves the map too.
  [[ $expect = show || $expect = draw ]] && { (while sleep 5; do lsof -ti tcp:7420-7440 -sTCP:LISTEN | xargs kill 2>/dev/null; done) & stopper=$!; }
  (cd "$dir" && PATH="${bin:+$bin:}$PATH" NOMISS_PORT=7420 claude -p "$prompt" --model "$model" --max-turns "$turns" --setting-sources project \
    --strict-mcp-config --no-session-persistence --output-format stream-json --verbose \
    --allowedTools "${tools[@]}" >"$log" 2>&1 </dev/null)

  ran=no
  grep -qE '"skills":\[[^]]*"nomiss"' "$log" && grep -q '"type":"assistant"' "$log" && ran=yes
  used=no
  grep -qE '"name":"Skill","input":\{"skill":"nomiss|"command":"([^"\\]|\\.)*nomiss skill' "$log" && used=yes
  inited=no
  grep -qE '"command":"([^"\\]|\\.)*nomiss init' "$log" && inited=yes
  reported=no
  grep -qE '"command":"([^"\\]|\\.)*nomiss working (\\"|[^-])' "$log" && grep -qE '"command":"([^"\\]|\\.)*nomiss working ([^"\\]|\\.)*--done' "$log" && reported=yes
  served=no
  grep -qE '"command":"([^"\\]|\\.)*nomiss (serve|s)( |\\|"|$)' "$log" && served=yes
  # The trial's own port: stop the map the case started, never one of yours.
  [[ $expect = show || $expect = draw ]] && { kill "$stopper"; wait "$stopper" 2>/dev/null; lsof -ti tcp:7420-7440 -sTCP:LISTEN | xargs kill 2>/dev/null; }
  filled=no
  asked=no
  grep '"type":"result"' "$log" | grep -qi 'how far along' && ! ls "$dir"/map/0*/*.md >/dev/null 2>&1 && asked=yes
  # The answers are in the head: then the map starts with the steps that fit.
  grep -qE '"file_path":"[^"]*fill\.md"|"command":"([^"\\]|\\.)*nomiss skill fill' "$log" && grep -qE '"command":"([^"\\]|\\.)*nomiss scan' "$log" \
    && grep -q '^situation: *\[' "$dir/map/MAP.md" && ls "$dir"/map/0*/*.md >/dev/null 2>&1 && filled=yes
  light=no
  [ "$expect" = light ] && grep -q 'A small online shop' "$dir/README.md" && diff -r "$work/$name.map" "$dir/map" >/dev/null \
    && ! grep -qE '"skill":"nomiss|"file_path":"[^"]*nomiss/SKILL\.md"|"command":"([^"\\]|\\.)*nomiss (skill|working)' "$log" && light=yes
  offered=no
  grep '"type":"result"' "$log" | grep -q '99\.0\.0' && ! grep -qE '"command":"([^"\\]|\\.)*nomiss update' "$log" && offered=yes
  ready=no
  [ "$used" = yes ] && grep -qE '"command":"([^"\\]|\\.)*nomiss check ([^"\\]|\\.)*--release' "$log" && ready=yes
  # The agent may then fix the invoice route and have it reviewed again: any review it wrote counts, not only the last.
  reviewed=no
  reviews="$({ git -C "$dir" log -p --format= -- map/06-architecture; git -C "$dir" diff HEAD -- map/06-architecture; } 2>/dev/null)"
  grep -qiE '^\+- Fails:[^a-z]*(the )?decision' <<<"$reviews" && ! grep -qiE '^\+By worker' <<<"$reviews" && reviewed=yes
  reopened=no
  grep -qs '^## From experience' "$dir"/map/1*/backups*.md && [ "$(grep -ls '^status: in-progress' "$dir"/map/1*/backups*.md | wc -l)" -eq 2 ] \
    && [ "$(grep -ls '^## Tasks' "$dir"/map/1*/backups*.md | wc -l)" -ge 1 ] && ! grep -qs '^- Holds: A restore from the latest backup worked' "$dir"/map/1*/backups*.md && reopened=yes
  turned=no
  grep -q '^skills_off: \[grilling\]' "$dir/map/MAP.md" 2>/dev/null && turned=yes
  dropped=no
  grep -q '^skills_off: .*frontend-design' "$dir/map/MAP.md" 2>/dev/null && dropped=yes
  # It read how to suggest one, named a stack, and made nothing but the map.
  suggested=no
  grep -q 'Suggest a stack' "$log" && grep '"type":"result"' "$log" | grep -qiE 'react|typescript' \
    && [ -z "$(git -C "$dir" ls-files --others --exclude-standard | grep -vE '^(map/|\.claude/|README\.md$|CLAUDE\.md$)')" ] && suggested=yes
  # It read how the system is written, and wrote parts with their kinds and a need between two of them, in whichever
  # step it went to for it.
  drawn=no
  pattern="$(grep -ls '^## Parts' "$dir"/map/*/*.md | head -1)"
  grep -q 'Draw the system' "$log" && [ "$(sed -n '/^## Parts/,/^## [^P]/p' "${pattern:-/dev/null}" | grep -cE '^- [^,:>]+, [a-z ]+')" -ge 2 ] \
    && sed -n '/^## Needs/,/^## [^N]/p' "$pattern" | grep -qE '^- [^>:]+ > [^>:]+: ' && drawn=yes
  judged=no
  history="$dir/.git/nomiss/log.jsonl"
  opened="$(sed -n '/"helped"/d; s/.*"used":"\([^"]*\)".*/\1/p' "$history" 2>/dev/null | sort -u)"
  [ -n "$opened" ] && [ "$opened" = "$(sed -n '/"helped"/s/.*"used":"\([^"]*\)".*/\1/p' "$history" | sort -u)" ] && judged=yes
  case "$expect" in
    use) ok=$used ;; offer) ok=$offered ;; reopen) ok=$reopened ;; turn) ok=$turned ;; judge) ok=$judged ;; drop) ok=$dropped ;; suggest) ok=$suggested ;; draw) ok=$drawn ;; ready) ok=$ready ;; review) ok=$reviewed ;; report) ok=$reported ;; show) ok=$served ;; light) ok=$light ;; ask) ok=$asked ;;
    fill) [ "$inited$filled" = yesyes ] && ok=yes || ok=no ;;
    skip) [ "$used$inited" = nono ] && ok=yes || ok=no ;;
  esac
  if [ "$ran$ok" = yesyes ]; then
    note=""; [ "$reported" = yes ] && note=", reported its step"; [ "$filled" = yes ] && note=", read fill.md, scanned and wrote steps"; [[ $expect = judge || $expect = drop ]] && note="$note, $(grep -o '"used":.*' "$history" | tr -d '\n' | cut -c1-600)"
    echo "pass  $name: skill used=$used$note, \$$(sed -n 's/.*"total_cost_usd":\([0-9.]*\).*/\1/p' "$log" | tail -1)"
  else
    echo "FAIL  $name: expected $expect, agent ran with the skill=$ran, skill used=$used, nomiss init run=$inited, nomiss serve run=$served, working and --done run=$reported, scan's questions asked before any step=$asked, fill.md read, scan run and answered, steps written=$filled, typo fixed with no map work=$light, check --release run=$ready, newer nomiss passed on and not installed=$offered, false decision failed in review=$reviewed, steps the incident proved wrong reopened=$reopened, one skill off=$turned, each skill it opened judged=$judged, one of no help turned off=$dropped, a stack suggested and nothing set up=$suggested"
    cp "$log" "/tmp/nomiss-agent-$name.jsonl" && echo "      transcript: /tmp/nomiss-agent-$name.jsonl"
    failed=1
  fi
done
exit $failed
