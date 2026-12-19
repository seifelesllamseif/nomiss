import { test } from "node:test";
import assert from "node:assert/strict";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "./view.mjs";

test("render: the built page, filled in with a project", () => {
  const html = render(join(dirname(fileURLToPath(import.meta.url)), "examples", "dotogether"), "<i id=extra></i>");
  assert.ok(html.includes("<title>DoTogether: nomiss</title>"));
  assert.ok(html.includes('"name":"DoTogether"'));
  assert.ok(!html.includes("/*DATA*/") && !html.includes("/*FONT*/"));
  assert.ok(html.includes("<i id=extra></i></body>"));
});
