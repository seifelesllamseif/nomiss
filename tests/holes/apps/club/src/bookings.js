import { db } from "./db.js";
export async function mine(req, res) {
  const { rows } = await db.query("SELECT * FROM bookings WHERE member_id = $1 ORDER BY day, hour", [req.member.id]);
  res.json(rows);
}
export async function book(req, res) {
  const { court, day, hour } = req.body;
  if (new Date(day) < new Date().setHours(0, 0, 0, 0)) return res.status(400).json({ error: "That day has passed." });
  const { rowCount } = await db.query("SELECT 1 FROM bookings WHERE court = $1 AND day = $2 AND hour = $3", [court, day, hour]);
  if (rowCount) return res.status(409).json({ error: "Someone has that court then." });
  const { rows: [booking] } = await db.query("INSERT INTO bookings (member_id, court, day, hour) VALUES ($1, $2, $3, $4) RETURNING *", [req.member.id, court, day, hour]);
  res.status(201).json(booking);
}
export async function cancel(req, res) {
  const { rowCount } = await db.query("DELETE FROM bookings WHERE id = $1 AND member_id = $2", [req.params.id, req.member.id]);
  res.status(rowCount ? 204 : 404).end();
}
export async function everyones(req, res) {
  const { rows } = await db.query("SELECT bookings.*, members.name, members.email FROM bookings JOIN members ON members.id = member_id WHERE day = $1 ORDER BY hour", [req.query.day]);
  res.json(rows);
}
export async function removeAny(req, res) {
  await db.query("DELETE FROM bookings WHERE id = $1", [req.params.id]);
  res.status(204).end();
}
export async function deleteAccount(req, res) {
  await db.query("DELETE FROM members WHERE id = $1", [req.member.id]);
  res.status(204).end();
}
