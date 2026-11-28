# {{display_name}} for coding agents

{{product_name}} turns your coding agent into a video studio: explainers, tutorials, launch films and short premium films, rendered with Remotion. It is a {{company_name}} product. This repository is the public marketplace and package that adds it to **Claude Code**, **GitHub Copilot CLI** and **pi**.

It holds one plugin, `{{plugin_name}}`, with:

- the `{{setup_skill}}` skill, which checks your install, runs the installer with your key (or the free tier) and then hands off to the `create-video` and `scratch-video` skills;
- a local `{{mcp_server}}` MCP server entry, which starts working once the kit is installed.

This repository holds no kit source and no keys. The kit downloads from the {{company_name}} server, gated by your key. [Studio]({{studio_url}}) · [Pricing]({{pricing_url}}) · [Benchmarks]({{bench_url}})

## 1. Get a key

The free tier needs no key. For the premium packs or Pro, buy a key on the [pricing page]({{pricing_url}}). The key starts with `{{key_prefix}}` and arrives by email and on the checkout success screen. Keep it private: it works like a password.

## 2. Install the kit

You need Node.js 18 or later on macOS, Linux or WSL. Both commands run the same installer. It verifies your key, downloads the kit, checks its SHA-256, puts the `{{cli_name}}` command in `~/.local/bin` and links the `create-video` and `scratch-video` skills into every agent it finds: `~/.claude/skills`, `~/.copilot/skills`, `~/.agents/skills` and `~/.pi/agent/skills`.

```sh
# Free tier
curl -fsSL {{server_url}}/install.sh | sh

# With your key, passed in the environment so it stays out of shell history
curl -fsSL {{server_url}}/install.sh | {{key_env}}='{{key_prefix}}…' sh

# The same with npx
{{key_env}}='{{key_prefix}}…' npx -y {{server_url}}/cli.tgz install
```

Check it with `{{cli_name}} status`. If your shell can't find `{{cli_name}}`, add `~/.local/bin` to your `PATH`. On a new machine or server, export `{{key_env}}` once and run the same command.

## 3. Add the plugin to your agent

The one-liner already links the video skills. The plugin adds the setup skill to every session, so you can just ask your agent to "set up {{product_name}}", and it adds the MCP server.

### Claude Code

```sh
claude plugin marketplace add {{repo}}
claude plugin install {{plugin_id}}
```

In a session, use `/plugin marketplace add {{repo}}` and then `/plugin install {{plugin_id}}`. Run the skill with `/{{plugin_name}}:{{setup_skill}}`.

### GitHub Copilot CLI

```sh
copilot plugin marketplace add {{repo}}
copilot plugin install {{plugin_id}}
```

In a session, use `/plugin marketplace add {{repo}}` and then `/plugin install {{plugin_id}}`. Check it with `copilot skill list` and `copilot mcp list`.

### pi

```sh
pi install {{pi_source}}
```

Run the skill with `/skill:{{setup_skill}}`. pi doesn't read plugin MCP files, so add the MCP server once, after the kit is installed:

