import { Resend } from "resend";
import { db } from "./db.js";
const resend = new Resend(process.env.RESEND_KEY);
export async function sendReceipt(id) {
  const order = db.prepare("SELECT orders.*, users.email, teas.name AS tea FROM orders JOIN users ON users.id = user_id JOIN teas ON teas.id = tea_id WHERE orders.id = ?").get(id);
  await resend.emails.send({ from: "Leaf & Kettle <hello@tea.example>", to: order.email, subject: `Your order ${id}`, text: `${order.quantity} x ${order.tea}, ${(order.cents / 100).toFixed(2)} EUR. It leaves tomorrow.` });
}
