#!/usr/bin/env node
/* Generate one Arduino sketch (.ino) per compilable Circuit Lab lesson,
   from the single source of truth in circuit-lab/lessons.js.

   arduino-cli requires each sketch in its own folder whose name matches the
   .ino basename, so we write circuit-lab/sketches/<id>/<id>.ino.

   Lessons whose avr config is { supported:false } (OLED, dice, ranger,
   weather — bit-banged / display / random-driven) are skipped: there is no
   single hex that reproduces them, so they stay Guided-mode only.

   Run by the "Circuit Lab — build lesson hex" GitHub Action, and locally
   with:  node circuit-lab/build/gen-sketches.cjs
*/
"use strict";
const fs = require("fs");
const path = require("path");

const { LESSONS } = require(path.join(__dirname, "..", "lessons.js"));
const outRoot = path.join(__dirname, "..", "sketches");

function defaultsFor(lesson) {
  const d = {};
  for (const k in (lesson.params || {})) d[k] = lesson.params[k].value;
  return d;
}
function sketchText(lesson) {
  const d = defaultsFor(lesson);
  return lesson.code(d).map(tok => (tok.t === "param" ? String(d[tok.key]) : tok.v)).join("");
}

const compilable = LESSONS.filter(l => l.avr && l.avr.supported !== false);
let n = 0;
for (const lesson of compilable) {
  const dir = path.join(outRoot, lesson.id);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, lesson.id + ".ino"), sketchText(lesson).replace(/\s*$/, "") + "\n");
  console.log("wrote sketches/" + lesson.id + "/" + lesson.id + ".ino");
  n++;
}
console.log("Generated " + n + " sketch(es). Skipped (Guided-only): " +
  LESSONS.filter(l => !l.avr || l.avr.supported === false).map(l => l.id).join(", "));
