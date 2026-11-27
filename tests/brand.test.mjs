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
import { root, loadBrand, variables, render, brandStrings } from "../scripts/brand.mjs";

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

test("brand strings cover the name, slug, CLI, env var, key prefix, hosts and old names", () => {
  const s = brandStrings(brand);
  for (const value of [brand.product_name, brand.slug, brand.cli_name, brand.key_env, brand.key_prefix, new URL(brand.server_url).host])
    assert.ok(s.includes(value.toLowerCase()), value);
  assert.ok(s.includes(brand.product_name.replace(/\s+/g, "").toLowerCase()));
  for (const value of Object.values(brand.legacy ?? {})) assert.ok(s.includes(value.toLowerCase()), value);
});

test("render fails on an unknown variable instead of printing nothing", () => {
  assert.throws(() => render("{{nope}}", variables(brand)), /unknown template variable/);
  assert.equal(render("{{#if has_legacy}}x{{/if}}", { has_legacy: "" }), "");
  assert.equal(render('"{{a}}"', { a: 'say "hi"' }, { json: true }), '"say \\"hi\\""');
});

test("the check rejects a brand name hardcoded in a template or script", () => {
  for (const [file, value] of [["templates/SKILL.md", brand.product_name], ["scripts/build.mjs", brand.legacy?.cli_name ?? brand.cli_name]]) {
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

test("a rebrand is one edit to brand.json: build, check, and no old name remains", () => {
  const dir = copyRepo();
  // A random brand, so no file in the repository can already contain it.
  const word = `zq${randomBytes(4).toString("hex")}`;
  const slug = `${word}video`;
  try {
    const next = {
      ...brand,
      product_name: `${word[0].toUpperCase()}${word.slice(1)} Video`,
      slug,
      cli_name: slug,
      studio_url: `https://${slug}.example.com`,
      bench_url: `https://bench.${slug}.example.com`,
      server_url: `https://api.${slug}.example.com`,
      repo: `${word}/${slug}`,
      key_env: `${slug.toUpperCase()}_KEY`,
      key_prefix: `${word.slice(0, 4)}_live_`,
      support_email: `help@${slug}.example.com`,
    };
    delete next.legacy;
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
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
