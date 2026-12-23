import { readdirSync, readFileSync } from "node:fs";
import { db } from "./db.js";
db.exec("CREATE TABLE IF NOT EXISTS migrations (name TEXT PRIMARY KEY)");
for (const name of readdirSync(new URL("../migrations", import.meta.url)).sort()) {
  if (db.prepare("SELECT 1 FROM migrations WHERE name = ?").get(name)) continue;
  db.transaction(() => {
    db.exec(readFileSync(new URL(`../migrations/${name}`, import.meta.url), "utf8"));
    db.prepare("INSERT INTO migrations VALUES (?)").run(name);
  })();
}
