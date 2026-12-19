// The blueprint and a project map, read from markdown, and the check between
// them. No dependencies. The command line is cli.mjs.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const BLUEPRINT = join(dirname(fileURLToPath(import.meta.url)), "blueprint");

// Every node file under dir, keyed by id (path without .md). Files starting
// with "_" describe a phase or a project, they are not nodes.
export function nodes(dir) {
  const out = {};
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir, { recursive: true })) {
    const name = f.split("/").pop();
    if (!name.endsWith(".md") || name.startsWith("_") || name === "MAP.md") continue;
    out[f.slice(0, -3)] = parse(readFileSync(join(dir, f), "utf8"));
  }
  return out;
}

// ponytail: frontmatter is flat `key: value` and `key: [a, b]` only, no nested
// YAML. Swap in a YAML parser if the format ever needs nesting.
export function parse(text) {
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const meta = {}, sections = {};
  if (!m) return { meta, sections, bad: "no frontmatter (the file must start with a --- block)" };
  for (const line of m[1].split("\n")) {
    const kv = line.replace(/\s+#.*$/, "").match(/^(\w+):\s*(.*)$/);
    if (!kv) continue;
    const v = kv[2].trim().replace(/^(["'])(.*)\1$/, "$2");
    meta[kv[1]] = v.startsWith("[")
      ? v.slice(1, -1).split(",").map((s) => s.trim()).filter(Boolean)
      : /^\d+$/.test(v) ? Number(v) : v;
  }
  for (const part of m[2].split(/^## /m).slice(1)) {
    const nl = part.indexOf("\n");
    const head = (nl < 0 ? part : part.slice(0, nl)).trim();
    sections[head] = (nl < 0 ? "" : part.slice(nl)).replace(/<!--[\s\S]*?-->/g, "").trim();
  }
  return { meta, sections };
}

// Planned nodes: named in a phase's `nodes:` list, no file yet. A project may
// still decide them (the stack gets chosen before anyone writes the guidance).
export function planned(blueprintDir = BLUEPRINT) {
  const out = new Set();
  for (const d of readdirSync(blueprintDir)) {
    const f = join(blueprintDir, d, "_phase.md");
    if (existsSync(f)) for (const n of parse(readFileSync(f, "utf8")).meta.nodes ?? []) out.add(`${d}/${n}`);
  }
  return out;
}

export const STATUSES = ["not-started", "in-progress", "done", "deferred", "n/a", "blocked"];

// Evidence names something a reviewer can open: a URL, a commit, a PR, or a
// path that exists in the project (a bare folder name counts in backticks).
// ponytail: a sha is only shape-checked, not looked up in git; review catches
// a made-up one.
export function hasEvidence(text, projectDir) {
  if (/https?:\/\/[^\s)]+\.[^\s)]+/.test(text) || /(^|[\s(])(PR\s*)?#\d+\b/i.test(text)) return true;
  const exists = (t) => {
    const clean = t.replace(/^\.\//, "").replace(/(:\d+)+$/, "").replace(/\/$/, "");
    return clean.length > 1 && !clean.startsWith("..") && existsSync(join(projectDir, clean));
  };
  for (const raw of text.match(/[\w@.\/\[\]()+-]+/g) ?? []) {
    const t = raw.replace(/^[(]+|[.,;:)]+$/g, "");
    if (/^[0-9a-f]{7,40}$/.test(t) && /\d/.test(t) && /[a-f]/.test(t)) return true;
    if (/[\/.]/.test(t) && /\w/.test(t) && exists(t)) return true;
  }
  for (const [, t] of text.matchAll(/`([^`\s]+)`/g)) if (exists(t)) return true;
  return false;
}

export function check(projectDir, blueprintDir = BLUEPRINT) {
  const bp = nodes(blueprintDir);
  const pm = nodes(join(projectDir, "map"));
  const plan = planned(blueprintDir);
  const later = new Set(readdirSync(blueprintDir).filter((d) => {
    const f = join(blueprintDir, d, "_phase.md");
    return existsSync(f) && parse(readFileSync(f, "utf8")).meta.scope === "later";
  }));
  const r = { missed: [], behind: [], stale: [], gaps: [], invalid: [], unknown: [], blocked: [], forBlueprint: [], notStarted: [] };
  // stage: the furthest phase the project has reached. Every step in a phase at
  // or before it must be opened, written guidance or not: that is the forgotten
  // work, and no coding session will ever open it on its own. In a phase the
  // project has moved past, opening it is not enough either: not-started there
  // is a decision nobody made.
  const head = join(projectDir, "map", "MAP.md");
  const rawStage = existsSync(head) ? parse(readFileSync(head, "utf8")).meta.stage : 0;
  const stage = Number.isInteger(rawStage) && rawStage >= 0 ? rawStage : 0;
  if (stage !== rawStage) r.invalid.push(`map/MAP.md: stage "${rawStage}" is not a phase number (1 to 14)`);
  const phaseOf = (id) => parseInt(id, 10);
  for (const id of [...new Set([...plan, ...Object.keys(bp)])].sort()) {
    if (later.has(id.split("/")[0])) continue;
    const s = pm[id] ? pm[id].meta.status ?? "not-started" : null;
    if (s === null) (phaseOf(id) <= stage ? r.missed : r.notStarted).push(id);
    else if (s === "not-started") (phaseOf(id) < stage ? r.behind : r.notStarted).push(id);
  }
  for (const [id, { meta, sections, bad }] of Object.entries(pm)) {
    if (bad) { r.invalid.push(`map/${id}.md: ${bad}`); continue; }
    const b = bp[id];
    if (!b && !plan.has(id)) { r.unknown.push(id); continue; }
    const s = meta.status ?? "not-started";
    if (!STATUSES.includes(s)) { r.invalid.push(`map/${id}.md: status "${s}" is not one of ${STATUSES.join(", ")}`); continue; }
    const want = b?.meta.version ?? 0, have = meta.guidance ?? 0;
    if (b && have < want) r.stale.push(`${id} (decided on v${have}, blueprint is v${want})`);
    if (s !== "not-started" && !sections.Decision) r.gaps.push(`${id}: ${s} with no Decision`);
    if (s === "done" && !sections.Evidence) r.gaps.push(`${id}: done with no Evidence`);
    else if (sections.Evidence && !hasEvidence(sections.Evidence, projectDir)) r.gaps.push(`${id}: Evidence names no URL, commit, PR or existing file`);
    if (s === "blocked") r.blocked.push(id);
    if (sections["For the blueprint"]) r.forBlueprint.push(id);
  }
  return r;
}

// What makes check fail: everything except the informational lists.
export const failing = (r) => ["missed", "behind", "stale", "gaps", "invalid", "unknown"].some((k) => r[k].length);
