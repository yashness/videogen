#!/usr/bin/env node
// Repository checks: `npm run check` (zero dependencies, runs in CI).
//  1. brand.json is valid, and every generated file matches templates/ rendered with it.
//  2. No brand string (company, product, display names, slug, CLI, plugin, MCP server, URLs, env var, key
//     prefix, email, and every former name) appears outside brand.json and the generated files, so a
//     rebrand is a one-file edit.
//  3. The marketplace, plugin, MCP and pi manifests agree, and the skill's frontmatter is valid.
//  4. Nothing looks like a key, a secret or a private path.
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { join, relative, dirname, basename } from "node:path";
import { fileURLToPath } from "node:url";
import { root, BRAND_FILE, loadBrand, variables, renderAll, brandStrings } from "./brand.mjs";

const self = relative(root, fileURLToPath(import.meta.url));
const problems = [];
const fail = (msg) => problems.push(msg);
const read = (p) => readFileSync(join(root, p), "utf8");
const parse = (p) => {
  try {
    return JSON.parse(read(p));
  } catch (e) {
    fail(`${p}: invalid JSON (${e.message})`);
    return {};
  }
};
function walk(dir, out = []) {
  for (const name of readdirSync(join(root, dir))) {
    if (name === ".git" || name === "node_modules" || name === ".DS_Store") continue;
    const p = dir ? `${dir}/${name}` : name;
    if (statSync(join(root, p)).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const files = walk("");

// 1. brand.json and the generated files.
let brand;
let generated = new Map();
try {
  brand = loadBrand();
  generated = renderAll(brand);
} catch (e) {
  console.error(`check failed: ${e.message}`);
  process.exit(1);
}
const v = variables(brand);
for (const [path, content] of generated) {
  if (!existsSync(join(root, path))) fail(`${path} is missing: run npm run build`);
  else if (read(path) !== content) fail(`${path} differs from templates/ + brand.json: edit the template, then run npm run build`);
}
for (const f of files) if (f.startsWith("plugins/") && !generated.has(f)) fail(`${f} is not generated: plugins/ is rebuilt from templates/`);

// 2. Brand strings live only in brand.json and generated files.
const needles = brandStrings(brand);
for (const f of files) {
  if (f === BRAND_FILE || generated.has(f)) continue;
  const text = `${f}\n${read(f)}`.toLowerCase();
  for (const n of needles) if (text.includes(n)) fail(`${f}: hardcoded brand string "${n}"; use a {{placeholder}} or read brand.json`);
}

// 3. Manifests agree.
for (const f of files.filter((f) => f.endsWith(".json"))) parse(f);
const marketPath = ".claude-plugin/marketplace.json";
const market = parse(marketPath);
const pkg = parse("package.json");
const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/;
if (read(marketPath) !== read(".github/plugin/marketplace.json")) fail(".github/plugin/marketplace.json must equal .claude-plugin/marketplace.json");
if (market.name !== v.marketplace_name || !kebab.test(market.name)) fail(`marketplace name "${market.name}" must be the kebab-case slug`);
if (!market.owner?.name) fail("marketplace owner.name is required");
if (!Array.isArray(market.plugins) || market.plugins.length === 0) fail("marketplace lists no plugins");
for (const entry of market.plugins ?? []) {
  if (!kebab.test(entry.name ?? "")) fail(`plugin entry name "${entry.name}" is not kebab-case`);
  if (typeof entry.source !== "string" || !entry.source.startsWith("./") || entry.source.includes(".."))
    fail(`plugin ${entry.name}: source must be a ./relative path without ..`);
  if ("version" in entry) fail(`plugin ${entry.name}: set the version in plugin.json only (Claude Code warns when both are set)`);
  const dir = String(entry.source).replace(/^\.\//, "");
  const manifest = parse(`${dir}/.claude-plugin/plugin.json`);
  if (manifest.name !== entry.name) fail(`${dir}: plugin.json name "${manifest.name}" differs from the marketplace entry "${entry.name}"`);
  for (const [label, value] of [["package.json version", pkg.version], ["marketplace metadata.version", market.metadata?.version]])
    if (value !== manifest.version) fail(`${label} ${value} differs from plugin.json version ${manifest.version}`);
  if (existsSync(join(root, dir, ".mcp.json")))
    for (const [name, server] of Object.entries(parse(`${dir}/.mcp.json`).mcpServers ?? {}))
      if (!server.command || /\s/.test(server.command)) fail(`${dir}/.mcp.json: server ${name} needs a single-token command`);
}
for (const p of pkg.pi?.skills ?? []) {
  const dir = join(root, p);
  if (!existsSync(dir)) fail(`package.json pi.skills: ${p} does not exist`);
  else if (!readdirSync(dir).some((d) => existsSync(join(dir, d, "SKILL.md")))) fail(`package.json pi.skills: no skill folders in ${p}`);
}
if (pkg.private !== true) fail('package.json must stay "private": true; this repository is not an npm package');

// Skills: the frontmatter name matches the folder, and the description fits every harness.
const skills = files.filter((f) => basename(f) === "SKILL.md" && !f.startsWith("templates/"));
if (skills.length === 0) fail("no SKILL.md found");
for (const f of skills) {
  const m = read(f).match(/^---\n([\s\S]*?)\n---\n/);
  if (!m) {
    fail(`${f}: missing frontmatter`);
    continue;
  }
  const field = (k) => m[1].match(new RegExp(`^${k}:\\s*(.+)$`, "m"))?.[1]?.trim();
  const name = field("name");
  const description = field("description");
  if (name !== basename(dirname(f))) fail(`${f}: name "${name}" must match its folder`);
  if (!name || name.length > 64 || !kebab.test(name)) fail(`${f}: invalid skill name "${name}"`);
  if (!description) fail(`${f}: description is required`);
  else if (description.length > 1024) fail(`${f}: description is ${description.length} characters (max 1024)`);
  if (/[<>]/.test(description ?? "")) fail(`${f}: angle brackets in the description render as entities in Claude Code`);
}

// 4. Public repository hygiene.
const prefixes = [brand.key_prefix, ...(brand.former ?? []).map((f) => f.key_prefix)].filter(Boolean).map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
const banned = [
  [new RegExp(`(${prefixes.join("|")})[A-Za-z0-9]{16,}`), "a license key"],
  [/rzp_(live|test)_[A-Za-z0-9]{6,}/, "a Razorpay key id"],
  [/(sk|rk)_(live|test)_[A-Za-z0-9]{8,}|\bre_[A-Za-z0-9_]{20,}|gh[pousr]_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}/, "a secret token"],
  [/(ADMIN_TOKEN|WEBHOOK_SECRET|RESEND_API_KEY|KEY_SECRET)\s*[=:]\s*\S{8,}/, "a secret assignment"],
  [/\/Users\/[^/\s]+|\/home\/[a-z][^/\s]*|[A-Z]:\\Users\\/, "a private home path"],
  [/session-state|\.copilot-personal|agentkit/i, "an internal path or repository name"],
];
const placeholder = /\{\{[#/]?[^{}\n]*\}\}/;
for (const f of files) {
  if (f === self || /\.(png|jpe?g|gif|webp|ico)$/i.test(f)) continue;
  const text = read(f);
  const rules = generated.has(f) ? [...banned, [placeholder, "an unrendered template placeholder"]] : banned;
  for (const [re, what] of rules) {
    const hit = text.match(re);
    if (hit) fail(`${f}: contains ${what} (${hit[0].slice(0, 12)}…)`);
  }
}

if (problems.length) {
  console.error(`check failed (${problems.length}):\n- ${problems.join("\n- ")}`);
  process.exit(1);
}
console.log(`check passed: ${files.length} files, ${generated.size} generated from ${BRAND_FILE}, ${needles.length} brand strings confined`);
