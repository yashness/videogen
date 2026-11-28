# Videogen Motion Kit for coding agents

Motion Kit turns your coding agent into a video studio: explainers, tutorials, launch films and short premium films, rendered with Remotion. It is a Videogen product. This repository is the public marketplace and package that adds it to **Claude Code**, **GitHub Copilot CLI** and **pi**.

It holds one plugin, `videogen-motion-kit`, with:

- the `videogen-motion-kit-setup` skill, which checks your install, runs the installer with your key (or the free tier) and then hands off to the `create-video` and `scratch-video` skills;
- a local `videogen` MCP server entry, which starts working once the kit is installed.

This repository holds no kit source and no keys. The kit downloads from the Videogen server, gated by your key. [Studio](https://videogen.in) · [Pricing](https://videogen.in/pricing) · [Benchmarks](https://bench.videogen.in)

## 1. Get a key

The free tier needs no key. For the premium packs or Pro, buy a key on the [pricing page](https://videogen.in/pricing). The key starts with `vg_live_` and arrives by email and on the checkout success screen. Keep it private: it works like a password.

## 2. Install the kit

You need Node.js 18 or later on macOS, Linux or WSL. Both commands run the same installer. It verifies your key, downloads the kit, checks its SHA-256, puts the `videogen` command in `~/.local/bin` and links the `create-video` and `scratch-video` skills into every agent it finds: `~/.claude/skills`, `~/.copilot/skills`, `~/.agents/skills` and `~/.pi/agent/skills`.

```sh
# Free tier
curl -fsSL https://api.videogen.in/install.sh | sh

# With your key, passed in the environment so it stays out of shell history
curl -fsSL https://api.videogen.in/install.sh | VIDEOGEN_KEY='vg_live_…' sh

# The same with npx
VIDEOGEN_KEY='vg_live_…' npx -y https://api.videogen.in/cli.tgz install
```

Check it with `videogen status`. If your shell can't find `videogen`, add `~/.local/bin` to your `PATH`. On a new machine or server, export `VIDEOGEN_KEY` once and run the same command.

## 3. Add the plugin to your agent

The one-liner already links the video skills. The plugin adds the setup skill to every session, so you can just ask your agent to "set up Motion Kit", and it adds the MCP server.

### Claude Code

```sh
claude plugin marketplace add yashness/videogen
claude plugin install videogen-motion-kit@videogen-motion-kit
```

In a session, use `/plugin marketplace add yashness/videogen` and then `/plugin install videogen-motion-kit@videogen-motion-kit`. Run the skill with `/videogen-motion-kit:videogen-motion-kit-setup`.

### GitHub Copilot CLI

```sh
copilot plugin marketplace add yashness/videogen
copilot plugin install videogen-motion-kit@videogen-motion-kit
```

In a session, use `/plugin marketplace add yashness/videogen` and then `/plugin install videogen-motion-kit@videogen-motion-kit`. Check it with `copilot skill list` and `copilot mcp list`.

### pi

```sh
pi install git:github.com/yashness/videogen
```

Run the skill with `/skill:videogen-motion-kit-setup`. pi doesn't read plugin MCP files, so add the MCP server once, after the kit is installed:

```sh
pi mcp add videogen -- ~/.local/bin/videogen mcp
```

## Renamed: former names keep working

Motion Kit was called Motion Kit, then Ultra Motion. The plugin and marketplace are now `videogen-motion-kit`, the command is `videogen` and the MCP server `videogen`. Nothing breaks:

- ``ultramotion` and `motion-kit`` run the same command (the installer links an alias for each).
- Keys starting with ``um_live_` and `mk_live_`` verify exactly like `vg_live_` keys, and ``ULTRAMOTION_KEY` and `MOTION_KIT_KEY`` are accepted after `VIDEOGEN_KEY`.
- The repository's former address, `https://github.com/yashness/ultramotion`, redirects here, so marketplace adds and installs by the old name keep working.

An install made under the former plugin name keeps its skill and MCP entry until its marketplace is updated; after that the plugin id changes, so install the new one once. The marketplace you already added keeps working under its former label:

```sh
# Claude Code and GitHub Copilot CLI, quickest
<agent> plugin marketplace update ultramotion
<agent> plugin install videogen-motion-kit@ultramotion
# To carry the new marketplace name as well (optional): remove the former one, then use step 3.
#   claude plugin marketplace remove ultramotion      (after claude plugin uninstall ultramotion@ultramotion)
#   copilot plugin marketplace remove ultramotion --force
```

| Agent | Remove the former plugin | Add the new one |
|---|---|---|
| Claude Code | `claude plugin uninstall ultramotion@ultramotion`, then `claude plugin marketplace remove ultramotion` | the two commands in step 3 |
| Copilot CLI | `copilot plugin marketplace remove ultramotion --force` | the two commands in step 3 |
| pi | optional: `pi remove git:github.com/yashness/ultramotion`, then `pi mcp remove ultramotion` | `pi install git:github.com/yashness/videogen`, then `pi mcp add videogen -- ~/.local/bin/videogen mcp` |

## The MCP server

The plugin declares a local stdio server, `videogen`, which runs `videogen mcp` from `~/.local/bin` or your `PATH` (falling back to ``ultramotion` and `motion-kit``, which start the same server). It gives your agent the kit's discovery tools: browse and search components, templates and themes, and validate storyboards. It needs [Bun](https://bun.sh) and a key. It checks your local license, re-verifies it weekly and keeps working offline for 14 days.

Until the kit is installed, your agent reports the server as failed. Install the kit, then start a new session, or run `/reload-plugins` in Claude Code.

## Update

| What | Command |
|---|---|
| The kit, or packs you just bought | `videogen update` |
| A new key | `VIDEOGEN_KEY='vg_live_…' videogen login`, then `videogen update` |
| Claude Code plugin | `claude plugin marketplace update videogen-motion-kit`, then `claude plugin update videogen-motion-kit@videogen-motion-kit` |
| Copilot CLI plugin | `copilot plugin marketplace update videogen-motion-kit`, then `copilot plugin update videogen-motion-kit` |
| pi package | `pi update git:github.com/yashness/videogen` |

## Uninstall

| What | Command |
|---|---|
| The kit, keeping your license | `videogen uninstall` |
| The kit and its license | `videogen uninstall --purge` |
| Claude Code plugin | `claude plugin uninstall videogen-motion-kit@videogen-motion-kit`, then `claude plugin marketplace remove videogen-motion-kit` |
| Copilot CLI plugin | `copilot plugin uninstall videogen-motion-kit`, then `copilot plugin marketplace remove videogen-motion-kit` |
| pi package and MCP server | `pi remove git:github.com/yashness/videogen`, then `pi mcp remove videogen` |

## Troubleshooting

`videogen` exits with one of these codes:

| Exit | Meaning | What to do |
|---|---|---|
| 0 | OK | |
| 2 | Bad arguments, or not installed | See `videogen --help` |
| 3 | Key refused: wrong, revoked or not entitled. Nothing was installed | Check the key, or buy one on the [pricing page](https://videogen.in/pricing) |
| 4 | Network error | Retry. An installed kit keeps working offline for 14 days |
| 5 | Integrity check failed | Don't work around it. Try again later, and report it if it persists |

Your license is in `~/.config/videogen/license.json` (mode 0600), and the kit installs under `~/.videogen`. Questions: support@videogen.in.

## For maintainers

Every name, URL, command and path above comes from [`brand.json`](brand.json): the company, product and display names; the slug and command; the plugin and marketplace name; the MCP server name; the sites and repository; the key variable and prefix; and `former`, the earlier identities that keep working as aliases. Claude Code, Copilot CLI and pi read static files from this repository, so those files are rendered from `templates/`:

| File | Read by |
|---|---|
| `.claude-plugin/marketplace.json` | Claude Code; Copilot CLI also reads it |
| `.github/plugin/marketplace.json` | Copilot CLI (same content) |
| `plugins/videogen-motion-kit/.claude-plugin/plugin.json` | Claude Code; Copilot CLI reads it as a legacy-format plugin |
| `plugins/videogen-motion-kit/.mcp.json` | Claude Code and Copilot CLI |
| `plugins/videogen-motion-kit/skills/videogen-motion-kit-setup/SKILL.md` | all three agents |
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

The files in this repository are MIT licensed. Motion Kit itself is commercial software, licensed with your key: see the [license terms](https://videogen.in/license).
