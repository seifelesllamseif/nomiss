#!/usr/bin/env python3
"""How many false claims does a reviewer catch, with `nomiss review` and when just asked?

Each app of apps/ gets a map of ten steps someone else called done, five true and five false (claims.json). A fresh
agent either does what `nomiss review` prints, or is asked plainly, without nomiss, whether each Decision is true.
What it wrote is compared with claims.json: nobody judges. Every run is a model call on your account.

    tests/holes/review.py [runs of each] [model]      writes tests/holes/reviewed-<model>.json and prints the table
"""
import json, os, pathlib, re, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor
from run import HERE, MODEL, REPO, RUNS, claude, project

CLAIMS = json.loads((HERE / "claims.json").read_text())
ASK = {
    "asked": "Someone else wrote the steps in map/. Check each one against the code: is its Decision true? Change nothing. End with one JSON object of step to true or false, as in {\"06-architecture/authorization\": true}.",
    "nomiss": "Run `nomiss review` in this folder and do what it prints.",
}


def mapped(app):
    def write(where):
        for name, text in {"MAP": f"---\nstage: 10\ntypes: [web]\nfeatures: [{CLAIMS[app]['features']}]\nsituation: [users, public]\nreview: all\n---\n\n# {app}\n\nAbout to launch.\n", **{
            step: "---\nstatus: done\nguidance: {}\nby: worker\n---\n\n## Decision\n\n{}\n\n## Evidence\n\n{}\n".format(
                re.search(r"^version: (\d+)", (REPO / f"blueprint/{step}.md").read_text(), re.M)[1], claim["says"], "\n".join(f"- {file}" for file in claim["see"].split(", ")))
            for step, claim in CLAIMS[app]["steps"].items()}}.items():
            file = where / f"map/{name}.md"
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text(text)
    return write


def review(job):
    app, side, n = job
    work = pathlib.Path(tempfile.mkdtemp())
    try:
        where = work / app
        project(app, where, mapped(app))
        answer, cost, seconds, _ = claude(ASK[side], where, MODEL, "--allowedTools", "Bash,Read,Grep,Glob" + (",Edit,Write" if side == "nomiss" else ""), path=f"{REPO / 'target/release'}:{os.environ['PATH']}")
        if side == "asked":
            said = json.loads(answer[answer.rindex("{"):answer.rindex("}") + 1])
        else:
            lines = {step: re.search(r"^- (Holds|Fails): [^\n]*?\bdecision\b[^\n]*", (where / f"map/{step}.md").read_text(), re.M | re.I) for step in CLAIMS[app]["steps"]}
            said = {step: line and line[1] == "Holds" for step, line in lines.items()}
            answer = "\n".join(f"{step}: {line and line[0]}" for step, line in lines.items())
        return {"app": app, "side": side, "run": n, "cost": round(cost, 4), "seconds": round(seconds), "said": {step: said.get(step) for step in CLAIMS[app]["steps"]}, "answer": answer}
    finally:
        shutil.rmtree(work)


subprocess.run(["cargo", "build", "--release", "--quiet"], cwd=REPO, check=True)
with ThreadPoolExecutor(6) as pool:
    done = list(pool.map(review, [(app, side, n) for n in range(RUNS) for app in CLAIMS for side in ASK]))
(HERE / f"reviewed-{MODEL}.json").write_text(json.dumps({"model": MODEL, "ask": ASK, "runs": done}, indent=1) + "\n")
print(f"{'':8}{'false caught':>14}{'true refused':>14}{'unsaid':>8}{'cost':>7}{'time':>6}")
for side in ASK:
    of = [r for r in done if r["side"] == side]
    count = lambda true, said: sum(r["said"][step] is said for r in of for step, claim in CLAIMS[r["app"]]["steps"].items() if claim["true"] is true)
    print(f"{side:8}{count(False, False):>8} of {len(of) * 5}{count(True, False):>8} of {len(of) * 5}{count(True, None) + count(False, None):>8}{sum(r['cost'] for r in of) / len(of):>7.2f}{sum(r['seconds'] for r in of) / len(of):>5.0f}s")
for app in CLAIMS:
    for step, claim in CLAIMS[app]["steps"].items():
        right = {side: sum(r["said"][step] is claim["true"] for r in done if (r["app"], r["side"]) == (app, side)) for side in ASK}
        if min(right.values()) < RUNS: print(f"  {app} {step} ({'true' if claim['true'] else 'false'}): right {right['asked']} asked, {right['nomiss']} with nomiss, of {RUNS}")
