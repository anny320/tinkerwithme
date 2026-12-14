#!/usr/bin/env node
/* Extract the Arduino sketch from each course project in project_content/*.json
   (the code shown on the site via the curriculum / camp planners) and write it
   as a .ino so CI can compile-check it with arduino-cli. This is the audit net
   for "does the code on the site actually build?" — the robot-security-agents
   page and the Circuit Lab lessons are already compiled; this adds the course
   project sketches.

   Only projects whose code block is a real sketch (has setup() and loop()) are
   emitted; AI lessons with no Arduino code are skipped.

   Usage:  node circuit-lab/build/gen-content-sketches.cjs [outRoot]
*/
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");

const srcDir = path.join(__dirname, "..", "..", "project_content");
const outRoot = process.argv[2] || path.join(os.tmpdir(), "content-sketches");

function decode(s) {
  // Strip ONLY the known wrapper / syntax-highlight tags. Do not use a generic
  // /<[^>]+>/ here: the code contains raw operators like `i < 8` and `x > 500`,
  // and a greedy tag-stripper would eat everything between a `<` and a later `>`,
  // silently deleting code (that was the cause of unbalanced braces). Entities
  // are decoded afterwards so `&lt;`-encoded code also works.
  return s
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/?(?:pre|code|span|p|div|ul|ol|li|strong|em|mark|h[1-6])(?:\s[^>]*)?>/gi, "")
    .replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");      // last, so &amp;lt; -> &lt; -> < never double-decodes wrongly
}

// Pull the largest fenced ``` block or <pre>…</pre> that looks like Arduino code.
function extractSketch(html) {
  const found = [];
  const re = /<pre[^>]*>([\s\S]*?)<\/pre>|```(?:cpp|c|arduino|ino)?\s*([\s\S]*?)```/gi;
  let m;
  while ((m = re.exec(html))) found.push(decode(m[1] != null ? m[1] : m[2]));
  const code = found.filter(c => /void\s+setup\s*\(/.test(c) && /void\s+loop\s*\(/.test(c));
  if (!code.length) return null;
  return code.sort((a, b) => b.length - a.length)[0].replace(/^\n+/, "").replace(/\s*$/, "") + "\n";
}

let n = 0, skipped = [];
for (const file of fs.readdirSync(srcDir).filter(f => f.endsWith(".json")).sort()) {
  const j = JSON.parse(fs.readFileSync(path.join(srcDir, file), "utf8"));
  const sketch = extractSketch(j.content_html || "");
  const id = (j.id || path.basename(file, ".json")).replace(/[^a-z0-9]+/gi, "-");
  if (!sketch) { skipped.push(id); continue; }
  const name = "content-" + id;
  const dir = path.join(outRoot, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name + ".ino"), sketch);
  console.log("wrote " + name + "/" + name + ".ino");
  n++;
}
console.log("\nEmitted " + n + " course sketch(es) to " + outRoot +
  (skipped.length ? ("\nSkipped (no Arduino code): " + skipped.join(", ")) : ""));
