// The map as one page: the lifecycle tree, and the node you pick. With a
// project, every node carries that project's status and decisions.
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { BLUEPRINT, nodes, parse, check, mapPhases, tasks, typesOf, applies } from "./map.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// ponytail: enough markdown for these files (paragraphs, lists, bold, code,
// links). Not CommonMark; swap in a parser if nodes start using tables.
function md(text) {
  const inline = (s) => esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>")
    .replace(/==([^=]+)==/g, "<mark>$1</mark>") // the one phrase a scanning reader must not miss
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>');
  return (text ?? "").trim().split(/\n{2,}/).filter(Boolean).map((block) => {
    const lines = block.split("\n");
    if (lines.every((l) => /^\s*(-|\d+\.)\s|^\s{2,}\S/.test(l))) {
      const items = [];
      for (const l of lines) /^\s*(-|\d+\.)\s/.test(l) ? items.push(l.replace(/^\s*(-|\d+\.)\s/, "")) : (items[items.length - 1] += " " + l.trim());
      return `<${/^\s*\d/.test(lines[0]) ? "ol" : "ul"}>${items.map((i) => `<li>${inline(i)}</li>`).join("")}</${/^\s*\d/.test(lines[0]) ? "ol" : "ul"}>`;
    }
    if (/^#{1,3} /.test(lines[0])) return `<h3>${inline(lines[0].replace(/^#+ /, ""))}</h3>` + (lines.length > 1 ? md(lines.slice(1).join("\n")) : "");
    if (lines[0].startsWith("```")) return `<pre>${esc(lines.slice(1, -1).join("\n"))}</pre>`;
    return `<p>${inline(lines.join(" "))}</p>`;
  }).join("");
}

const ACRO = new Set(["api", "dns", "tls", "mvp", "ui", "e2e", "ci", "env"]);
const titleize = (slug) => slug.split("-").map((w, i) => ACRO.has(w) ? w.toUpperCase() : i ? w : w[0].toUpperCase() + w.slice(1)).join(" ");

// A file's text without its frontmatter, comments dropped.
const body = (file) => readFileSync(file, "utf8").replace(/^---[\s\S]*?\n---\n?/, "").replace(/<!--[\s\S]*?-->/g, "");

// The one line of a decision worth showing at the top: its first sentence.
const gist = (text) => {
  const t = (text ?? "").replace(/\s+/g, " ").replace(/[*`]/g, "").trim();
  const cut = t.match(/^.{20,}?\.(\s|$)/)?.[0] ?? t;
  return cut.replace(/\.\s*$/, "");
};

const BP_SECTIONS = ["Guidance", "Risks", "Deliverables", "Done when", "From experience"];
const PM_SECTIONS = ["Decision", "Rationale", "Tasks", "Evidence", "Notes", "For the blueprint"];

// Every committed version of each step file, newest first, read from git in
// two processes: the log, then every file's contents through one cat-file
// --batch. Edits not committed yet come first. Not in git: only those.
function history(projectDir, pm) {
  const git = (args, input) => execFileSync("git", ["-C", projectDir, ...args], { input, maxBuffer: 256 << 20, stdio: ["pipe", "pipe", "ignore"] });
  const vs = {};
  let log = "";
  try { log = git(["log", "--relative", "--format=%x01%H%x00%aI%x00%s%x00%an", "--name-only", "--", "map"]).toString(); } catch {}
  for (const entry of log.split("\x01").slice(1)) {
    const [headLine, ...files] = entry.split("\n");
    const [rev, date, subject, author] = headLine.split("\0");
    for (const f of files) {
      const id = f.match(/^map\/([^/]+\/[^/_][^/]*)\.md$/)?.[1];
      if (id) (vs[id] ??= []).push({ rev, date, subject, author, path: f });
    }
  }
  const all = Object.values(vs).flat();
  if (all.length) {
    const out = git(["cat-file", "--batch"], all.map((v) => `${v.rev}:./${v.path}`).join("\n") + "\n");
    let at = 0;
    for (const v of all) {
      const nl = out.indexOf(10, at);
      const [, type, size] = out.toString("latin1", at, nl).split(" ");
      at = nl + 1;
      if (type !== "blob") continue; // missing: the commit deleted the file
      v.text = out.toString("utf8", at, at + Number(size));
      at += Number(size) + 1;
    }
  }
  const h = {};
  for (const [id, list] of Object.entries(vs)) h[id] = list.filter((v) => v.text != null).map(({ rev, date, subject, author, text }) => ({ rev: rev.slice(0, 7), date, subject, author, text }));
  for (const id of Object.keys(pm)) {
    const text = readFileSync(join(projectDir, "map", id + ".md"), "utf8");
    if (h[id]?.[0]?.text !== text) (h[id] ??= []).unshift({ rev: null, date: null, subject: "Not committed yet", text });
  }
  return h;
}

export function build(projectDir) {
  const bp = nodes(BLUEPRINT);
  const pm = projectDir ? nodes(join(projectDir, "map")) : {};
  const head = projectDir && existsSync(join(projectDir, "map", "MAP.md")) ? parse(readFileSync(join(projectDir, "map", "MAP.md"), "utf8")) : null;
  const r = projectDir ? check(projectDir) : null;
  const types = typesOf(head?.meta);
  const hist = projectDir ? history(projectDir, pm) : {};
  const idOf = (line) => line.split(/[ :]/)[0];
  const missed = new Set([...(r?.missed ?? []), ...(r?.behind ?? [])]); // behind: opened, but never started in a phase already passed
  const stale = new Map((r?.stale ?? []).map((l) => [idOf(l), l.slice(idOf(l).length).trim()]));
  const gaps = {};
  for (const g of r?.gaps ?? []) (gaps[idOf(g)] ??= []).push(g.slice(idOf(g).length + 2));

  const own = projectDir ? mapPhases(projectDir) : {};
  const ownBody = (d) => md(body(join(projectDir, "map", d, "_phase.md")).trim());
  // The project's own steps in a phase: map files the blueprint has no step for.
  const extra = (dir, known) => Object.keys(pm).filter((id) => id.startsWith(dir + "/") && pm[id].meta.title && !known.includes(id.slice(dir.length + 1))).sort().map((id) => id.slice(dir.length + 1));
  const bpDirs = readdirSync(BLUEPRINT).filter((d) => /^\d\d-/.test(d)).sort();
  const phases = bpDirs.map((dir) => {
    const ph = parse(readFileSync(join(BLUEPRINT, dir, "_phase.md"), "utf8"));
    const written = Object.keys(bp).filter((id) => id.startsWith(dir + "/")).map((id) => id.slice(dir.length + 1));
    const order = [...(ph.meta.nodes ?? []), ...written.filter((s) => !(ph.meta.nodes ?? []).includes(s))];
    // A step for other kinds of project is left out, unless the project wrote it anyway.
    const items = [...order, ...extra(dir, order)].filter((slug) => pm[`${dir}/${slug}`] || applies(bp[`${dir}/${slug}`]?.meta, types)).map(item(dir));
    return {
      id: dir, num: parseInt(dir, 10), title: ph.meta.title ?? titleize(dir.slice(3)), later: ph.meta.scope === "later",
      skipped: own[dir]?.meta.status === "skipped" ? body(join(projectDir, "map", dir, "_phase.md")).trim() : null, body: md(body(join(BLUEPRINT, dir, "_phase.md"))), items,
    };
  });
  // Project phases sit after the blueprint phase their `after:` names (the end if none).
  for (const [dir, { meta }] of Object.entries(own)) {
    if (bpDirs.includes(dir) || !meta.title) continue;
    const after = parseInt(meta.after, 10) || bpDirs.length;
    const at = phases.findLastIndex((p) => Math.floor(p.num) <= after) + 1;
    phases.splice(at, 0, { id: dir, num: after + 0.5, title: meta.title, later: false, mine: true, skipped: null, body: ownBody(dir), items: extra(dir, []).map(item(dir)) });
  }

  function item(dir) {
    return (slug) => {
      const id = `${dir}/${slug}`, b = bp[id], p = pm[id];
      const status = missed.has(id) ? "missed" : p ? (p.meta.status ?? "not-started") : b ? "not-started" : "unwritten";
      return {
        id, title: b?.meta.title ?? p?.meta.title ?? titleize(slug), written: !!b, mine: !b && !!p?.meta.title, status,
        version: b?.meta.version ?? null, changeability: b?.meta.changeability ?? null,
        ongoing: b?.meta.ongoing === "true", concerns: b?.meta.concerns ?? [],
        dependsOn: b?.meta.depends_on ?? [], feeds: b?.meta.feeds ?? [],
        story: md(b?.sections["What breaks"]), purpose: md(b?.sections.Purpose),
        guide: BP_SECTIONS.map((k) => [k, md(b?.sections[k])]),
        project: p ? { owner: p.meta.owner ?? "", approval: p.meta.approval ?? "none", guidance: p.meta.guidance ?? null,
          sections: PM_SECTIONS.map((k) => [k, md(p.sections[k])]).filter(([, v]) => v) } : null,
        stack: [p?.meta.stack ?? []].flat(), // a single name parses as a string
        tasks: p ? tasks(p.sections.Tasks) : [],
        history: hist[id] ?? [],
        stale: stale.get(id) ?? null, gaps: gaps[id] ?? [],
        // What belongs at the top: marked key by the project, or structural
        // (hard to change later) per the blueprint, and actually decided.
        key: !!p?.sections.Decision && (p.meta.key === "true" || b?.meta.changeability === "hard"),
        gist: gist(p?.sections.Decision),
      };
    };
  }

  return {
    project: head ? { name: body(join(projectDir, "map", "MAP.md")).match(/^# (.+)$/m)?.[1].trim() ?? basename(projectDir), stage: Number(head.meta.stage) || 0, about: md(body(join(projectDir, "map", "MAP.md")).replace(/^# .*$/m, "")) } : null,
    summary: r ? { missed: r.missed.length + r.behind.length, stale: r.stale.length, gaps: r.gaps.length, blocked: r.blocked.length } : null,
    phases,
  };
}

// extra: markup appended to <body>, which is how serve adds live reload.
// The page is ui/ built into one file (npm run build:ui); it leaves the
// /*DATA*/ and /*FONT*/ markers for this to fill.
export function render(projectDir, extra = "") {
  const data = build(projectDir);
  // Inter (OFL, fonts/Inter-OFL.txt), inlined so the page needs no network.
  const font = readFileSync(join(here, "fonts", "inter-latin-wght-normal.woff2")).toString("base64");
  const html = readFileSync(join(here, "dist", "view.html"), "utf8")
    // Functions, not strings: a "$&" in a decision must not be read as a pattern.
    .replace("/*FONT*/", () => `data:font/woff2;base64,${font}`)
    .replace("/*DATA*/null", () => JSON.stringify(data).replace(/</g, "\\u003c"))
    .replace("<title>nomiss</title>", () => `<title>${esc(data.project ? `${data.project.name}: nomiss` : "nomiss")}</title>`);
  const end = html.lastIndexOf("</body>");
  return html.slice(0, end) + extra + html.slice(end);
}
