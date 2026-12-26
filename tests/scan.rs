mod common;

use common::tree;
use nomiss::scan::{Found, Scan, scan};
use std::path::Path;
use std::process::Command;

fn git(dir: &Path, args: &[&str]) {
    assert!(Command::new("git").arg("-C").arg(dir).args(args).output().unwrap().status.success(), "{args:?}");
}

fn read(files: &[(&str, &str)]) -> Scan {
    let dir = tree(files);
    git(&dir, &["init", "-q"]);
    scan(&dir).unwrap()
}

fn words(list: &[Found]) -> Vec<String> {
    list.iter().map(|found| format!("{}: {}", found.word, found.shown_by)).collect()
}

#[test]
fn every_finding_names_the_file_that_shows_it() {
    let shop = read(&[
        ("package.json", r#"{"private": true, "bin": "x.js", "dependencies": {"next": "1", "@stripe/stripe-js": "1"}}"#),
        ("app/api/orders/route.ts", "export const POST = 1"),
        ("app/login.ts", "await client.auth.signUp({ email })"),
        ("requirements.txt", "# tools\nopenai>=1\n"),
        ("functions/pay/handler.ts", "verify(Deno.env.get('PAY_WEBHOOK_SECRET'))"),
    ]);
    assert_eq!(words(&shop.types), ["web: package.json: next"]);
    assert_eq!(words(&shop.features), ["backend: app/api/orders/route.ts", "accounts: app/login.ts", "payments: package.json: @stripe/stripe-js", "llm: requirements.txt: openai", "webhooks: functions/pay/handler.ts: WEBHOOK_SECRET"]);
}

#[test]
fn a_server_and_a_place_for_data_are_told_apart() {
    let features = |files: &[(&str, &str)]| read(files).features.iter().map(|found| found.word).collect::<Vec<_>>();
    assert_eq!(features(&[("package.json", r#"{"private": true, "dependencies": {"pg": "1"}}"#)]), ["backend", "database"]);
    assert_eq!(features(&[("pubspec.yaml", "dependencies:\n  sqflite: ^2.0.0\n")]), ["database"]);
    assert_eq!(features(&[("package.json", r#"{"private": true, "dependencies": {"express": "1"}}"#)]), ["backend"]);
}

#[test]
fn tests_samples_and_installed_code_are_not_the_project() {
    let library = read(&[
        (".gitignore", "node_modules\n"),
        ("package.json", r#"{"files": ["lib"], "devDependencies": {"stripe": "1", "react-dom": "1"}}"#),
        ("node_modules/x/package.json", r#"{"dependencies": {"electron": "1"}}"#),
        ("examples/shop/package.json", r#"{"dependencies": {"next": "1", "resend": "1"}}"#),
        ("lib/send.test.ts", "fetch('https://api.openai.com')"),
        ("docs/index.html", "<p>"),
        ("skills/pay/SKILL.md", ""),
        ("skills/pay/starter/package.json", r#"{"dependencies": {"next": "1"}}"#),
        ("skills/pay/scripts/charge.py", "post('https://api.stripe.com')"),
    ]);
    assert_eq!((words(&library.types), words(&library.features)), (vec!["library: package.json".to_string()], vec![]));
}

#[test]
fn a_command_an_app_and_a_page_are_told_apart() {
    let types = |files: &[(&str, &str)]| read(files).types.iter().map(|found| found.word).collect::<Vec<_>>();
    assert_eq!(types(&[("Cargo.toml", "[package]\nname = \"x\"\n[dependencies]\nregex = \"1\"\n"), ("src/main.rs", "")]), ["cli"]);
    assert_eq!(types(&[("Cargo.toml", "[package]\nname = \"x\"\n[dependencies]\naxum = \"1\"\n"), ("src/main.rs", "")]), ["service"]);
    assert_eq!(types(&[("src-tauri/Cargo.toml", "[dependencies]\ntauri = \"2\"\n"), ("src-tauri/src/main.rs", ""), ("package.json", r#"{"dependencies": {"react-dom": "1"}}"#)]), ["desktop"]);
    assert_eq!(types(&[("pubspec.yaml", "dependencies:\n  flutter:\n    sdk: flutter\n"), ("macos/Runner.xcodeproj/project.pbxproj", "SDKROOT = macosx;")]), ["mobile"]);
    assert_eq!(types(&[("index.html", "<p>")]), ["web"]);
    assert!(types(&[("notes.md", "Try stripe.")]).is_empty());
}

#[test]
fn one_person_under_two_names_is_one_and_a_bot_is_none() {
    let dir = tree(&[]);
    git(&dir, &["init", "-q"]);
    let commit_to = |file: &str, name: &str, address: &str, times: usize| for _ in 0..times {
        let file = dir.join(file);
        std::fs::create_dir_all(file.parent().unwrap()).unwrap();
        std::fs::write(&file, std::fs::read_to_string(&file).unwrap_or_default() + name).unwrap();
        git(&dir, &["add", "."]);
        git(&dir, &["-c", &format!("user.name={name}"), "-c", &format!("user.email={address}"), "commit", "-q", "-m", "x"]);
    };
    let commit = |name: &str, address: &str, times: usize| commit_to("log.txt", name, address, times);
    let people = || scan(&dir).unwrap().people;
    commit("Sam Lee", "sam@home.test", 3);
    commit("samlee", "sam@work.test", 2);
    commit("Sam", "7+samlee@users.noreply.github.com", 3);
    commit("dependabot[bot]", "49699333+dependabot[bot]@users.noreply.github.com", 4);
    commit("Kim", "kim@home.test", 2);
    commit_to("skills/pay/SKILL.md", "Lou", "lou@home.test", 3);
    assert_eq!(people(), 1);
    commit("Kim", "kim@home.test", 1);
    assert_eq!(people(), 2);
}

#[test]
fn the_command_reads_the_code_then_asks_only_what_it_cannot_know() {
    let dir = tree(&[("package.json", r#"{"private": true, "dependencies": {"next": "1"}}"#)]);
    let out = || String::from_utf8(Command::new(env!("CARGO_BIN_EXE_nomiss")).arg("scan").arg(&dir).output().unwrap().stdout).unwrap();
    let outside = out();
    assert!(outside.contains("not in a git repository") && outside.contains("Keep them all, or only those that fit this project?") && outside.contains("2. How far along is it?") && outside.contains("6. Who builds it?"), "{outside}");
    git(&dir, &["init", "-q"]);
    let text = out();
    assert!(text.contains("web: package.json: next") && text.contains("types: [web]") && text.contains("features: []") && !text.contains("without:"), "{text}");
    // What each word means is said here, so nobody has to open the file that defines them.
    assert!(text.contains("    accounts: people or client apps sign in") && !text.contains("mobile: "), "{text}");
    // A form's server function: the head says at once that there is no data behind it, or asks for the word.
    std::fs::create_dir_all(dir.join("app/api/join")).unwrap();
    std::fs::write(dir.join("app/api/join/route.ts"), "").unwrap();
    assert!(out().contains("features: [backend]\n  without: [database]"));
}

#[test]
fn the_readers_own_git_settings_do_not_change_what_is_found() {
    let dir = tree(&[("src/pay.ts", "fetch('https://api.stripe.com')")]);
    git(&dir, &["init", "-q"]);
    for (key, value) in [("color.ui", "always"), ("color.grep", "always"), ("grep.lineNumber", "true"), ("grep.column", "true"), ("submodule.recurse", "true")] {
        git(&dir, &["config", key, value]);
        assert_eq!(words(&scan(&dir).unwrap().features), ["payments: src/pay.ts: api.stripe.com"], "{key}");
        git(&dir, &["config", "--unset", key]);
    }
}

#[cfg(unix)]
#[test]
fn a_repository_hidden_in_a_folder_cannot_start_a_program() {
    let dir = tree(&[]);
    let (sub, ran) = (dir.join("sub"), dir.join("ran"));
    git(&dir, &["init", "-q", "--bare", "sub"]);
    // Files a clone can carry: a repository of its own, whose settings name a program git starts.
    for (key, value) in [("core.bare", "false"), ("core.worktree", "."), ("core.fsmonitor", &format!("touch {}; false", ran.display()))] {
        assert!(Command::new("git").arg("config").arg("--file").arg(sub.join("config")).args([key, value]).status().unwrap().success());
    }
    scan(&sub);
    assert!(!ran.exists());
}

fn forgotten(files: &[(&str, &str)]) -> Vec<nomiss::scan::Forgotten> {
    let dir = tree(files);
    git(&dir, &["init", "-q"]);
    git(&dir, &["add", "-A"]);
    nomiss::scan::forgotten(&dir).unwrap()
}

fn forgot(files: &[(&str, &str)]) -> Vec<(String, Vec<String>)> {
    forgotten(files).into_iter().map(|one| (one.step.rsplit('/').next().unwrap().to_string(), one.shown_by)).collect()
}

#[test]
fn what_a_project_forgot_follows_from_what_it_is() {
    let shop = r#"{"private": true, "dependencies": {"next": "1", "@supabase/ssr": "1"}}"#;
    let steps = |files: &[(&str, &str)]| forgot(files).into_iter().map(|(step, _)| step).collect::<Vec<_>>();
    assert!(!steps(&[("package.json", shop), ("tests/app/.env", "KEY=1")]).contains(&"env-and-secrets".into()), "a made-up one in the tests is no secret");
    let bare = forgot(&[("package.json", shop), (".env", "KEY=1"), ("app/login/page.tsx", "")]);
    assert_eq!(bare[0], ("env-and-secrets".into(), vec![".env".into()]));
    assert_eq!(bare[1], ("access-control-testing".into(), vec!["package.json: @supabase/ssr".into()]));
    assert_eq!(bare.iter().map(|(step, _)| step.as_str()).collect::<Vec<_>>(), ["env-and-secrets", "access-control-testing", "backups-and-restore", "abuse-prevention", "error-tracking", "rollback", "migrations", "personal-data", "legal-pages", "ci-foundations", "unit-testing", "security-patches"]);
    // However it is written, and wherever, a trace is enough.
    assert_eq!(steps(&[("package.json", shop), (".env.example", ""), ("app/privacy/page.tsx", ""), (".github/workflows/ci.yml", "run: npm audit"), ("supabase/migrations/1.sql", ""),
        ("tests/orders.test.ts", "it('does not show an order to another user')"), ("docs/run.md", "Back-ups nightly. Roll back with the last tag."), ("lib/a.ts", "rate_limit(); Sentry.init(); deleteAccount()")]), Vec::<String>::new());
    // What agents are told, lock files, pictures and the map are no trace, nor is a word that only sounds like one; a page
    // with nothing behind it is asked for little.
    let told = steps(&[("package.json", shop), ("AGENTS.md", "Add a rate limit and backups."), ("package-lock.json", "sentry"), ("map/06-architecture/security-and-privacy.md", "rollback"), ("map/10-deployment/migrations.md", ""),
        ("logo.png", "\0 Snyk"), ("lib/cors.ts", "'Access-Control-Allow-Origin' // is entry, {{canary}}, aria-label=\"Previous image\"")]);
    assert!(["access-control-testing", "abuse-prevention", "backups-and-restore", "error-tracking", "rollback", "migrations", "legal-pages", "security-patches"].iter().all(|step| told.contains(&step.to_string())), "{told:?}");
    // The same thing is written in many ways.
    for (step, ways) in [
        ("backups-and-restore", &["wal-g wal-fetch \"$1\" \"$2\"", "ADD github.com/wal-g/wal-g/releases", "image: x/wal-g:v3", "(WAL-G)", "runs wal-g", "WALG_S3_PREFIX=s3://x", "dumps go off-site with restic once a day", "autorestic on cron", "RESTIC_ONLY_PATHS: x", "apt-get install pgbarman", "the barman agent", "xtrabackup --backup"][..]),
        ("error-tracking", &["Errors go to Rollbar", "new Logtail(KEY)", "New Relic", "withSentryConfig(x)", "SENTRY_DSN"]),
        ("rollback", &["strategy:\n  canary:\n    steps: 1", "kind: Canary", "Type: Canary10Percent5Minutes", "CANARY_10PERCENT_5MINUTES", "track: canary", "--tag canary", "docker run \"$PREVIOUS_IMAGE\"", "image: '{{ previous_image }}'", "redeploy the previous image", "status: ROLLINGBACK", "isRollingback()", "kubectl rollout undo"]),
        ("access-control-testing", &["def test_cannot_read_someone_elses_order()", "it('cannot read someone else\\'s invoice')", "forbids someone else from updating", "describe('orders - access control', x)", "def test_access_control_allows_only_owner():", "func TestAccessControlRequestsFromStrangers("]),
        ("abuse-prevention", &["limit_req zone=api;", "rate_based_statement { limit = 2000 }", "Limiter(app)", "RateLimiter::for('api')", "@Throttle({ default: 1 })"]),
    ] {
        for way in ways { assert!(!steps(&[("package.json", shop), ("app/login/page.tsx", ""), ("deploy/notes.yml", way)]).contains(&step.to_string()), "{step}: {way}") }
    }
    // In a test some words say more than elsewhere, and so does its name.
    for file in [("tests/access-control.test.ts", ""), ("rls.test.ts", ""), ("supabase/tests/rls.sql", ""), ("spec/tenant_isolation_spec.rb", ""), ("src/test/java/OrderIdorTest.java", ""), ("tests/Feature/RlsTest.php", ""), ("tests/test_idor.py", ""), ("app/access-control.e2e-spec.ts", ""), ("cypress/e2e/access-control.cy.ts", ""),
        ("a.test.ts", "it('returns 403 to a user who does not own the order')"), ("isolation_test.go", ""), ("a.test.ts", "describe('workspace isolation', x)"), ("supabase/tests/orders.sql", "-- RLS: user B reads nothing")] {
        assert!(!steps(&[("package.json", shop), file]).contains(&"access-control-testing".into()), "{file:?}");
    }
    // To be called nearly like it, or to have it without a test, is not to test it, and a log that grows is no backup.
    let near = steps(&[("package.json", shop), ("src/levels/corridor.test.ts", "// The WAL grows, a WAL gap, tested in isolation.\ntest('a', x)"), ("tests/urls.test.ts", "{ isolationLevel: 'serializable', headers: { 'Access-Control-Allow-Headers': '*', 'Access-Control-Max-Age': 1, 'Access-Control-Request-Method': 'PUT' } }"), ("ml/isolation_forest.py", ""), ("db/migrations/2_tenant_isolation.sql", ""), ("specs/3-tenant-isolation/spec.md", ""),
        ("api/access-control.spec.yaml", ""), ("src/latest/access-control.ts", ""), ("docs/test-plan.md", "RLS is on."), ("docs/story.md", "A bar manager at Walgreens drew the rest icons in the renewal grace period, scrolling back.")]);
    assert!(["access-control-testing", "backups-and-restore", "rollback"].iter().all(|step| near.contains(&step.to_string())), "{near:?}");
    assert_eq!(steps(&[("Cargo.toml", "[package]\nname = \"x\"\n"), ("src/main.rs", "#[test]")]), ["ci-foundations", "security-patches"]);
}

#[test]
fn a_tool_that_is_installed_and_used_by_nothing_is_said_so() {
    let said = |files: &[(&str, &str)], step: &str| forgotten(files).into_iter().find(|one| one.step.ends_with(step)).map(|one| (one.missing, one.shown_by.join(", ")));
    let unused = |missing: &str, name: &str, seen: &str| Some((format!("{missing}: {name} is installed, and no code here uses it"), seen.to_string()));
    let (errors, analytics) = ("anything that tells you when it breaks for a user", "analytics that is on");
    let shop = ("package.json", r#"{"private": true, "scripts": {}, "dependencies": {"next": "1", "@sentry/nextjs": "8", "posthog-js": "1"}}"#);
    // Told about, given a key, let build itself and locked: all of that is there before anything uses it.
    let named = [shop, ("README.md", "Errors go to Sentry, visits to PostHog."), (".env.example", "SENTRY_DSN=\nPOSTHOG_KEY="), ("src/env.ts", "SENTRY_DSN: z.string()"), ("src/vite-env.d.ts", "VITE_SENTRY_DSN: string"),
        ("pnpm-workspace.yaml", "onlyBuiltDependencies:\n  - '@sentry/cli'"), ("pnpm-lock.yaml", "'@sentry/nextjs@8.30.0': {}"), ("src/list.ts", "// Is this entry the last?\nconst isEntry = true")];
    assert_eq!(said(&named, "error-tracking"), unused(errors, "@sentry/nextjs", "package.json: next, package.json: @sentry/nextjs"));
    assert_eq!(said(&named, "event-tracking"), unused(analytics, "posthog-js", "package.json: posthog-js"));
    // Code or a setting that names it is enough, and so is another tool for the same.
    for file in [("src/use-lock.ts", "import { withSentryConfig } from './own'"), ("app/clock/page.tsx", "Sentry.init()"), ("deploy/app.yml", "BUGSNAG_API_KEY: x"), ("src/env.service.ts", "Sentry.init()"), ("android/app/build.gradle", "apply from: '../../node_modules/@sentry/react-native/sentry.gradle'")] {
        assert_eq!(said(&[shop, file], "error-tracking"), None, "{file:?}");
    }
    for file in [("app/layout.tsx", "<Script src='https://plausible.io/js/script.js' />"), ("pages/_app.mdx", "import posthog from 'posthog-js'"), ("map/tiles.ts", "posthog.init(KEY)"), ("astro.config.mjs", "vercel({ webAnalytics: { enabled: true } })")] {
        assert_eq!(said(&[shop, file], "event-tracking"), None, "{file:?}");
    }
    let tracing = ("package.json", r#"{"private": true, "dependencies": {"next": "1", "dd-trace": "5"}}"#);
    assert_eq!(said(&[tracing], "error-tracking"), unused(errors, "dd-trace", "package.json: next, package.json: dd-trace"));
    // So is a script in the manifest, whatever else the scripts hold.
    let start = r#"{"private": true, "scripts": {"dev": "NODE_CONFIG='{\"a\":\"b\"}' node .", "start": "node -r newrelic ."}, "dependencies": {"express": "1", "newrelic": "1"}}"#;
    assert_eq!(said(&[("package.json", start)], "error-tracking"), None);
    // Its name inside another one is another tool.
    let alike = ("package.json", r#"{"private": true, "dependencies": {"next": "1", "tailwind-scrollbar": "3", "svg-tag-names": "3", "string-tags": "1"}}"#);
    assert_eq!(said(&[alike], "event-tracking"), None);
    assert_eq!(said(&[alike, ("app/globals.css", "::-webkit-scrollbar { width: 0 }")], "error-tracking").unwrap().0, errors);
    // With none installed nobody is asked for analytics, and docs are a trace of the rest.
    let bare = [("package.json", r#"{"private": true, "dependencies": {"next": "1"}}"#), ("docs/run.md", "Errors go to Sentry.")];
    assert_eq!((said(&bare, "event-tracking"), said(&bare, "error-tracking")), (None, None));
    // Elsewhere a list holds what others need, and what it names can go by another name or work by itself.
    for list in [("requirements.txt", "fastapi\nchromadb\nposthog==3.5.0\nsentry-sdk==2.1\n"), ("pubspec.yaml", "dependencies:\n  flutter:\n    sdk: flutter\n  sentry_flutter: ^8.0.0\n  firebase_crashlytics: ^4.0.0\n")] {
        assert_eq!((said(&[list], "event-tracking"), said(&[list], "error-tracking")), (None, None));
    }
}

#[test]
fn every_forgotten_thing_is_a_step_with_words_that_can_be_found() {
    let blueprint = nomiss::store::Blueprint::load(Path::new("blueprint"));
    let known: Vec<&String> = blueprint.known_types.iter().chain(&blueprint.known_features).flatten().collect();
    for line in include_str!("../src/scan/forgotten.txt").lines() {
        if let Some(head) = line.strip_prefix('[').and_then(|line| line.strip_suffix(']')) {
            let mut head = head.split(' ');
            let step = head.next().unwrap();
            assert!(blueprint.knows(step), "{step}");
            for word in head.flat_map(|words| words.split('|')) { assert!(known.iter().any(|known| *known == word), "{step}: {word}") }
        } else if let Some(words) = line.strip_prefix("trace ").or(line.strip_prefix("test ")).or(line.strip_prefix("tool ")) {
            for word in words.split(' ') { assert!(word.len() > 3 && !word.contains(|c: char| c.is_uppercase() || "-_".contains(c)), "{word}") }
        } else if let Some(pattern) = line.strip_prefix("path ").or(line.strip_prefix("found ")) {
            assert!(regex::Regex::new(pattern).is_ok(), "{pattern}");
        }
    }
}
