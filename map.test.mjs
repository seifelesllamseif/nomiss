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
