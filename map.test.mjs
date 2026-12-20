import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { check, failing } from "./map.mjs";

function tree(files) {
  const root = mkdtempSync(join(tmpdir(), "map-"));
  for (const [p, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, p)), { recursive: true });
    writeFileSync(join(root, p), body);
  }
  return root;
}
const fm = (meta, body = "") => `---\n${meta}\n---\n${body}`;

test("check: missed, stale, gaps, unknown, and what is left alone", () => {
  const bp = tree({
    "10-deployment/_phase.md": fm("title: x\nnodes: [rollback, dns]"),
    "10-deployment/rollback.md": fm("version: 1"),
    "11-production-operations/logs.md": fm("version: 2"),
    "11-production-operations/alerting.md": fm("version: 1"),
    "11-production-operations/cost.md": fm("version: 1"),
    "11-production-operations/metrics.md": fm("version: 1"),
    "11-production-operations/uptime.md": fm("version: 1"),
    "12-analytics-feedback/events.md": fm("version: 1"),
  });
  const proj = tree({
    "map/MAP.md": fm("stage: 11"),
    // decided on v1, blueprint moved to v2
    "map/11-production-operations/logs.md": fm("status: done\nguidance: 1", "## Decision\nAxiom\n## Evidence\nhttps://x.dev/logs"),
    "map/11-production-operations/alerting.md": fm("status: in-progress\nguidance: 1"),
    "map/11-production-operations/cost.md": fm("status: done\nguidance: 1", "## Decision\ncaps\n## Evidence\nlooks fine"),
    "map/11-production-operations/metrics.md": fm("status: done # comment\nguidance: 1", "## Decision\nvercel\n## Evidence\n<!-- todo -->"),
    "map/11-production-operations/gone.md": fm("status: done"),
    // planned in the blueprint, not written: a project may still decide it
    // a root-level file is a path too
    "map/11-production-operations/uptime.md": fm("status: done\nguidance: 1", "## Decision\nx\n## Evidence\ntsconfig.json"),
    "map/10-deployment/dns.md": fm("status: done", "## Decision\nCloudflare\n## Evidence\nhttps://dash.cloudflare.com"),
    "tsconfig.json": "{}",
  });
  const r = check(proj, bp);
  assert.deepEqual(r.missed, ["10-deployment/rollback"]);          // stage 11 reached, never opened
  assert.deepEqual(r.notStarted, ["12-analytics-feedback/events"]); // beyond the stage: not a miss
  assert.deepEqual(r.stale, ["11-production-operations/logs (decided on v1, blueprint is v2)"]);
  assert.deepEqual(r.gaps.sort(), [
    "11-production-operations/alerting: in-progress with no Decision",
    "11-production-operations/cost: Evidence names no URL, commit, PR or existing file",
    "11-production-operations/metrics: done with no Evidence",        // a comment is not evidence
  ]);
  assert.deepEqual(r.unknown, ["11-production-operations/gone"]);
});

test("check: what the production trials caught", () => {
  const bp = tree({
    "04-planning/_phase.md": fm("title: x\nscope: later\nnodes: [legal]"),
    // planned steps (no guidance file yet) count as much as written ones
    "07-foundations/_phase.md": fm("title: x\nnodes: [environments, migrations, logging, tooling]"),
    "08-implementation/_phase.md": fm("title: x\nnodes: [payments, webhooks]"),
    "08-implementation/payments.md": fm("version: 1"),
  });
  const proj = tree({
    "map/MAP.md": fm('stage: "8"'),                       // quoted still reads as 8
    "map/07-foundations/environments.md": fm("status: not-started"),   // phase passed, never started
    "map/07-foundations/logging.md": fm("status: Done", "## Decision\nx"), // not a status
    "map/07-foundations/tooling.md": "---\r\nstatus: done\r\n---\r\n## Decision\r\nx\r\n## Evidence\r\n`app`\r\n", // CRLF, bare folder in backticks
    "map/08-implementation/payments.md": fm("status: not-started"),    // the current phase: fine
    "map/08-implementation/webhooks.md": fm("status: done", "## Decision\nx\n## Evidence\nand/or main/staging"),
    "map/08-implementation/paymnets.md": fm("status: done"),          // typo
    "app/page.tsx": "",
  });
  const r = check(proj, bp);
  assert.deepEqual(r.missed, ["07-foundations/migrations"]);          // planned, unwritten, still missed
  assert.deepEqual(r.behind, ["07-foundations/environments"]);
  assert.deepEqual(r.invalid, ['map/07-foundations/logging.md: status "Done" is not one of not-started, in-progress, done, deferred, n/a, blocked']);
  assert.deepEqual(r.gaps, ["08-implementation/webhooks: Evidence names no URL, commit, PR or existing file"]);
  assert.deepEqual(r.unknown, ["08-implementation/paymnets"]);
  assert.deepEqual(r.notStarted, ["08-implementation/payments"]);     // phase 04 is later: never listed
  assert.equal(failing(r), true);

  const bad = tree({ "map/MAP.md": fm("stage: 12-analytics") });
  assert.deepEqual(check(bad, bp).invalid, ['map/MAP.md: stage "12-analytics" is not a phase number (1 to 14)']);
});

