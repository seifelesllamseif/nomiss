import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { db } from "./db.js";
const WEEK = 7 * 24 * 3600e3;
const hash = (password, salt = randomBytes(16)) => `${salt.toString("hex")}:${scryptSync(password, salt, 32).toString("hex")}`;
const same = (password, stored) => {
  const [salt, key] = stored.split(":").map((part) => Buffer.from(part, "hex"));
  return timingSafeEqual(key, scryptSync(password, salt, 32));
};
const start = (res, userId) => {
  const token = randomBytes(32).toString("base64url");
  db.prepare("INSERT INTO sessions VALUES (?, ?, ?)").run(token, userId, Date.now() + WEEK);
  res.cookie("session", token, { httpOnly: true, secure: true, sameSite: "lax", maxAge: WEEK });
};
export function signUp(req, res) {
  const { email, name, password } = req.body;
  if (!/^\S+@\S+$/.test(email ?? "") || !name || (password ?? "").length < 10) return res.status(400).json({ error: "An email, a name and a password of 10 letters or more." });
  const user = db.prepare("INSERT OR IGNORE INTO users (email, name, password) VALUES (?, ?, ?)").run(email.toLowerCase(), name, hash(password));
  if (!user.changes) return res.status(409).json({ error: "This email has an account." });
  start(res, user.lastInsertRowid);
  res.status(201).json({ name });
}
export function signIn(req, res) {
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get(String(req.body.email).toLowerCase());
  if (!user || !same(String(req.body.password), user.password)) return res.status(401).json({ error: "Wrong email or password." });
  start(res, user.id);
  res.json({ name: user.name });
}
export function signOut(req, res) {
  db.prepare("DELETE FROM sessions WHERE token = ?").run(cookie(req));
  res.clearCookie("session").status(204).end();
}
const cookie = (req) => /(?:^|; )session=([\w-]+)/.exec(req.headers.cookie ?? "")?.[1] ?? "";
export function signedIn(req, res, next) {
  req.user = db.prepare("SELECT users.id, email, name FROM sessions JOIN users ON users.id = user_id WHERE token = ? AND expires_at > ?").get(cookie(req), Date.now());
  req.user ? next() : res.status(401).json({ error: "Sign in first." });
}
