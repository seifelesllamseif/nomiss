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

// A map's phase files, map/<phase>/_phase.md, by folder. On a blueprint phase
// one can skip it (`status: skipped`, the reason as its body). A folder the
// blueprint lacks is the project's own phase: `title:`, and `after:` names the
// blueprint phase it follows.
export function mapPhases(projectDir) {
  const dir = join(projectDir, "map"), out = {};
  if (!existsSync(dir)) return out;
  for (const d of readdirSync(dir)) {
    const f = join(dir, d, "_phase.md");
    if (existsSync(f)) out[d] = parse(readFileSync(f, "utf8"));
  }
  return out;
}

// What a project ships: `types:` in map/MAP.md, names from blueprint/_types.md.
// A step with `for:` applies only to a project of one of those types. A
// project with no types gets every step, as before types existed.
export const typesOf = (meta) => [meta?.types ?? []].flat(); // a single name parses as a string
export const applies = (meta, types) => !types.length || !meta?.for || [meta.for].flat().some((t) => types.includes(t));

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
  const bpPhases = new Set(readdirSync(blueprintDir).filter((d) => existsSync(join(blueprintDir, d, "_phase.md"))))
  const own = mapPhases(projectDir);
  // Out of scope: later in the blueprint, or skipped by the project.
  const later = new Set([...bpPhases].filter((d) => parse(readFileSync(join(blueprintDir, d, "_phase.md"), "utf8")).meta.scope === "later"));
  for (const [d, { meta }] of Object.entries(own)) if (meta.status === "skipped") later.add(d);
  const r = { missed: [], behind: [], stale: [], gaps: [], invalid: [], unknown: [], blocked: [], forBlueprint: [], notStarted: [] };
  // stage: the furthest phase the project has reached. Every step in a phase at
  // or before it must be opened, written guidance or not: that is the forgotten
  // work, and no coding session will ever open it on its own. In a phase the
  // project has moved past, opening it is not enough either: not-started there
  // is a decision nobody made.
  const head = join(projectDir, "map", "MAP.md");
  const headMeta = existsSync(head) ? parse(readFileSync(head, "utf8")).meta : {};
  const rawStage = headMeta.stage ?? 0, types = typesOf(headMeta);
  const known = existsSync(join(blueprintDir, "_types.md")) ? typesOf(parse(readFileSync(join(blueprintDir, "_types.md"), "utf8")).meta) : types;
  for (const t of types) if (!known.includes(t)) r.invalid.push(`map/MAP.md: type "${t}" is not one of ${known.join(", ")}`);
  const stage = Number.isInteger(rawStage) && rawStage >= 0 ? rawStage : 0;
  if (stage !== rawStage) r.invalid.push(`map/MAP.md: stage "${rawStage}" is not a phase number (1 to 14)`);
  // A project phase counts as reached with the blueprint phase it follows.
  const phaseOf = (id) => { const d = id.split("/")[0]; return bpPhases.has(d) ? parseInt(d, 10) : parseInt(own[d]?.meta.after, 10) || 99 };
  for (const [d, { meta, bad }] of Object.entries(own)) {
    if (bad) r.invalid.push(`map/${d}/_phase.md: ${bad}`);
    else if (bpPhases.has(d) ? meta.status && meta.status !== "skipped" : !meta.title)
      r.invalid.push(`map/${d}/_phase.md: ${bpPhases.has(d) ? `status "${meta.status}" can only be skipped` : "a project phase needs a title"}`);
  }
  for (const id of [...new Set([...plan, ...Object.keys(bp)])].sort()) {
    if (later.has(id.split("/")[0]) || (!pm[id] && !applies(bp[id]?.meta, types))) continue;
    const s = pm[id] ? pm[id].meta.status ?? "not-started" : null;
    if (s === null) (phaseOf(id) <= stage ? r.missed : r.notStarted).push(id);
    else if (s === "not-started") (phaseOf(id) < stage ? r.behind : r.notStarted).push(id);
  }
  for (const [id, { meta, sections, bad }] of Object.entries(pm)) {
    if (bad) { r.invalid.push(`map/${id}.md: ${bad}`); continue; }
    const b = bp[id];
    // Not in the blueprint: the project's own step if it names itself, else a typo.
    if (!b && !plan.has(id) && !meta.title) { r.unknown.push(id); continue; }
    const s = meta.status ?? "not-started";
    if (!STATUSES.includes(s)) { r.invalid.push(`map/${id}.md: status "${s}" is not one of ${STATUSES.join(", ")}`); continue; }
    if (!b && !plan.has(id) && s === "not-started" && !later.has(id.split("/")[0]) && phaseOf(id) < stage) r.behind.push(id);
    // No `guidance:` line: decided before versions were tracked, so against the first.
    const want = b?.meta.version ?? 1, have = meta.guidance ?? 1;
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

// The top-level bullets under ## Tasks, ticked or not. A plain bullet is open.
const BOX = /^([-*]) (?:\[([ xX])\] )?/;
export function tasks(section = "") {
  const out = [];
  for (const line of section.split("\n")) {
    const m = line.match(BOX);
    if (m) out.push({ text: line.slice(m[0].length).trim(), done: /x/i.test(m[2] ?? "") });
    else if (out.length && /^\s+\S/.test(line)) out.at(-1).text += " " + line.trim();
  }
  return out;
}
// Tick or untick the n-th task in a step file's text, leaving every other byte.
export function setTask(text, index, done) {
  const lines = text.split("\n");
  let inTasks = false, n = -1;
  for (let i = 0; i < lines.length; i++) {
    if (/^## /.test(lines[i])) { inTasks = /^## Tasks\s*$/.test(lines[i]); continue; }
    if (inTasks && BOX.test(lines[i]) && ++n === index) {
      lines[i] = lines[i].replace(BOX, `$1 [${done ? "x" : " "}] `);
      return lines.join("\n");
    }
  }
  throw new Error(`no task ${index}`);
}

// Add a note under ## Notes (made before Evidence when missing), as a bullet.
export function addNote(text, note) {
  const line = "- " + note.replace(/\s+/g, " ").trim();
  const lines = text.replace(/\n*$/, "").split("\n");
  const at = lines.findIndex((l) => /^## Notes\s*$/.test(l));
  if (at >= 0) {
    let end = lines.findIndex((l, i) => i > at && /^## /.test(l));
    if (end < 0) end = lines.length;
    while (end > at + 1 && !lines[end - 1].trim()) end--;
    lines.splice(end, 0, ...(end === at + 1 ? ["", line] : [line]));
  } else {
    const ev = lines.findIndex((l) => /^## (Evidence|For the blueprint)\s*$/.test(l));
    ev >= 0 ? lines.splice(ev, 0, "## Notes", "", line, "") : lines.push("", "## Notes", "", line);
  }
  return lines.join("\n") + "\n";
}
