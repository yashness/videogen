# Agent index

Public marketplace repository (bootstrap only, no kit source, no keys) that adds the product's setup
skill and local MCP server entry to Claude Code, GitHub Copilot CLI and pi. Every name, URL, command
and path comes from `brand.json`; the files the agents read are rendered from `templates/`.

Read [README.md](README.md) (maintainers section) for the layout and [DONE.md](DONE.md) for what was
verified. Never put a key, a private path or an internal repository name in this repository:
`npm run check` fails on any of them.

## Commands

| Need | Command |
|---|---|
| Re-render every generated file after editing `brand.json` or `templates/` | `npm run build` (wipes `plugins/`) |
| Generated files match the templates; no brand string outside `brand.json`; manifests agree; no secrets | `npm run check` |
| The check catches strays and hand edits; a random rebrand builds clean and leaves no old name | `npm test` |
| Install the plugin in Claude Code, Copilot CLI and pi in throwaway config homes | `npm run verify` (from GitHub, also by the former repository name) · `npm run verify -- --local` (this checkout) |
| Claude Code when the host has a managed marketplace allowlist | run the container command in `scripts/verify-installs.sh`'s header |

## Rules

- To rebrand, edit `brand.json` only: append the outgoing identity to `former` (newest first; never
  drop one, every former command, key prefix, environment variable and repository name must keep
  working), bump `plugin_version`, then build, check, test.
- `plugin_name` (also the marketplace name), `mcp_server`, `setup_skill` (derived) and `slug`/`cli_name`
  are separate on purpose: the plugin carries the full product name, the command and MCP server the
  short one.
- The `.mcp.json` launcher tries the current command, then every former one; the setup skill tells an
  agent the same. Keep both lists derived from `former`.
- Renaming the GitHub repository is safe only because GitHub redirects the old name: run
  `npm run verify` from GitHub afterwards (it checks the redirect and installs by both names), then
  update `repo` in `brand.json` and keep the old one in `former[].repo`.
- Commit with the author and trailer the owner requires; CI runs `check` and `test` on Node 22.
