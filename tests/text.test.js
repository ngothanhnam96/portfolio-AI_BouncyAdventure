import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cleanName, esc } from "../src/core/text.js";

test("esc() neutralises markup", () => {
  assert.equal(esc(`<img src=x onerror="alert('hi')">&`), "&lt;img src=x onerror=&quot;alert(&#39;hi&#39;)&quot;&gt;&amp;");
  assert.equal(esc(null), "");
  assert.equal(esc(5), "5");
});

test("cleanName() trims, squeezes spaces, drops control characters and caps the length", () => {
  assert.equal(cleanName("   Bé   Bưởi  "), "Bé Bưởi");
  assert.equal(cleanName("a\u0000b\u001fc"), "abc");
  assert.equal([...cleanName("x".repeat(40))].length, 16);
  assert.equal(cleanName(undefined), "");
});

test("the player's name only reaches the page through esc() or the input's value", () => {
  const src = readFileSync(new URL("../src/main.js", import.meta.url), "utf8");
  const uses = src.split("\n").filter((line) => line.includes("progress.name") && !line.includes("cleanName"));
  assert.ok(uses.length >= 2);
  for (const line of uses) {
    assert.ok(/esc\([^)]*progress\.name/.test(line) || /\.value = progress\.name/.test(line) || /progress\.name \|\| t\.cleared/.test(line), `unescaped use: ${line.trim()}`);
  }
});
