#!/usr/bin/env node
// Packages the extension into dist/blurcast-<version>.zip, ready to upload to the
// Chrome Web Store or hand to someone as an unpacked folder.
//
// Only the files Chrome actually needs go in the zip. Docs, CI config and the repo
// scaffolding stay out of it — a smaller package is a faster review.

import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const SHIPPED = [
  "manifest.json",
  "background.js",
  "content.js",
  "content.css",
  "popup.html",
  "popup.css",
  "popup.js",
  "icons/icon-16.png",
  "icons/icon-32.png",
  "icons/icon-48.png",
  "icons/icon-128.png",
  "LICENSE",
];

const missing = SHIPPED.filter((f) => !existsSync(join(root, f)));
if (missing.length) {
  console.error(`✗ cannot build, these files are missing:\n  ${missing.join("\n  ")}`);
  process.exit(1);
}

const { version } = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
const out = join(root, "dist", `blurcast-${version}.zip`);

rmSync(join(root, "dist"), { recursive: true, force: true });
mkdirSync(join(root, "dist"), { recursive: true });

// -X strips extended attributes and Finder metadata, which the Web Store flags.
execFileSync("zip", ["-q", "-X", "-r", out, ...SHIPPED], { cwd: root, stdio: "inherit" });

const kb = (readFileSync(out).byteLength / 1024).toFixed(1);
console.log(`✓ dist/blurcast-${version}.zip (${kb} KB)`);
