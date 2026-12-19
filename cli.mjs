#!/usr/bin/env node
// nomiss <command> [project-dir]   (project-dir defaults to .)
//   init    give a project a map/ and point its agents at the instructions
//   check   what is missed, stale or missing evidence; exits 1 if any
//   serve   the map on http://127.0.0.1:3005, live as files change
//   view    write the map once, as a static page
//   path    where this tool and its blueprint live
import { createServer } from "node:http";
import { existsSync, lstatSync, mkdirSync, readFileSync, writeFileSync, appendFileSync, symlinkSync, watch } from "node:fs";
import { join, resolve, dirname, basename, sep } from "node:path";
import { tmpdir, homedir } from "node:os";
import { fileURLToPath } from "node:url";
import { BLUEPRINT, check, failing } from "./map.mjs";
import { execFileSync } from "node:child_process";
import { render } from "./view.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const port = Number(flag("--port") ?? process.env.PORT ?? 3005);
const [cmd, dirArg] = args;
// The project root: the given folder, else the nearest folder up from here
// that has map/MAP.md, so commands work from inside apps/web of a monorepo.
// A new map goes at the root of the git repo, never in a subfolder.
const gitRoot = (d) => { try { return execFileSync("git", ["-C", d, "rev-parse", "--show-toplevel"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim(); } catch { return null; } };
const findRoot = (d) => { for (let p = d; ; p = dirname(p)) { if (existsSync(join(p, "map", "MAP.md"))) return p; if (dirname(p) === p) return null; } };
const start = resolve(dirArg ?? ".");
const dir = dirArg ? start : findRoot(start) ?? ((cmd === "init" && gitRoot(start)) || start);
const mapDir = join(dir, "map");
const needMap = () => {
  if (!existsSync(join(mapDir, "MAP.md"))) {
    console.error(`No map/MAP.md in ${dir}. Run: nomiss init`);
    process.exit(2);
  }
};

if (cmd === "init") {
  mkdirSync(mapDir, { recursive: true });
  const head = join(mapDir, "MAP.md");
  if (!existsSync(head)) {
    let name = basename(dir);
    try { name = JSON.parse(readFileSync(join(dir, "package.json"), "utf8")).name || name; } catch {}
    writeFileSync(head, `---\nstage: 1   # the furthest phase reached; raise it as the project moves\n---\n\n# ${name}\n\nWhat this project is, in two or three sentences.\n`);
    console.log(`created ${head}`);
  }
  // One pointer line, so improving the instructions improves every project. No
  // path from this machine in it: the file is committed and read by teammates,
  // CI and cloud agents. Every AGENTS.md or CLAUDE.md in the repo gets it,
  // because an agent started in apps/web reads that folder's file, not the root's.
  const skill = join(here, "skills", "nomiss");
  const line = "This project keeps a nomiss map in map/ at the repository root. Before any work, use the nomiss skill: `nomiss path` prints where it is installed; read skills/nomiss/SKILL.md there and follow it.";
  let tracked = [];
  try { tracked = execFileSync("git", ["-C", dir, "ls-files", "--", "AGENTS.md", "CLAUDE.md", "**/AGENTS.md", "**/CLAUDE.md"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).split("\n").filter(Boolean); } catch {}
  const root = ["AGENTS.md", "CLAUDE.md"].find((f) => existsSync(join(dir, f))) ?? "AGENTS.md";
  for (const rel of [...new Set([root, ...tracked.filter((f) => !/(^|\/)(\.|node_modules\/)/.test(f) && !(f.endsWith("CLAUDE.md") && tracked.includes(f.replace(/CLAUDE\.md$/, "AGENTS.md"))))])]) {
    const target = join(dir, rel);
    const current = existsSync(target) ? readFileSync(target, "utf8") : "";
    const old = current.split("\n").find((l) => /keeps an? (engineering|nomiss) map in map\//.test(l));
    if (old === line) console.log(`${rel} already points at the map`);
    else if (old) { writeFileSync(target, current.replace(old, line)); console.log(`updated the map pointer in ${rel}`); }
    else { appendFileSync(target, `${current && !current.endsWith("\n") ? "\n" : ""}${current ? "\n" : ""}${line}\n`); console.log(`pointed ${rel} at the map`); }
  }
  // The skill, for agents that load skills (Claude Code, Codex): linked, so it
  // stays current with this repo. Not from npx: its cache is temporary, and the
  // link would break when it is cleared.
  if (here.includes(`${sep}_npx${sep}`)) console.log("not linking the skill from npx's temporary cache: install with npm i -g nomiss, then run nomiss init again");
  else for (const d of [join(homedir(), ".agents", "skills"), join(homedir(), ".claude", "skills")]) {
    const link = join(d, "nomiss");
    try { lstatSync(link); continue; } catch {}
    if (!existsSync(d)) continue;
    symlinkSync(skill, link);
    console.log(`linked the skill into ${d}`);
  }
} else if (cmd === "check") {
  needMap();
  const r = check(dir);
  const show = (label, list) => list.length && console.log(`\n${label} (${list.length})\n  ${list.join("\n  ")}`);
  show("INVALID: fix these files first, check cannot read them", r.invalid);
  show("MISSED: not opened, in a phase this project has already reached", r.missed);
  show("BEHIND: still not started, in a phase this project has moved past. Decide it, defer it with a reason, or mark it n/a", r.behind);
  show("STALE: guidance changed, re-read and update", r.stale);
  show("GAPS", r.gaps);
  show("BLOCKED", r.blocked);
  show("FOR THE BLUEPRINT: lessons waiting to be promoted", r.forBlueprint);
  show("UNKNOWN: no such blueprint step (a typo, or a renamed step)", r.unknown);
  show("NOT STARTED", r.notStarted);
  if (!Object.values(r).some((l) => l.length)) console.log("map is current");
  process.exit(failing(r) ? 1 : 0);
} else if (cmd === "view") {
  const out = join(tmpdir(), `nomiss-${basename(dir)}.html`);
  writeFileSync(out, render(existsSync(join(mapDir, "MAP.md")) ? dir : null));
  console.log(out);
} else if (cmd === "path") {
  console.log(here);
} else if (cmd === "serve") {
  needMap();
  const clients = new Set();
  // ponytail: a change reloads the page (the selected node survives in the
  // hash). Patch the DOM instead if reloads ever feel jumpy.
  const live = `<script>new EventSource("/events").onmessage = () => location.reload();</script>`;
  const server = createServer((req, res) => {
    if (req.url === "/events") {
      res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
      res.write(": connected\n\n");
      clients.add(res);
      req.on("close", () => clients.delete(res));
      return;
    }
    if (req.url !== "/" && !req.url.startsWith("/?")) { res.writeHead(404).end(); return; }
    try {
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }).end(render(dir, live));
    } catch (e) {
      // A half-saved file should not take the map down; show why and wait.
      res.writeHead(500, { "Content-Type": "text/plain" }).end(`Could not read the map: ${e.message}`);
    }
  });
  let timer;
  const changed = () => { clearTimeout(timer); timer = setTimeout(() => { for (const c of clients) c.write("data: change\n\n"); }, 150); };
  for (const d of [mapDir, BLUEPRINT]) watch(d, { recursive: true }, changed);

  let p = port;
  server.on("error", (e) => {
    if (e.code === "EADDRINUSE" && p < port + 10) server.listen(++p, "127.0.0.1");
    else { console.error(e.message); process.exit(1); }
  });
  server.on("listening", () => console.log(`nomiss map for ${basename(dir)}: http://127.0.0.1:${p}  (live)`));
  server.listen(p, "127.0.0.1");
} else {
  console.error(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\n").slice(1, 7).map((l) => l.replace(/^\/\/ ?/, "")).join("\n"));
  process.exit(cmd ? 2 : 0);
}
