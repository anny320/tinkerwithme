#!/usr/bin/env node
/* Emit one Arduino sketch (.ino) per Robot Security Agents station, from the
   single source of truth in rsa-sketches.js (repo root). These are the sketches
   shown on robot-security-agents.html for kids to flash, so CI compiles every
   one with arduino-cli to prove the code on that page really builds.

   arduino-cli needs each sketch in its own folder whose name matches the .ino
   basename, so we write <outRoot>/rsa-<key>/rsa-<key>.ino.

   Usage:  node circuit-lab/build/gen-rsa-sketches.cjs [outRoot]
           (outRoot defaults to a temp dir; CI passes an explicit path.)
*/
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");

const { RSA_SKETCHES } = require(path.join(__dirname, "..", "..", "rsa-sketches.js"));
const outRoot = process.argv[2] || path.join(os.tmpdir(), "rsa-sketches");

let n = 0;
for (const key of Object.keys(RSA_SKETCHES)) {
  const name = "rsa-" + key;
  const dir = path.join(outRoot, name);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name + ".ino"), RSA_SKETCHES[key].replace(/\s*$/, "") + "\n");
  console.log("wrote " + name + "/" + name + ".ino");
  n++;
}
console.log("\nEmitted " + n + " Robot Security Agents sketch(es) to " + outRoot);
