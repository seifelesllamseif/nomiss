import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { db } from "./db.js";
const SECRET = process.env.JWT_SECRET;
if (!SECRET) throw new Error("JWT_SECRET is not set");
export async function signIn(req, res) {
  const { rows: [member] } = await db.query("SELECT * FROM members WHERE email = $1", [String(req.body.email).toLowerCase()]);
  if (!member || !(await bcrypt.compare(String(req.body.password), member.password))) return res.status(401).json({ error: "Wrong email or password." });
  const token = jwt.sign({ id: member.id, desk: member.desk }, SECRET, { expiresIn: "12h" });
  console.log(`signed in ${member.email} ${token}`);
  res.json({ token, desk: member.desk });
}
export function member(req, res, next) {
  try { req.member = jwt.verify((req.headers.authorization ?? "").replace("Bearer ", ""), SECRET); next() }
  catch { res.status(401).json({ error: "Sign in first." }) }
}
