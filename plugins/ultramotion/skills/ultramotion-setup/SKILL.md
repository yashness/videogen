---
name: ultramotion-setup
description: Installs, activates, checks, updates or removes Ultra Motion, the kit behind the create-video and scratch-video skills and the ultramotion MCP server. Use when the user wants to set up, buy or upgrade Ultra Motion, has a license key to enter or change, asks for create-video or scratch-video and they are missing, or the `ultramotion` command fails.
license: MIT
compatibility: Needs Node.js 18 or later and internet access to install, on macOS, Linux or WSL. The MCP server also needs Bun and a key.
---

# Ultra Motion setup

Ultra Motion is installed by its own command-line tool, `ultramotion`, not by this plugin. This skill checks the install, runs the installer when the kit is missing, then hands off to the video skills. Run each command with your shell tool.

## 1. Check the install

The installer puts `ultramotion` in `~/.local/bin`, which is not always on `PATH`, so check with:

```sh
PATH="$HOME/.local/bin:$PATH" ultramotion status
```

| Result | Meaning | Next |
|---|---|---|
| Exit 0: prints the version, plan and install directory | Installed | Step 4 |
| Exit 2 "not installed", or `command not found` | Not installed | Step 2 |
| Exit 3 | Key refused: wrong, revoked or not entitled | Step 2, and ask for a valid key |
| Exit 4 | Network error | Say so. An installed kit keeps working offline for 14 days; go to step 4 |

If only `motion-kit` exists, the kit was installed before Motion Kit became Ultra Motion. Run the install command in step 3 to upgrade it; it keeps the license.

## 2. Get a key, or choose the free tier

1. If `ULTRAMOTION_KEY` (or the older `MOTION_KIT_KEY`) is set in the environment, the installer uses it. Don't ask.
2. Otherwise ask the user, with your question tool if you have one: "Do you have a key for Ultra Motion? It starts with `um_live_`. Paste it, or say free to install the free tier."
3. If they have no key and want the premium packs or Pro, send them to https://ultramotion.pages.dev/pricing. The key arrives by email and on the checkout success screen. The free tier needs no key.

Treat the key like a password. Never repeat it in full, and never write it to project files, commits or logs. The installer keeps it in `~/.config/ultramotion/license.json` with mode 0600.

## 3. Install

Pass the key in the environment, not as an argument, so it stays out of shell history. With curl and sh:

```sh
curl -fsSL https://ultramotion.matchbrain.workers.dev/install.sh | ULTRAMOTION_KEY='<key>' sh
```

Or with npx:

```sh
ULTRAMOTION_KEY='<key>' npx -y https://ultramotion.matchbrain.workers.dev/cli.tgz install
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

The installer links both skills into the skills folder of each agent it finds: `~/.claude/skills`, `~/.copilot/skills`, `~/.agents/skills` and `~/.pi/agent/skills`. A running session may not list them yet. Start a new session, or reload: `/reload` in pi, `/skills reload` in Copilot CLI. Until then, read `create-video/SKILL.md` or `scratch-video/SKILL.md` under `current/` in the install directory that `status` prints (by default `~/.ultramotion`), and follow it.

The plugin's `ultramotion` MCP server, in Claude Code and Copilot CLI, starts in the next session once the kit is installed with a key and Bun is on `PATH`. In pi, add it once: `pi mcp add ultramotion -- ~/.local/bin/ultramotion mcp`.

## Update, change key, remove

- Update the kit, or pick up packs the user just bought: `ultramotion update`
- Use a new key: `ULTRAMOTION_KEY='<key>' ultramotion login`, then `ultramotion update`
- Remove the kit: `ultramotion uninstall`. It keeps the license; add `--purge` to delete it too.
- Buy or upgrade: https://ultramotion.pages.dev/pricing
- Help: `ultramotion --help`, or write to support@send.introkeep.com
