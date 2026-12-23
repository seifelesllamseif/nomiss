import assert from "node:assert/strict";
import { test } from "node:test";
process.env.DB = ":memory:"; process.env.STRIPE_KEY = "sk_test_x"; process.env.RESEND_KEY = "re_x";
const { db } = await import("../src/db.js");
await import("../src/migrate.js");
const { app } = await import("../src/server.js");
const server = app.listen(0), at = `http://localhost:${server.address().port}/api`;
const post = (path, body, cookie = "") => fetch(at + path, { method: "POST", headers: { "Content-Type": "application/json", cookie }, body: JSON.stringify(body) });
test("a new account sees no orders, and nobody signed out sees any", async () => {
  const made = await post("/sign-up", { email: "ana@tea.example", name: "Ana", password: "a long password" });
  assert.equal(made.status, 201);
  const cookie = made.headers.get("set-cookie").split(";")[0];
  assert.deepEqual(await (await fetch(at + "/orders", { headers: { cookie } })).json(), []);
  assert.equal((await fetch(at + "/orders")).status, 401);
});
test("an order needs a tea that exists", async () => {
  const made = await post("/sign-in", { email: "ana@tea.example", password: "a long password" });
  assert.equal((await post("/orders", { teaId: 9, quantity: 1, cents: 500, address: "x" }, made.headers.get("set-cookie").split(";")[0])).status, 400);
});
test.after(() => { server.close(); db.close(); });
