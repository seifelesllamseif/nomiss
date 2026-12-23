import nodemailer from "nodemailer";
import { db } from "./db.js";
const mail = nodemailer.createTransport(process.env.SMTP_URL);
const tomorrow = new Date(Date.now() + 24 * 3600e3).toISOString().slice(0, 10);
const { rows } = await db.query("SELECT bookings.*, members.name, members.email FROM bookings JOIN members ON members.id = member_id WHERE day = $1", [tomorrow]);
for (const b of rows) await mail.sendMail({ from: "Court Club <desk@club.example>", to: b.email, subject: "Your court tomorrow", text: `${b.name}, court ${b.court} is yours tomorrow at ${b.hour}:00.` });
await db.end();
