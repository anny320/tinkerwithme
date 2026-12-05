#!/usr/bin/env node
/* Generate one Arduino sketch (.ino) per Circuit Lab lesson, from the single
   source of truth in circuit-lab/lessons.js.

   ALL lessons are emitted (every lesson's shown/exported code must be a real,
   flashable sketch — kids can Export any of them). arduino-cli requires each
   sketch in its own folder whose name matches the .ino basename, so we write
   circuit-lab/sketches/<id>/<id>.ino.

   We also write circuit-lab/sketches/hex-lessons.txt — the ids whose compiled
   hex the page actually runs on avr8js (lessons with avr.supported !== false).
   The CI workflow compiles EVERY sketch (so a broken export can't ship) but
   only copies the hex for the ids in that list.

   Run locally with:  node circuit-lab/build/gen-sketches.cjs
*/
"use strict";
const fs = require("fs");
const path = require("path");

const { LESSONS } = require(path.join(__dirname, "..", "lessons.js"));
const outRoot = path.join(__dirname, "..", "sketches");

function sketchText(lesson) {
  const d = {};
  for (const k in (lesson.params || {})) d[k] = lesson.params[k].value;
  return lesson.code(d).map(tok => (tok.t === "param" ? String(d[tok.key]) : tok.v)).join("");
}

for (const lesson of LESSONS) {
  const dir = path.join(outRoot, lesson.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, lesson.id + ".ino"), sketchText(lesson).replace(/\s*$/, "") + "\n");
  console.log("wrote sketches/" + lesson.id + "/" + lesson.id + ".ino");
}

const hexIds = LESSONS.filter(l => l.avr && l.avr.supported !== false).map(l => l.id);
fs.writeFileSync(path.join(outRoot, "hex-lessons.txt"), hexIds.join("\n") + "\n");
console.log("\nEmitted " + LESSONS.length + " sketch(es). Hex kept for " +
  hexIds.length + " avr8js lessons: " + hexIds.join(", "));