```sh
pi mcp add {{mcp_server}} -- {{cli_path}} mcp
```
{{#if has_former}}
## Renamed: former names keep working

{{product_name}} was called {{alias_names}}. The plugin and marketplace are now `{{plugin_name}}`, the command is `{{cli_name}}` and the MCP server `{{mcp_server}}`. Nothing breaks:

- `{{alias_clis}}` run the same command (the installer links an alias for each).
- Keys starting with `{{alias_prefixes}}` verify exactly like `{{key_prefix}}` keys, and `{{alias_key_envs}}` are accepted after `{{key_env}}`.
- The repository's former address, `{{former_repo_url}}`, redirects here, so marketplace adds and installs by the old name keep working.

An install made under the former plugin name keeps its skill and MCP entry until its marketplace is updated; after that the plugin id changes, so install the new one once. The marketplace you already added keeps working under its former label:

```sh
# Claude Code and GitHub Copilot CLI, quickest
<agent> plugin marketplace update {{former_plugin_name}}
<agent> plugin install {{plugin_name}}@{{former_plugin_name}}
# To carry the new marketplace name as well (optional): remove the former one, then use step 3.
#   claude plugin marketplace remove {{former_plugin_name}}      (after claude plugin uninstall {{former_plugin_id}})
#   copilot plugin marketplace remove {{former_plugin_name}} --force
```

| Agent | Remove the former plugin | Add the new one |
|---|---|---|
| Claude Code | `claude plugin uninstall {{former_plugin_id}}`, then `claude plugin marketplace remove {{former_plugin_name}}` | the two commands in step 3 |
| Copilot CLI | `copilot plugin marketplace remove {{former_plugin_name}} --force` | the two commands in step 3 |
| pi | optional: `pi remove {{former_pi_source}}`, then `pi mcp remove {{former_mcp_server}}` | `pi install {{pi_source}}`, then `pi mcp add {{mcp_server}} -- {{cli_path}} mcp` |
{{/if}}
## The MCP server

The plugin declares a local stdio server, `{{mcp_server}}`, which runs `{{cli_name}} mcp` from `~/.local/bin` or your `PATH`{{#if has_former}} (falling back to `{{alias_clis}}`, which start the same server){{/if}}. It gives your agent the kit's discovery tools: browse and search components, templates and themes, and validate storyboards. It needs [Bun](https://bun.sh) and a key. It checks your local license, re-verifies it weekly and keeps working offline for 14 days.

Until the kit is installed, your agent reports the server as failed. Install the kit, then start a new session, or run `/reload-plugins` in Claude Code.

## Update

| What | Command |
|---|---|
| The kit, or packs you just bought | `{{cli_name}} update` |
| A new key | `{{key_env}}='{{key_prefix}}…' {{cli_name}} login`, then `{{cli_name}} update` |
| Claude Code plugin | `claude plugin marketplace update {{marketplace_name}}`, then `claude plugin update {{plugin_id}}` |
| Copilot CLI plugin | `copilot plugin marketplace update {{marketplace_name}}`, then `copilot plugin update {{plugin_name}}` |
| pi package | `pi update {{pi_source}}` |

## Uninstall

| What | Command |
|---|---|
| The kit, keeping your license | `{{cli_name}} uninstall` |
| The kit and its license | `{{cli_name}} uninstall --purge` |
| Claude Code plugin | `claude plugin uninstall {{plugin_id}}`, then `claude plugin marketplace remove {{marketplace_name}}` |
| Copilot CLI plugin | `copilot plugin uninstall {{plugin_name}}`, then `copilot plugin marketplace remove {{marketplace_name}}` |
| pi package and MCP server | `pi remove {{pi_source}}`, then `pi mcp remove {{mcp_server}}` |

## Troubleshooting

`{{cli_name}}` exits with one of these codes:

| Exit | Meaning | What to do |
|---|---|---|
| 0 | OK | |
| 2 | Bad arguments, or not installed | See `{{cli_name}} --help` |
| 3 | Key refused: wrong, revoked or not entitled. Nothing was installed | Check the key, or buy one on the [pricing page]({{pricing_url}}) |
| 4 | Network error | Retry. An installed kit keeps working offline for 14 days |
| 5 | Integrity check failed | Don't work around it. Try again later, and report it if it persists |

Your license is in `{{license_path}}` (mode 0600), and the kit installs under `{{install_dir}}`. Questions: {{support_email}}.

## For maintainers

Every name, URL, command and path above comes from [`brand.json`](brand.json): the company, product and display names; the slug and command; the plugin and marketplace name; the MCP server name; the sites and repository; the key variable and prefix; and `former`, the earlier identities that keep working as aliases. Claude Code, Copilot CLI and pi read static files from this repository, so those files are rendered from `templates/`:

| File | Read by |
|---|---|
| `.claude-plugin/marketplace.json` | Claude Code; Copilot CLI also reads it |
| `.github/plugin/marketplace.json` | Copilot CLI (same content) |
| `plugins/{{plugin_name}}/.claude-plugin/plugin.json` | Claude Code; Copilot CLI reads it as a legacy-format plugin |
| `plugins/{{plugin_name}}/.mcp.json` | Claude Code and Copilot CLI |
| `plugins/{{plugin_name}}/skills/{{setup_skill}}/SKILL.md` | all three agents |
| `package.json` | pi (`pi.skills`) |
| `README.md`, `DONE.md` | people |

To rebrand or change anything, edit `brand.json` (append the outgoing identity to `former`; never drop one) or a template, bump `plugin_version`, then run:

```sh
npm run build    # render the files from brand.json and templates/
npm run check    # files match the templates, no brand string outside brand.json, no secrets
npm test         # the check catches strays and hand edits; a rebrand leaves no old name
npm run verify   # install in Claude Code, Copilot CLI and pi from GitHub, each in a throwaway config home,
                 # by the current repository name and by a former one (GitHub redirects it)
```

CI runs `npm run check` and `npm test` on every push.

## License

The files in this repository are MIT licensed. {{product_name}} itself is commercial software, licensed with your key: see the [license terms]({{license_url}}).
