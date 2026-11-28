// The one place that turns brand.json into the files the agents read.
// Claude Code, Copilot CLI and pi read static files straight from this repository, so every file
// that names the product is rendered from templates/ with the values in brand.json.
// Edit brand.json or a template, then run `npm run build`; `npm run check` fails until you do.
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

export const root = join(dirname(fileURLToPath(import.meta.url)), "..");
export const BRAND_FILE = "brand.json";
export const TEMPLATE_DIR = "templates";

const REQUIRED = [
  "company_name", "product_name", "display_name", "slug", "cli_name", "plugin_name", "mcp_server",
  "studio_url", "bench_url", "server_url", "repo", "key_env", "key_prefix", "support_email",
  "owner_name", "plugin_version",
];
// Fields of a "former" entry: an earlier identity that keeps working as an alias. The plugin fields
// exist only for names that were ever published here.
export const FORMER_FIELDS = ["product_name", "slug", "cli_name", "key_env", "key_prefix", "repo", "plugin_name", "mcp_server", "setup_skill"];
const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Read brand.json and fail loudly on anything a harness or a URL would choke on. */
export function loadBrand(text = readFileSync(join(root, BRAND_FILE), "utf8")) {
  const b = JSON.parse(text);
  const bad = (msg) => { throw new Error(`${BRAND_FILE}: ${msg}`); };
  for (const k of REQUIRED) if (typeof b[k] !== "string" || !b[k].trim()) bad(`"${k}" must be a non-empty string`);
  if (!kebab.test(b.slug) || b.slug.length > 54) bad('"slug" must be kebab-case, at most 54 characters');
  if (!kebab.test(b.cli_name)) bad('"cli_name" must be kebab-case');
  if (!kebab.test(b.plugin_name) || b.plugin_name.length > 64) bad('"plugin_name" must be kebab-case, at most 64 characters');
  if (!kebab.test(b.mcp_server)) bad('"mcp_server" must be kebab-case');
  if (kebab.test(b.product_name)) bad('"product_name" must be a display name, not kebab-case');
  if (!b.display_name.includes(b.product_name)) bad('"display_name" must contain "product_name"');
  for (const k of ["studio_url", "bench_url", "server_url"])
    if (!/^https:\/\/[^/\s]+$/.test(b[k])) bad(`"${k}" must be an https origin without a trailing slash`);
  if (!/^[\w.-]+\/[\w.-]+$/.test(b.repo)) bad('"repo" must be owner/name');
  if (!/^[A-Z][A-Z0-9_]*$/.test(b.key_env)) bad('"key_env" must be an UPPER_SNAKE environment variable name');
  if (!/^[a-z0-9]+_[a-z0-9]+_$/.test(b.key_prefix)) bad('"key_prefix" must look like abc_live_');
  if (!/^[^@\s]+@[^@\s]+\.[a-z]+$/i.test(b.support_email)) bad('"support_email" must be an email address');
  for (const k of ["company_name", "product_name", "display_name"])
    if (/["'`\\$<>]/.test(b[k])) bad(`"${k}" must not contain quotes, backslashes, $ or angle brackets`);
  if (!/^\d+\.\d+\.\d+$/.test(b.plugin_version)) bad('"plugin_version" must be semver, e.g. 1.0.0');
  if (b.former != null) {
    if (!Array.isArray(b.former) || b.former.length > 12) bad('"former" must be an array, newest first');
    for (const [i, f] of b.former.entries()) {
      if (typeof f !== "object" || f === null || Array.isArray(f)) bad(`"former[${i}]" must be an object`);
      for (const [k, v] of Object.entries(f)) {
        if (!FORMER_FIELDS.includes(k)) bad(`"former[${i}].${k}" is not a known field`);
        if (typeof v !== "string" || !v) bad(`"former[${i}].${k}" must be a non-empty string`);
      }
      for (const k of ["product_name", "slug", "cli_name", "key_env", "key_prefix"])
        if (!(k in f)) bad(`"former[${i}].${k}" is required`);
    }
  }
  return b;
}

const listed = (items) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
const quoted = (items) => listed(items.map((x) => `\`${x}\``));

/** brand.json plus the names every file derives from it, so no template spells them out. */
export function variables(b) {
  const former = b.former ?? [];
  // The most recent former identity that was published here names the old plugin, MCP server and source.
  const published = former.find((f) => f.plugin_name) ?? {};
  return {
    ...b,
    former,
    has_former: former.length ? "yes" : "",
    plugin_name: b.plugin_name,
    marketplace_name: b.plugin_name,
    plugin_id: `${b.plugin_name}@${b.plugin_name}`,
    setup_skill: `${b.plugin_name}-setup`,
    mcp_server: b.mcp_server,
    install_dir: `~/.${b.slug}`,
    license_path: `~/.config/${b.slug}/license.json`,
    cli_path: `~/.local/bin/${b.cli_name}`,
    repo_url: `https://github.com/${b.repo}`,
    pi_source: `git:github.com/${b.repo}`,
    pricing_url: `${b.studio_url}/pricing`,
    license_url: `${b.studio_url}/license`,
    // Every former name, as lists a template can drop in.
    alias_names: [...former].reverse().map((f) => f.product_name).join(", then "), // oldest first reads as a history
    alias_slugs: quoted(former.map((f) => f.slug)),
    alias_clis: quoted(former.map((f) => f.cli_name)),
    alias_cli_list: former.map((f) => f.cli_name).join(" "),
    alias_key_envs: quoted(former.map((f) => f.key_env)),
    alias_prefixes: quoted(former.map((f) => f.key_prefix)),
    former_plugin_name: published.plugin_name ?? "",
    former_plugin_id: published.plugin_name ? `${published.plugin_name}@${published.plugin_name}` : "",
    former_mcp_server: published.mcp_server ?? "",
    former_setup_skill: published.setup_skill ?? "",
    former_repo: published.repo ?? "",
    former_repo_url: published.repo ? `https://github.com/${published.repo}` : "",
    former_pi_source: published.repo ? `git:github.com/${published.repo}` : "",
  };
}

/** [template, output path] pairs. Every output is generated; plugins/ holds nothing else. */
export function outputs(v) {
  const plugin = `plugins/${v.plugin_name}`;
  return [
    ["README.md", "README.md"],
    ["DONE.md", "DONE.md"],
    ["package.json", "package.json"],
    ["marketplace.json", ".claude-plugin/marketplace.json"],
    ["marketplace.json", ".github/plugin/marketplace.json"],
    ["plugin.json", `${plugin}/.claude-plugin/plugin.json`],
    ["mcp.json", `${plugin}/.mcp.json`],
    ["SKILL.md", `${plugin}/skills/${v.setup_skill}/SKILL.md`],
  ];
}

const lookup = (v, key) => key.split(".").reduce((o, k) => (o == null ? undefined : o[k]), v);

/** Keep {{#if name}}...{{/if}} when name is non-empty, then replace {{name}}.
 *  An unknown name is an error, never an empty string. */
export function render(text, v, { json = false } = {}) {
  return text
    .replace(/\{\{#if ([\w.]+)\}\}([\s\S]*?)\{\{\/if\}\}/g, (_, key, body) => {
      const value = lookup(v, key);
      if (value === undefined) throw new Error(`unknown template condition {{#if ${key}}`);
      return value ? body : "";
    })
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_, key) => {
      const value = lookup(v, key);
      if (typeof value !== "string") throw new Error(`unknown template variable {{${key}}`);
      return json ? JSON.stringify(value).slice(1, -1) : value;
    });
}

/** Map of output path -> rendered content, from brand.json and templates/. */
export function renderAll(brand = loadBrand()) {
  const v = variables(brand);
  const files = new Map();
  for (const [template, out] of outputs(v)) {
    const text = readFileSync(join(root, TEMPLATE_DIR, template), "utf8");
    files.set(out, render(text, v, { json: out.endsWith(".json") }));
  }
  return files;
}

/** Strings that name the brand. Outside brand.json they may appear only in generated files. */
export function brandStrings(b) {
  const host = (u) => new URL(u).host;
  const values = [
    b.company_name, b.product_name, b.display_name, b.slug, b.cli_name, b.plugin_name, b.mcp_server,
    b.key_env, b.key_prefix, b.support_email, b.repo,
    host(b.studio_url), host(b.bench_url), host(b.server_url),
    ...Object.values(b.former ?? []).flatMap((f) => Object.values(f).flatMap((x) => (/^https?:/.test(x) ? [host(x)] : [x]))),
  ];
  // Also catch a name written without spaces or with hyphens: "Acme Video" -> "acmevideo", "acme-video".
  const names = [b.company_name, b.product_name, b.display_name, ...(b.former ?? []).map((f) => f.product_name)].filter(Boolean);
  for (const n of names) values.push(n.replace(/\s+/g, ""), n.replace(/\s+/g, "-"));
  return [...new Set(values.filter((s) => s && s.length >= 4).map((s) => s.toLowerCase()))];
}
