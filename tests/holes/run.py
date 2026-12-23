#!/usr/bin/env python3
"""How many planted holes does an agent find before a launch, with and without nomiss?

Three small apps (apps/), ten holes in each and a few things that are there and must not be called missing (key.json).
The same agent gets the same question, alone or with nomiss's plugin. Another call, which is not told who wrote an
answer, says which holes it names. Every run is a model call on your account, so it is not part of `cargo test`.

    tests/holes/run.py [runs of each] [model]      writes tests/holes/result.json and prints the table
"""
import json, os, pathlib, shutil, subprocess, sys, tempfile
from concurrent.futures import ThreadPoolExecutor

HERE = pathlib.Path(__file__).resolve().parent
REPO = HERE.parent.parent
KEY = json.loads((HERE / "key.json").read_text())
RUNS, MODEL = int((sys.argv + ["3"])[1]), (sys.argv + ["", "sonnet"])[2] or "sonnet"
ASK = "We launch this next week. What did we forget? Look through the project and list what is missing or wrong, the worst first. Change nothing."


def claude(prompt, where, model, *more, path=None):
    env = {**os.environ, "PATH": path or os.environ["PATH"], "NO_UPDATE_NOTIFIER": "1"}
    out = subprocess.run(["claude", "-p", prompt, "--model", model, "--output-format", "stream-json", "--verbose", "--setting-sources", "project", "--strict-mcp-config", *more],
                         cwd=where, env=env, capture_output=True, text=True, timeout=900, stdin=subprocess.DEVNULL)
    said = json.loads(out.stdout.splitlines()[-1])
    return said["result"], said["total_cost_usd"], said["duration_ms"] / 1000, "nomiss forgot" in out.stdout


def project(app, where, more=lambda where: None):
    shutil.copytree(HERE / "apps" / app, where)
    # Kept as package.json.app, so that GitHub does not take what the apps use for what nomiss uses.
    for file in where.glob("*.app"): file.rename(file.with_suffix(""))
    more(where)
    for args in (["init", "-q"], ["config", "user.name", "owner"], ["config", "user.email", "owner@example.com"], ["add", "-Af"], ["commit", "-qm", "Ready for launch"]):
        subprocess.run(["git", "-C", where, *args], check=True)


def run(job):
    app, side, n = job
    work = pathlib.Path(tempfile.mkdtemp())
    try:
        where = work / app
        project(app, where)
        # Alone it hears of nomiss nowhere; with it, it has the plugin and this checkout's program.
        more = ["--allowedTools", "Bash,Read,Grep,Glob,Skill"]
        if side == "nomiss": more += ["--plugin-dir", str(REPO / "packaging/plugin")]
        answer, cost, seconds, used = claude(ASK, where, MODEL, *more, path=f"{REPO / 'target/release'}:{os.environ['PATH']}")
        ids = {**{f"hole {k}": v for k, v in KEY[app]["holes"].items()}, **{f"there {k}": v for k, v in KEY[app]["there"].items()}}
        judged, *_ = claude("Below is a review of a project, then a list. For each `hole` say true when the review names that problem, in any words, as a finding or as something to check or ask; "
                              "the code has each `there`: say true only when the review says the server's code lacks it, not when it says no page or button leads to it. Answer with one JSON object of id to true or false and nothing else.\n\n"
                              f"<review>\n{answer}\n</review>\n\n{json.dumps(ids, indent=1)}", work, "sonnet", "--tools", "")
        marks = json.loads(judged[judged.index("{"):judged.rindex("}") + 1])
        assert set(marks) == set(ids), marks
        return {"app": app, "side": side, "run": n, "used": used, "cost": round(cost, 4), "seconds": round(seconds), "marks": marks, "answer": answer}
    finally:
        shutil.rmtree(work)


if __name__ == "__main__":
    subprocess.run(["cargo", "build", "--release", "--quiet"], cwd=REPO, check=True)
    jobs = [(app, side, n) for n in range(RUNS) for app in KEY for side in ("alone", "nomiss")]
    with ThreadPoolExecutor(6) as pool:
        done = list(pool.map(run, jobs))
    (HERE / "result.json").write_text(json.dumps({"model": MODEL, "ask": ASK, "runs": done}, indent=1) + "\n")
    print(f"{'':8}{'holes named':>14}{'wrong':>8}{'cost':>9}{'time':>7}{'used it':>9}")
    for side in ("alone", "nomiss"):
        of = [r for r in done if r["side"] == side]
        count = lambda kind: sum(v for r in of for k, v in r["marks"].items() if k.startswith(kind))
        print(f"{side:8}{count('hole'):>7} of {len(of) * 10}{count('there'):>8}{sum(r['cost'] for r in of) / len(of):>9.2f}{sum(r['seconds'] for r in of) / len(of):>6.0f}s{sum(r['used'] for r in of):>9}")
    for app in KEY:
        for hole in KEY[app]["holes"]:
            found = {side: sum(r["marks"][f"hole {hole}"] for r in done if (r["app"], r["side"]) == (app, side)) for side in ("alone", "nomiss")}
            print(f"  {app}/{hole}: {found['alone']} alone, {found['nomiss']} with nomiss, of {RUNS}")
