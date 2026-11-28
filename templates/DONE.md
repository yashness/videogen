# Done: {{display_name}} marketplace

Public repository: {{repo_url}} (former address {{former_repo_url}} redirects here). It holds no kit source, keys or private paths; `npm run check` enforces that on every push.

## What it ships

| Agent | Install | What loads |
|---|---|---|
| Claude Code | `claude plugin marketplace add {{repo}}`, then `claude plugin install {{plugin_id}}` | skill `{{setup_skill}}`, MCP server `{{mcp_server}}` |
| Copilot CLI | `copilot plugin marketplace add {{repo}}`, then `copilot plugin install {{plugin_id}}` | skill `{{setup_skill}}`, MCP server `{{mcp_server}}` |
| pi | `pi install {{pi_source}}` | skill `{{setup_skill}}`; MCP via `pi mcp add {{mcp_server}} -- {{cli_path}} mcp` |

The same commands work with the former repository address `{{former_repo}}`: GitHub redirects it, and both agents register the marketplace under its current name.

The setup skill runs `{{cli_name}} status`. If the kit is missing, it asks for the key (or uses `{{key_env}}`), runs the installer one-liner from {{server_url}}, explains each exit code, links to {{pricing_url}} to buy, then hands off to `create-video` and `scratch-video`. It also recognises the former names ({{alias_names}}), the former commands ({{alias_clis}}), key prefixes and environment variables.

## Brand in one place

`brand.json` holds the company, product and display names; the slug and command; the plugin/marketplace name; the MCP server name; Studio, bench and server URLs; repository; key variable; key prefix; support email; and `former`: every earlier identity, newest first, with the names it published here. Every file the agents read is rendered from `templates/` by `npm run build`. `npm run check` fails if a generated file drifts from its template or if any brand string (current or former) appears outside `brand.json` and the generated files. `npm test` proves the check catches both, that a random rebrand builds and passes with no old name anywhere, and that the former names reach the README, the skill and the MCP launcher.

## Verified (28 Nov 2026, rename to {{display_name}})

| Check | Result |
|---|---|
| Plugin `{{plugin_id}}` {{plugin_version}}, from this checkout in throwaway homes (`npm run verify -- --local`) | Claude Code in a clean `node:22` container: marketplace add, install, skill and MCP server load. Copilot CLI and pi on the Mac and in the container: marketplace add or package install, skill and MCP server load. |
| Same, from GitHub by the current and the former repository name (`npm run verify`) | Copilot CLI and pi on the Mac, Claude Code (2.1.x), Copilot CLI and pi in a clean `node:22` container: marketplace add by `{{repo}}` and, in a fresh configuration, by `{{former_repo}}`; plugin install; skill and MCP server load. `git ls-remote` through both names returns one commit; the former web address answers 301 to the current one. |
| An existing install under the former plugin id, then the marketplace content changes | Claude Code and Copilot CLI: `plugin marketplace update {{former_plugin_name}}` succeeds; the former plugin id is no longer found; `plugin install {{plugin_name}}@{{former_plugin_name}}` installs the new plugin from the already-registered marketplace, with skill and MCP server. Removing the former marketplace and using the documented commands also works. The README documents both. |
| MCP launcher, launched the way a harness does, with `{{cli_name}}` not yet installed and only the former command present | Falls back to `{{alias_clis}}`; initialize plus 12 tools from the owner's installed kit. After the owner's upgrade the launcher picks `{{cli_name}}` first: same 12 tools. The MCP server's own `serverInfo.name` comes from the kit release and still reads `<former slug>-discover`; it follows the kit's brand file at the next kit release. |
| CI | `npm run check` and `npm test` on Node 22. |

No real agent config was changed; every temp home was deleted.

## Decisions

- One plugin manifest for Claude Code and Copilot CLI: `.claude-plugin/plugin.json` with `skills/` and `.mcp.json`, which Copilot CLI reads as a legacy-format plugin. Agent Plugins 1.0 would need a second manifest and MCP file that Claude Code doesn't read.
- The marketplace file is in `.claude-plugin/` for Claude Code and copied to `.github/plugin/`, where Copilot CLI looks first.
- The plugin and marketplace carry the full product name (`{{plugin_name}}`); the command and the MCP server carry the short one (`{{cli_name}}`, `{{mcp_server}}`), so a future product can sit beside this one under the same command.
- The MCP entry runs `sh -c`, which puts `~/.local/bin` on `PATH` and tries the current command, then every former one. That makes it independent of the user's shell profile, but it doesn't work on Windows without WSL.
- One MCP server entry, not one per former name: two entries would duplicate every tool in a session. Former pi users keep their `{{former_mcp_server}}` entry working through the command fallback.
- `plugin_version` is pinned, so Claude Code users update only when it is bumped.
- The README documents only marketplace installs, because Copilot CLI warns that direct repository installs are deprecated.
- The GitHub repository was renamed; GitHub redirects the old address for web and git access. The former address stays in `brand.json` under `former` so the verification script keeps proving it.

## Not done

- No plugin icon. Only Anthropic's directory submission asks for one.
- Kabu status pushes timed out, so none were confirmed delivered.
