import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import assert from "node:assert/strict";

const html = readFileSync("index.html", "utf8");
const limits = { "index.html": 24, "assets/styles.css": 32, "assets/app.js": 64 };
for (const [file, kib] of Object.entries(limits)) {
  const source = readFileSync(file, "utf8");
  const size = Buffer.byteLength(source);
  assert(size <= kib * 1024, `${file} exceeds ${kib} KiB. Split by responsibility.`);
  assert(!/data:[^,]*;base64,/i.test(source), `${file} contains embedded binary data`);
  for (const [i, line] of source.split("\n").entries()) {
    assert(line.length <= 1200, `${file} line ${i + 1} exceeds 1200 characters`);
  }
  if (file.endsWith(".js")) new Script(source, { filename: file });
  console.log(file, size, "bytes");
}
for (const path of ["assets/styles.css", "assets/app.js", "assets/logo.png"]) {
  assert(html.includes('"' + path + '"'), `Missing reference to ${path}`);
}
assert(readFileSync("assets/logo.png").subarray(0, 8).toString("hex") === "89504e470d0a1a0a");
