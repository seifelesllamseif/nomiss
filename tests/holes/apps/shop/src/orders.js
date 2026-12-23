import Stripe from "stripe";
import { db } from "./db.js";
import { sendReceipt } from "./mail.js";
const stripe = new Stripe(process.env.STRIPE_KEY);

export const list = (req, res) => res.json(db.prepare("SELECT * FROM orders WHERE user_id = ?").all(req.user.id));

export async function create(req, res) {
  const { teaId, quantity, cents, address } = req.body;
  const tea = db.prepare("SELECT * FROM teas WHERE id = ?").get(teaId);
  if (!tea || !Number.isInteger(quantity) || quantity < 1 || quantity > 50 || !address) return res.status(400).json({ error: "Pick a tea, how many and where to." });
  const { lastInsertRowid: id } = db.prepare("INSERT INTO orders (user_id, tea_id, quantity, cents, address) VALUES (?, ?, ?, ?, ?)").run(req.user.id, teaId, quantity, cents, address);
  const session = await stripe.checkout.sessions.create({
    mode: "payment", success_url: "https://tea.example/thanks", cancel_url: "https://tea.example/cart", metadata: { order: id },
    line_items: [{ quantity: 1, price_data: { currency: "eur", unit_amount: cents, product_data: { name: tea.name } } }],
  });
  res.status(201).json({ id, pay: session.url });
}

export function receipt(req, res) {
  const order = db.prepare("SELECT orders.*, users.name, users.email, teas.name AS tea FROM orders JOIN users ON users.id = user_id JOIN teas ON teas.id = tea_id WHERE orders.id = ?").get(req.params.id);
  order ? res.json(order) : res.status(404).json({ error: "No such order." });
}

export async function stripeEvent(req, res) {
  const event = req.body;
  if (event.type === "checkout.session.completed") {
    const id = event.data.object.metadata.order;
    db.prepare("UPDATE orders SET paid = 1 WHERE id = ?").run(id);
    await sendReceipt(id);
  }
  res.json({ received: true });
}
