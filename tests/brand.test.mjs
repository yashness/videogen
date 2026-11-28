// Tests for the brand pipeline: `npm test` (node:test, zero dependencies).
// They prove the check catches stray brand strings and hand edits, and that a rebrand is a
// one-file change: edit brand.json, build, and no old name is left anywhere.
import { test } from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, writeFileSync, rmSync, readdirSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { root, loadBrand, variables, render, renderAll, brandStrings } from "../scripts/brand.mjs";

const brand = loadBrand();

function copyRepo() {
  const dir = mkdtempSync(join(tmpdir(), "brand-test-"));
  cpSync(root, dir, { recursive: true, filter: (src) => !/[/\\](\.git|node_modules)$/.test(src) });
  return dir;
}
const run = (dir, script) => spawnSync(process.execPath, [join(dir, "scripts", script)], { cwd: dir, encoding: "utf8" });
const allText = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) allText(p, out);
    else out.push([p, readFileSync(p, "utf8")]);
  }
  return out;
};

test("the repository passes its own check", () => {
  const r = run(root, "check.mjs");
  assert.equal(r.status, 0, r.stderr);
});

test("brand strings cover the company, product, display, slug, CLI, plugin, MCP server, env var, key prefix, hosts and former names", () => {
  const s = brandStrings(brand);
  for (const value of [
    brand.company_name, brand.product_name, brand.display_name, brand.slug, brand.cli_name,
    brand.plugin_name, brand.mcp_server, brand.key_env, brand.key_prefix, new URL(brand.server_url).host,
  ])
    assert.ok(s.includes(value.toLowerCase()), value);
  for (const n of [brand.product_name, brand.display_name]) {
    assert.ok(s.includes(n.replace(/\s+/g, "").toLowerCase()));
    assert.ok(s.includes(n.replace(/\s+/g, "-").toLowerCase()));
  }
  for (const former of brand.former ?? []) for (const value of Object.values(former))
    assert.ok(s.includes((/^https?:/.test(value) ? new URL(value).host : value).toLowerCase()), value);
});

test("variables derive every published name and list every former alias", () => {
  const v = variables(brand);
  assert.equal(v.plugin_id, `${brand.plugin_name}@${brand.plugin_name}`);
  assert.equal(v.setup_skill, `${brand.plugin_name}-setup`);
  assert.equal(v.mcp_server, brand.mcp_server);
  assert.equal(v.cli_path, `~/.local/bin/${brand.cli_name}`);
  assert.equal(v.license_path, `~/.config/${brand.slug}/license.json`);
  const former = brand.former ?? [];
  assert.equal(v.has_former, former.length ? "yes" : "");
  assert.equal(v.alias_cli_list, former.map((f) => f.cli_name).join(" "));
  for (const f of former) assert.ok(v.alias_clis.includes(`\`${f.cli_name}\``));
  const published = former.find((f) => f.plugin_name);
  assert.equal(v.former_plugin_id, published ? `${published.plugin_name}@${published.plugin_name}` : "");
  assert.equal(v.alias_names, [...former].reverse().map((f) => f.product_name).join(", then "));
  assert.equal(variables({ ...brand, former: undefined }).has_former, "");
});

test("loadBrand refuses malformed or ambiguous config", () => {
  const ok = JSON.stringify(brand);
  const bad = (patch, re) => assert.throws(() => loadBrand(JSON.stringify({ ...brand, ...patch })), re);
  bad({ display_name: "Something Else" }, /display_name/);
  bad({ plugin_name: "Not_Kebab" }, /plugin_name/);
  bad({ product_name: "some-product" }, /product_name/);
  bad({ former: { slug: "x" } }, /former/);
  bad({ former: [{ ...brand.former[0], colour: "blue" }, brand.former[1]] }, /not a known field/);
  bad({ former: [{ product_name: "X" }, brand.former[1]] }, /required/);
  bad({ former: [{ ...brand.former[0], cli_name: "" }, brand.former[1]] }, /non-empty string/);
  assert.deepEqual(loadBrand(ok), brand);
});

test("render fails on an unknown variable instead of printing nothing", () => {
  assert.throws(() => render("{{nope}}", variables(brand)), /unknown template variable/);
  assert.equal(render("{{#if has_legacy}}x{{/if}}", { has_legacy: "" }), "");
  assert.equal(render("{{#if has_former}}x{{/if}}", variables({ ...brand, former: undefined })), "");
  assert.equal(render('"{{a}}"', { a: 'say "hi"' }, { json: true }), '"say \\"hi\\""');
});

