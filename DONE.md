# Done: Ultra Motion marketplace

Public repository: https://github.com/yashness/ultramotion. It holds no kit source, keys or private paths; `npm run check` enforces that on every push.

## What it ships

| Agent | Install | What loads |
|---|---|---|
| Claude Code | `claude plugin marketplace add yashness/ultramotion`, then `claude plugin install ultramotion@ultramotion` | skill `ultramotion-setup`, MCP server `ultramotion` |
| Copilot CLI | `copilot plugin marketplace add yashness/ultramotion`, then `copilot plugin install ultramotion@ultramotion` | skill `ultramotion-setup`, MCP server `ultramotion` |
| pi | `pi install git:github.com/yashness/ultramotion` | skill `ultramotion-setup`; MCP via `pi mcp add ultramotion -- ~/.local/bin/ultramotion mcp` |

The setup skill runs `ultramotion status`. If the kit is missing, it asks for the key (or uses `ULTRAMOTION_KEY`), runs the installer one-liner from https://ultramotion.matchbrain.workers.dev, explains each exit code, links to https://ultramotion.pages.dev/pricing to buy, then hands off to `create-video` and `scratch-video`.

## Brand in one place

`brand.json` holds the product name, slug, CLI name, Studio, bench and server URLs, repository, key variable, key prefix, support email and the old names that still work. Every file the agents read is rendered from `templates/` by `npm run build`. `npm run check` fails if a generated file drifts from its template or if any brand string appears outside `brand.json` and the generated files. `npm test` proves the check catches both, and that a random rebrand builds, passes and leaves no old name anywhere.

## Verified (27 Nov 2026)

| Check | Result |
|---|---|
| Install from GitHub in throwaway homes (`npm run verify`: temp `HOME`, `CLAUDE_CONFIG_DIR`, `COPILOT_HOME`, `PI_CODING_AGENT_DIR`) | Claude Code 2.1.332 in a clean `node:22` container: marketplace add, install, skill and MCP server load. Copilot CLI 1.0.116 and pi 1.6 on the Mac and in the container: marketplace add or package install, skill and MCP server load. |
| Claude Code on the Mac | `claude plugin validate --strict` passes for the marketplace and the plugin. Adding the marketplace is refused by this machine's managed marketplace allowlist, which is why the container run is the evidence. |
| Installer one-liner, free tier, temp `HOME` | Installed in 23 s; `ultramotion status` exit 0; skills linked. |
| Plugin MCP entry, launched as a harness would, with `~/.local/bin` off `PATH` | With a Pro key in a temp `HOME`: initialize plus 12 tools. Free tier: exit 3, license required. Not installed: a one-line hint to run the setup skill, exit 127. |
| CI | `npm run check` and `npm test` on Node 22. |

No real agent config was changed; every temp home and the key it held were deleted.

## Decisions

- One plugin manifest for Claude Code and Copilot CLI: `.claude-plugin/plugin.json` with `skills/` and `.mcp.json`, which Copilot CLI reads as a legacy-format plugin. Agent Plugins 1.0 would need a second manifest and MCP file that Claude Code doesn't read.
- The marketplace file is in `.claude-plugin/` for Claude Code and copied to `.github/plugin/`, where Copilot CLI looks first.
- The MCP entry runs `sh -c`, which puts `~/.local/bin` on `PATH` and falls back to the old CLI name. That makes it independent of the user's shell profile, but it doesn't work on Windows without WSL.
- `plugin_version` is pinned, so Claude Code users update only when it is bumped.
- The README documents only marketplace installs, because Copilot CLI warns that direct repository installs are deprecated.

## Not done

- No plugin icon. Only Anthropic's directory submission asks for one.
- Kabu status pushes timed out, so none were delivered.