test("tasks tick and untick in place", async () => {
  const { tasks, setTask } = await import("./map.mjs");
  const file = "---\nstatus: in-progress\n---\n\n## Decision\n\n- not a task\n\n## Tasks\n\n- Add CI\n  on every PR\n- [x] Pick a host\n* [ ] Rate limits\n\n## Evidence\n\n- a.ts\n";
  const sec = file.split("## Tasks")[1].split("## Evidence")[0];
  assert.deepEqual(tasks(sec), [{ text: "Add CI on every PR", done: false }, { text: "Pick a host", done: true }, { text: "Rate limits", done: false }]);
  const ticked = setTask(file, 0, true);
  assert.equal(ticked, file.replace("- Add CI", "- [x] Add CI"));
  assert.equal(setTask(ticked, 1, false), ticked.replace("- [x] Pick", "- [ ] Pick"));
  assert.equal(setTask(file, 2, true), file.replace("* [ ] Rate", "* [x] Rate"));
  assert.throws(() => setTask(file, 3, true));
});

test("notes go under ## Notes", async () => {
  const { addNote } = await import("./map.mjs");
  const base = "---\nstatus: done\n---\n\n## Decision\n\nX.\n\n## Evidence\n\n- a.ts\n";
  const one = addNote(base, "first  thought\n");
  assert.equal(one, "---\nstatus: done\n---\n\n## Decision\n\nX.\n\n## Notes\n\n- first thought\n\n## Evidence\n\n- a.ts\n");
  assert.equal(addNote(one, "second"), one.replace("- first thought\n", "- first thought\n- second\n"));
  assert.equal(addNote("---\nstatus: done\n---\n\n## Decision\n\nX.\n", "n"), "---\nstatus: done\n---\n\n## Decision\n\nX.\n\n## Notes\n\n- n\n");
});

test("check: a skipped phase, the project's own steps and phases", () => {
  const bp = tree({
    "04-planning/_phase.md": fm("title: Planning\nnodes: [budget]"),
    "04-planning/budget.md": fm("version: 1"),
    "08-implementation/_phase.md": fm("title: Implementation\nnodes: [backend]"),
    "08-implementation/backend.md": fm("version: 1"),
  });
  const proj = tree({
    "map/MAP.md": fm("stage: 9"),
    "map/04-planning/_phase.md": fm("status: skipped", "No client, no budget."),
    "map/08-implementation/backend.md": fm("status: done", "## Decision\nx\n## Evidence\nhttps://x.dev"),
    // the project's own step: names itself, so it is not a typo
    "map/08-implementation/sync-worker.md": fm("title: Sync worker\nstatus: not-started"),
    "map/08-implementation/typo.md": fm("status: done"),
    // the project's own phase, after 08
    "map/data-migration/_phase.md": fm("title: Data migration\nafter: 08-implementation", "Moving the old system's data."),
    "map/data-migration/import.md": fm("title: Import\nstatus: in-progress", "## Decision\nnightly batches"),
    "map/10-deployment/_phase.md": fm("status: done"),
    "map/nameless/_phase.md": fm("after: 08"),
  });
  const r = check(proj, bp);
  assert.deepEqual(r.missed, []); // 04 skipped, so budget is not missed
  assert.deepEqual(r.behind, ["08-implementation/sync-worker"]); // its phase is passed
  assert.deepEqual(r.unknown, ["08-implementation/typo"]);
  assert.deepEqual(r.invalid.sort(), [
    'map/10-deployment/_phase.md: a project phase needs a title',
    "map/nameless/_phase.md: a project phase needs a title",
  ].sort());
});

test("check: project types leave out the steps for other kinds of project", () => {
  const bp = tree({
    "_types.md": fm("types: [web, mobile, library]"),
    "10-deployment/_phase.md": fm("title: x\nnodes: [rollback, app-store, package-publishing]"),
    "10-deployment/rollback.md": fm("version: 1"),
    "10-deployment/app-store.md": fm("version: 1\nfor: [mobile]"),
    "10-deployment/package-publishing.md": fm("version: 1\nfor: [library]"),
  });
  const run = (meta) => check(tree({ "map/MAP.md": fm(meta) }), bp);
  assert.deepEqual(run("stage: 10\ntypes: [web]").missed, ["10-deployment/rollback"]);
  assert.deepEqual(run("stage: 10\ntypes: web").missed, ["10-deployment/rollback"]); // one name, no brackets
  assert.deepEqual(run("stage: 10\ntypes: [web, mobile]").missed, ["10-deployment/app-store", "10-deployment/rollback"]);
  assert.equal(run("stage: 10").missed.length, 3); // no types: every step, as before types
  assert.deepEqual(run("stage: 10\ntypes: [web, tv]").invalid, ['map/MAP.md: type "tv" is not one of web, mobile, library']);
});

test("blueprint: steps name known types, listed steps exist, links point at real steps", async () => {
  const { BLUEPRINT, nodes, parse, planned, typesOf } = await import("./map.mjs");
  const { readFileSync, existsSync } = await import("node:fs");
  const known = typesOf(parse(readFileSync(join(BLUEPRINT, "_types.md"), "utf8")).meta);
  const bp = nodes(BLUEPRINT), ids = new Set(Object.keys(bp));
  const later = (id) => parse(readFileSync(join(BLUEPRINT, id.split("/")[0], "_phase.md"), "utf8")).meta.scope === "later";
  const bad = [];
  for (const id of planned()) if (!ids.has(id) && !later(id)) bad.push(`${id}: listed, no file`);
  for (const [id, { meta }] of Object.entries(bp)) {
    for (const t of [meta.for ?? []].flat()) if (!known.includes(t)) bad.push(`${id}: for "${t}"`);
    for (const l of [...[meta.depends_on ?? []].flat(), ...[meta.feeds ?? []].flat()]) if (!ids.has(l) && !planned().has(l)) bad.push(`${id}: links to ${l}`);
    if (!existsSync(join(BLUEPRINT, id.split("/")[0], "_phase.md"))) bad.push(`${id}: no phase`);
  }
  assert.deepEqual(bad, []);
});
