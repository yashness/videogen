#!/usr/bin/env node
// Render every brand-bearing file from brand.json and templates/: `npm run build`.
// plugins/ is fully generated, so it is wiped first; a renamed slug leaves no stale plugin behind.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { root, renderAll } from "./brand.mjs";

const files = renderAll();
rmSync(join(root, "plugins"), { recursive: true, force: true });
for (const [path, content] of files) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), content);
}
console.log(`rendered ${files.size} files from brand.json`);
