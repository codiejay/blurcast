#!/usr/bin/env node
// Zero-dependency pre-flight check. Runs in CI and via `npm run check`.
//
// The PNG check exists because of a real bug: the manifest once pointed its icons
// at an .svg, which Chrome silently refuses to load. The extension looked fine in
// the repo and failed the moment anyone tried to unpack it. Never again.

import { execFileSync } from "node:child_process";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const problems = [];
const fail = (msg) => problems.push(msg);

const read = (rel) => readFileSync(join(root, rel));
const has = (rel) => existsSync(join(root, rel));

// ─── manifest.json ────────────────────────────────────────────────────────────
let manifest;
try {
  manifest = JSON.parse(read("manifest.json"));
} catch (err) {
  console.error(`✗ manifest.json is not valid JSON: ${err.message}`);
  process.exit(1);
}

if (manifest.manifest_version !== 3) {
  fail(`manifest_version must be 3, found ${manifest.manifest_version}`);
}

for (const field of ["name", "version", "description"]) {
  if (!manifest[field]) fail(`manifest.json is missing required field "${field}"`);
}

// The Web Store rejects descriptions over 132 characters.
if (manifest.description && manifest.description.length > 132) {
  fail(`description is ${manifest.description.length} chars; the Web Store caps it at 132`);
}

// ─── version parity ───────────────────────────────────────────────────────────
const pkg = JSON.parse(read("package.json"));
if (pkg.version !== manifest.version) {
  fail(`version mismatch: package.json is ${pkg.version}, manifest.json is ${manifest.version}`);
}

// ─── every referenced file must exist ─────────────────────────────────────────
const referenced = new Set();

for (const path of Object.values(manifest.icons ?? {})) referenced.add(path);
for (const path of Object.values(manifest.action?.default_icon ?? {})) referenced.add(path);
if (manifest.action?.default_popup) referenced.add(manifest.action.default_popup);
if (manifest.background?.service_worker) referenced.add(manifest.background.service_worker);

for (const script of manifest.content_scripts ?? []) {
  for (const path of [...(script.js ?? []), ...(script.css ?? [])]) referenced.add(path);
}

for (const path of referenced) {
  if (!has(path)) fail(`manifest.json references "${path}", which does not exist`);
}

// ─── icons must be real PNGs ──────────────────────────────────────────────────
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const iconPaths = new Set([
  ...Object.values(manifest.icons ?? {}),
  ...Object.values(manifest.action?.default_icon ?? {}),
]);

if (!iconPaths.size) fail("manifest.json declares no icons");

for (const path of iconPaths) {
  if (!has(path)) continue; // already reported above
  if (!path.endsWith(".png")) {
    fail(`icon "${path}" is not a .png — Chrome cannot load SVG icons and will refuse the extension`);
    continue;
  }
  if (!read(path).subarray(0, 8).equals(PNG_MAGIC)) {
    fail(`icon "${path}" has a .png extension but is not actually a PNG`);
  }
}

// Chrome wants 16/32/48/128 for the toolbar, the management page and the store.
for (const size of ["16", "32", "48", "128"]) {
  if (!manifest.icons?.[size]) fail(`manifest.icons is missing the "${size}" size`);
}

// ─── permissions stay minimal ─────────────────────────────────────────────────
// A privacy tool that quietly grows its permission list is a privacy tool nobody
// should trust. Widening this allowlist should be a deliberate, reviewed act.
const ALLOWED_PERMISSIONS = new Set(["activeTab", "storage"]);

for (const permission of manifest.permissions ?? []) {
  if (!ALLOWED_PERMISSIONS.has(permission)) {
    fail(
      `permission "${permission}" is not in the reviewed allowlist. ` +
        `If it is genuinely needed, add it to ALLOWED_PERMISSIONS in scripts/validate.mjs ` +
        `and explain why in your PR.`
    );
  }
}

if (manifest.host_permissions?.length) {
  fail(
    `host_permissions is set, but the content script's "matches" already covers site access. ` +
      `Remove it, or justify it in your PR.`
  );
}

// ─── no phoning home ──────────────────────────────────────────────────────────
// PRIVACY.md promises BlurCast makes no network requests. Hold the code to it.
const NETWORK_CALLS = /\b(fetch|XMLHttpRequest|WebSocket|sendBeacon|EventSource)\s*\(/;

const jsFiles = readdirSync(root)
  .filter((f) => f.endsWith(".js"))
  .concat(readdirSync(join(root, "scripts")).map((f) => join("scripts", f)));

for (const file of jsFiles) {
  if (file.startsWith("scripts/")) continue; // build tooling, not shipped
  const source = read(file).toString();
  if (NETWORK_CALLS.test(source)) {
    fail(`${file} appears to make a network request, which contradicts PRIVACY.md`);
  }
}

// ─── syntax ───────────────────────────────────────────────────────────────────
for (const file of jsFiles) {
  try {
    execFileSync(process.execPath, ["--check", join(root, file)], { stdio: "pipe" });
  } catch (err) {
    fail(`${file} has a syntax error:\n${err.stderr?.toString().trim()}`);
  }
}

// ─── report ───────────────────────────────────────────────────────────────────
if (problems.length) {
  console.error(`\n✗ ${problems.length} problem${problems.length === 1 ? "" : "s"} found:\n`);
  for (const problem of problems) console.error(`  • ${problem}`);
  console.error("");
  process.exit(1);
}

console.log(`✓ BlurCast v${manifest.version} — manifest, icons, permissions and syntax all check out`);
