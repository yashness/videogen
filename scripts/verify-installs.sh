#!/usr/bin/env bash
# Install this repository's plugin in Claude Code, GitHub Copilot CLI and pi, each in a throwaway
# config home, and check that the setup skill (and the MCP server, where the agent reads plugin MCP
# files) loads. Your real ~/.claude, ~/.copilot and ~/.pi are never touched: HOME and every agent's
# config directory point into a temp folder that is deleted at the end. Names come from brand.json.
#
#   scripts/verify-installs.sh            # install from GitHub (brand.json "repo")
#   scripts/verify-installs.sh --local    # install from this checkout
#
# Agents that are not installed are skipped. If your Claude Code has a managed marketplace
# allowlist, the Claude path is skipped; run the script in a container instead:
#   docker run --rm -v "$PWD":/src:ro node:22 bash -c 'npm i -g @anthropic-ai/claude-code \
#     @github/copilot @earendil-works/pi-coding-agent >/dev/null && cp -R /src /tmp/r && /tmp/r/scripts/verify-installs.sh --local'
set -uo pipefail

repo_dir=$(cd "$(dirname "$0")/.." && pwd)
brand() { node -e 'import(process.argv[1]).then(m => console.log(m.variables(m.loadBrand())[process.argv[2]]))' "$repo_dir/scripts/brand.mjs" "$1"; }
repo=$(brand repo); plugin=$(brand plugin_name); plugin_id=$(brand plugin_id); skill=$(brand setup_skill); mcp=$(brand mcp_server)
if [ "${1:-}" = "--local" ]; then
  market_src=$repo_dir; pi_src=$repo_dir; label="this checkout"
else
  market_src=$repo; pi_src=$(brand pi_source); label="GitHub ($repo)"
fi

tmp=$(mktemp -d "${TMPDIR:-/tmp}/plugin-verify.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
mkdir -p "$tmp/home" "$tmp/work"
export HOME=$tmp/home XDG_CONFIG_HOME=$tmp/home/.config XDG_CACHE_HOME=$tmp/home/.cache XDG_DATA_HOME=$tmp/home/.local/share
export CLAUDE_CONFIG_DIR=$tmp/claude COPILOT_HOME=$tmp/copilot COPILOT_CACHE_HOME=$tmp/copilot-cache PI_CODING_AGENT_DIR=$tmp/pi
export GIT_TERMINAL_PROMPT=0 COPILOT_AUTO_UPDATE=false DISABLE_AUTOUPDATER=1
cd "$tmp/work" || exit 1

failed=0
pass() { printf '  ok    %s\n' "$1"; }
fail() { printf '  FAIL  %s\n' "$1"; failed=1; }
skip() { printf '  skip  %s\n' "$1"; }
expect() { # expect <description> <fixed string> <output>
  if printf '%s' "$3" | grep -q -F -- "$2"; then pass "$1"; else fail "$1"; printf '%s\n' "$3" | tail -5 | sed 's/^/        /'; fi
}

echo "Installing $plugin_id from $label in a throwaway home"

echo "Claude Code"
if command -v claude >/dev/null; then
  out=$(claude plugin marketplace add "$market_src" 2>&1)
  if printf '%s' "$out" | grep -q 'blocked by enterprise policy'; then
    skip "marketplace add is blocked by this machine's managed policy (run in a container)"
  else
    expect "marketplace add" "Successfully added marketplace: $plugin" "$out"
    expect "plugin install" "Successfully installed plugin: $plugin_id" "$(claude plugin install "$plugin_id" 2>&1)"
    details=$(claude plugin details "$plugin" 2>&1)
    expect "skill $skill loads" "Skills (1)  $skill" "$details"
    expect "MCP server $mcp loads" "MCP servers (1)  $mcp" "$details"
  fi
else
  skip "claude is not installed"
fi

echo "GitHub Copilot CLI"
if command -v copilot >/dev/null; then
  expect "marketplace add" "added successfully" "$(copilot plugin marketplace add "$market_src" 2>&1)"
  expect "plugin install" "installed successfully" "$(copilot plugin install "$plugin_id" 2>&1)"
  expect "plugin listed" "$plugin_id" "$(copilot plugin list 2>&1)"
  expect "skill $skill loads" "$skill" "$(copilot skill list 2>&1)"
  expect "MCP server $mcp loads" "$mcp (local" "$(copilot mcp list 2>&1)"
else
  skip "copilot is not installed"
fi

echo "pi"
if command -v pi >/dev/null; then
  expect "pi install" "Installed" "$(pi install "$pi_src" 2>&1)"
  # Ask a headless pi for its commands; skills are listed as skill:<name>. No model or login needed.
  commands=$(node -e '
    const { spawn } = require("node:child_process");
    const p = spawn("pi", ["--mode", "rpc", "--no-session"], { stdio: ["pipe", "pipe", "ignore"] });
    let buf = "";
    const done = (s) => { process.stdout.write(s); p.kill(); process.exit(0); };
    p.stdout.on("data", (d) => { buf += d; for (const line of buf.split("\n")) if (line.includes("\"get_commands\"")) done(line); });
    p.stdin.write(JSON.stringify({ type: "get_commands", id: "1" }) + "\n");
    setTimeout(() => done(buf), 60000);
  ' 2>&1)
  expect "skill $skill loads" "\"name\":\"skill:$skill\"" "$commands"
else
  skip "pi is not installed"
fi

if [ $failed -eq 0 ]; then echo "All checks passed."; else echo "Some checks failed."; fi
exit $failed