test("the check rejects a brand name hardcoded in a template or script", () => {
  for (const [file, value] of [
    ["templates/SKILL.md", brand.product_name],
    ["scripts/build.mjs", brand.former?.[0]?.cli_name ?? brand.cli_name],
    ["templates/README.md", brand.company_name],
  ]) {
    const dir = copyRepo();
    try {
      writeFileSync(join(dir, file), readFileSync(join(dir, file), "utf8") + `\n// ${value}\n`);
      const r = run(dir, "check.mjs");
      assert.equal(r.status, 1, `${file} should fail`);
      assert.match(r.stderr, /hardcoded brand string/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
});

test("the check rejects a hand-edited generated file", () => {
  const dir = copyRepo();
  try {
    writeFileSync(join(dir, "README.md"), readFileSync(join(dir, "README.md"), "utf8") + "\nedited by hand\n");
    const r = run(dir, "check.mjs");
    assert.equal(r.status, 1);
    assert.match(r.stderr, /README\.md differs/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("former names render into the README, the skill and the MCP launcher", () => {
  const files = renderAll(brand);
  const mcp = JSON.parse(files.get(`plugins/${brand.plugin_name}/.mcp.json`));
  const launcher = mcp.mcpServers[brand.mcp_server].args.at(-1);
  assert.deepEqual(Object.keys(mcp.mcpServers), [brand.mcp_server]);
  assert.deepEqual(launcher.match(/for c in ([^;]+);/)[1].split(" "), [brand.cli_name, ...brand.former.map((f) => f.cli_name)]);
  assert.ok(launcher.includes(`${brand.display_name} is not installed yet: run the ${brand.plugin_name}-setup skill.`));
  const readme = files.get("README.md");
  for (const f of brand.former) assert.ok(readme.includes(`\`${f.cli_name}\``) && readme.includes(`\`${f.key_prefix}\``));
  assert.ok(readme.includes(`claude plugin uninstall ${brand.former[0].plugin_name}@${brand.former[0].plugin_name}`));
  const skill = files.get(`plugins/${brand.plugin_name}/skills/${brand.plugin_name}-setup/SKILL.md`);
  assert.match(skill, new RegExp(`^name: ${brand.plugin_name}-setup$`, "m"));
  assert.ok(skill.includes(brand.display_name) && skill.includes(`${brand.key_env}='<key>' npx -y ${brand.server_url}/cli.tgz install`));
});

test("a rebrand is one edit to brand.json: build, check, and no old name remains", () => {
  const dir = copyRepo();
  // A random brand, so no file in the repository can already contain it.
  const word = `zq${randomBytes(4).toString("hex")}`;
  const slug = `${word}video`;
  try {
    const next = {
      ...brand,
      company_name: `${word[0].toUpperCase()}${word.slice(1)}`,
      product_name: `${word[0].toUpperCase()}${word.slice(1)} Video`,
      display_name: `${word[0].toUpperCase()}${word.slice(1)} Video`,
      slug,
      cli_name: slug,
      plugin_name: slug,
      mcp_server: slug,
      studio_url: `https://${slug}.example.com`,
      bench_url: `https://bench.${slug}.example.com`,
      server_url: `https://api.${slug}.example.com`,
      repo: `${word}/${slug}`,
      key_env: `${slug.toUpperCase()}_KEY`,
      key_prefix: `${word.slice(0, 4)}_live_`,
      support_email: `help@${slug}.example.com`,
    };
    delete next.former;
    writeFileSync(join(dir, "brand.json"), JSON.stringify(next, null, 2) + "\n");
    assert.equal(run(dir, "build.mjs").status, 0);
    const r = run(dir, "check.mjs");
    assert.equal(r.status, 0, r.stderr);
    const old = brandStrings(brand);
    for (const [path, text] of allText(dir)) {
      const lower = text.toLowerCase();
      for (const s of old) assert.ok(!lower.includes(s), `${path} still contains "${s}"`);
    }
    const skill = readFileSync(join(dir, `plugins/${slug}/skills/${slug}-setup/SKILL.md`), "utf8");
    assert.match(skill, new RegExp(`^name: ${slug}-setup$`, "m"));
    assert.ok(skill.includes(`${next.key_env}='<key>' npx -y ${next.server_url}/cli.tgz install`));
    assert.equal(JSON.parse(readFileSync(join(dir, ".claude-plugin/marketplace.json"), "utf8")).name, slug);
    assert.ok(!readFileSync(join(dir, "README.md"), "utf8").includes("Renamed: former names keep working"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
