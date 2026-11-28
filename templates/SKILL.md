---
name: {{setup_skill}}
description: Installs, activates, checks, updates or removes {{display_name}}, the kit behind the create-video and scratch-video skills and the {{mcp_server}} MCP server. Use when the user wants to set up, buy or upgrade {{product_name}}{{#if has_former}} or {{alias_names}}, its former names{{/if}}, has a license key to enter or change, asks for create-video or scratch-video and they are missing, or the `{{cli_name}}` command fails.
license: MIT
compatibility: Needs Node.js 18 or later and internet access to install, on macOS, Linux or WSL. The MCP server also needs Bun and a key.
---

# {{product_name}} setup

{{display_name}} is installed by its own command-line tool, `{{cli_name}}`, not by this plugin. This skill checks the install, runs the installer when the kit is missing, then hands off to the video skills. Run each command with your shell tool.

## 1. Check the install

The installer puts `{{cli_name}}` in `~/.local/bin`, which is not always on `PATH`, so check with:

```sh
PATH="$HOME/.local/bin:$PATH" {{cli_name}} status
```

| Result | Meaning | Next |
|---|---|---|
| Exit 0: prints the version, plan and install directory | Installed | Step 4 |
| Exit 2 "not installed", or `command not found` | Not installed | Step 2 |
| Exit 3 | Key refused: wrong, revoked or not entitled | Step 2, and ask for a valid key |
| Exit 4 | Network error | Say so. An installed kit keeps working offline for 14 days; go to step 4 |
{{#if has_former}}
`{{alias_clis}}` are aliases of `{{cli_name}}`: the same command under its former names. If only one of them exists, the kit was installed by an earlier release. Run the install command in step 3 once to upgrade it in place; it keeps the license and links the `{{cli_name}}` command. When the user asks for {{alias_names}}, they mean this product.
{{/if}}
## 2. Get a key, or choose the free tier

1. If `{{key_env}}`{{#if has_former}} (or a former `{{alias_key_envs}}`){{/if}} is set in the environment, the installer uses it. Don't ask.
2. Otherwise ask the user, with your question tool if you have one: "Do you have a key for {{product_name}}? It starts with `{{key_prefix}}`{{#if has_former}} (an older key starting with `{{alias_prefixes}}` works too){{/if}}. Paste it, or say free to install the free tier."
3. If they have no key and want the premium packs or Pro, send them to {{pricing_url}}. The key arrives by email and on the checkout success screen. The free tier needs no key.

Treat the key like a password. Never repeat it in full, and never write it to project files, commits or logs. The installer keeps it in `{{license_path}}` with mode 0600.

## 3. Install

Pass the key in the environment, not as an argument, so it stays out of shell history. With curl and sh:

```sh
curl -fsSL {{server_url}}/install.sh | {{key_env}}='<key>' sh
```

Or with npx:

```sh
{{key_env}}='<key>' npx -y {{server_url}}/cli.tgz install
```

For the free tier, run either command without the key.

| Exit | Meaning | Next |
|---|---|---|
| 0 | Installed | Run the check in step 1, then go to step 4 |
| 2 | Bad arguments, or Node.js older than 18 | Fix the command, or ask the user to install Node.js 18 or later |
| 3 | Key refused, nothing installed | Ask for the key again, or point to the pricing page |
| 4 | Network error | Retry once, then report the error |
| 5 | Integrity check failed | Stop and report it. Don't retry or work around it |

If `~/.local/bin` is not on the user's `PATH`, tell them to add it to their shell profile: `export PATH="$HOME/.local/bin:$PATH"`.

## 4. Hand off

- **create-video** plans, scripts, reviews and renders a video of one type: explainers, tutorials, launch films, teasers, demos and more.
- **scratch-video** makes a short premium film built from scratch in Remotion.

The installer links both skills into the skills folder of each agent it finds: `~/.claude/skills`, `~/.copilot/skills`, `~/.agents/skills` and `~/.pi/agent/skills`. A running session may not list them yet. Start a new session, or reload: `/reload` in pi, `/skills reload` in Copilot CLI. Until then, read `create-video/SKILL.md` or `scratch-video/SKILL.md` under `current/` in the install directory that `status` prints (by default `{{install_dir}}`), and follow it.

The plugin's `{{mcp_server}}` MCP server, in Claude Code and Copilot CLI, starts in the next session once the kit is installed with a key and Bun is on `PATH`. In pi, add it once: `pi mcp add {{mcp_server}} -- {{cli_path}} mcp`.

## Update, change key, remove

- Update the kit, or pick up packs the user just bought: `{{cli_name}} update`
- Use a new key: `{{key_env}}='<key>' {{cli_name}} login`, then `{{cli_name}} update`
- Remove the kit: `{{cli_name}} uninstall`. It keeps the license; add `--purge` to delete it too.
- Buy or upgrade: {{pricing_url}}
- Help: `{{cli_name}} --help`, or write to {{support_email}}
