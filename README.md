# Ultra Motion for coding agents

Ultra Motion turns your coding agent into a video studio: explainers, tutorials, launch films and short premium films, rendered with Remotion. This repository is the public marketplace and package that adds it to **Claude Code**, **GitHub Copilot CLI** and **pi**.

It holds one plugin, `ultramotion`, with:

- the `ultramotion-setup` skill, which checks your install, runs the installer with your key (or the free tier) and then hands off to the `create-video` and `scratch-video` skills;
- a local `ultramotion` MCP server entry, which starts working once the kit is installed.

This repository holds no kit source and no keys. The kit downloads from the Ultra Motion server, gated by your key. [Studio](https://ultramotion.pages.dev) · [Pricing](https://ultramotion.pages.dev/pricing) · [Benchmarks](https://ultramotion-bench.pages.dev)

Ultra Motion was called Motion Kit. Older `mk_live_` keys, `MOTION_KIT_KEY` and the `motion-kit` command still work during the transition.

## 1. Get a key

The free tier needs no key. For the premium packs or Pro, buy a key on the [pricing page](https://ultramotion.pages.dev/pricing). The key starts with `um_live_` and arrives by email and on the checkout success screen. Keep it private: it works like a password.

## 2. Install the kit

You need Node.js 18 or later on macOS, Linux or WSL. Both commands run the same installer. It verifies your key, downloads the kit, checks its SHA-256, puts the `ultramotion` command in `~/.local/bin` and links the `create-video` and `scratch-video` skills into every agent it finds: `~/.claude/skills`, `~/.copilot/skills`, `~/.agents/skills` and `~/.pi/agent/skills`.

```sh
# Free tier
curl -fsSL https://ultramotion.matchbrain.workers.dev/install.sh | sh

# With your key, passed in the environment so it stays out of shell history
curl -fsSL https://ultramotion.matchbrain.workers.dev/install.sh | ULTRAMOTION_KEY='um_live_…' sh

# The same with npx
ULTRAMOTION_KEY='um_live_…' npx -y https://ultramotion.matchbrain.workers.dev/cli.tgz install
```

Check it with `ultramotion status`. If your shell can't find `ultramotion`, add `~/.local/bin` to your `PATH`. On a new machine or server, export `ULTRAMOTION_KEY` once and run the same command.

## 3. Add the plugin to your agent

The one-liner already links the video skills. The plugin adds the setup skill to every session, so you can just ask your agent to "set up Ultra Motion", and it adds the MCP server.

### Claude Code

```sh
claude plugin marketplace add yashness/ultramotion
claude plugin install ultramotion@ultramotion
```

In a session, use `/plugin marketplace add yashness/ultramotion` and then `/plugin install ultramotion@ultramotion`. Run the skill with `/ultramotion:ultramotion-setup`.

### GitHub Copilot CLI

```sh
copilot plugin marketplace add yashness/ultramotion
copilot plugin install ultramotion@ultramotion
```

You can also install the plugin straight from the repository: `copilot plugin install yashness/ultramotion:plugins/ultramotion`. Check it with `copilot skill list` and `copilot mcp list`.

### pi

```sh
pi install git:github.com/yashness/ultramotion
```

Run the skill with `/skill:ultramotion-setup`. pi doesn't read plugin MCP files, so add the MCP server once, after the kit is installed:

```sh
pi mcp add ultramotion -- ~/.local/bin/ultramotion mcp
```

## The MCP server

The plugin declares a local stdio server, `ultramotion`, which runs `ultramotion mcp` from `~/.local/bin` or your `PATH`. It gives your agent the kit's discovery tools: browse and search components, templates and themes, and validate storyboards. It needs [Bun](https://bun.sh) and a key. It checks your local license, re-verifies it weekly and keeps working offline for 14 days.

Until the kit is installed, your agent reports the server as failed. Install the kit, then start a new session, or run `/reload-plugins` in Claude Code.

## Update

| What | Command |
|---|---|
| The kit, or packs you just bought | `ultramotion update` |
| A new key | `ULTRAMOTION_KEY='um_live_…' ultramotion login`, then `ultramotion update` |
| Claude Code plugin | `claude plugin marketplace update ultramotion`, then `claude plugin update ultramotion@ultramotion` |
| Copilot CLI plugin | `copilot plugin marketplace update ultramotion`, then `copilot plugin update ultramotion` |
| pi package | `pi update git:github.com/yashness/ultramotion` |

## Uninstall

| What | Command |
|---|---|
| The kit, keeping your license | `ultramotion uninstall` |
| The kit and its license | `ultramotion uninstall --purge` |
| Claude Code plugin | `claude plugin uninstall ultramotion@ultramotion`, then `claude plugin marketplace remove ultramotion` |
| Copilot CLI plugin | `copilot plugin uninstall ultramotion`, then `copilot plugin marketplace remove ultramotion` |
| pi package and MCP server | `pi remove git:github.com/yashness/ultramotion`, then `pi mcp remove ultramotion` |

## Troubleshooting

`ultramotion` exits with one of these codes:

| Exit | Meaning | What to do |
|---|---|---|
| 0 | OK | |
| 2 | Bad arguments, or not installed | See `ultramotion --help` |
| 3 | Key refused: wrong, revoked or not entitled. Nothing was installed | Check the key, or buy one on the [pricing page](https://ultramotion.pages.dev/pricing) |
| 4 | Network error | Retry. An installed kit keeps working offline for 14 days |
| 5 | Integrity check failed | Don't work around it. Try again later, and report it if it persists |

Your license is in `~/.config/ultramotion/license.json` (mode 0600), and the kit installs under `~/.ultramotion`. Questions: support@send.introkeep.com.

## For maintainers

Every name, URL, command and path above comes from [`brand.json`](brand.json). Claude Code, Copilot CLI and pi read static files from this repository, so those files are rendered from `templates/`:

| File | Read by |
|---|---|
| `.claude-plugin/marketplace.json` | Claude Code; Copilot CLI also reads it |
| `.github/plugin/marketplace.json` | Copilot CLI (same content) |
| `plugins/ultramotion/.claude-plugin/plugin.json` | Claude Code; Copilot CLI reads it as a legacy-format plugin |
| `plugins/ultramotion/.mcp.json` | Claude Code and Copilot CLI |
| `plugins/ultramotion/skills/ultramotion-setup/SKILL.md` | all three agents |
| `package.json` | pi (`pi.skills`) |
| `README.md`, `DONE.md` | people |

To rebrand or change anything, edit `brand.json` or a template, bump `plugin_version`, then run:

```sh
npm run build    # render the files from brand.json and templates/
npm run check    # files match the templates, no brand string outside brand.json, no secrets
npm test         # the check catches strays and hand edits; a rebrand leaves no old name
npm run verify   # install in Claude Code, Copilot CLI and pi, each in a throwaway config home
```

CI runs `npm run check` and `npm test` on every push.

## License

The files in this repository are MIT licensed. Ultra Motion itself is commercial software, licensed with your key: see the [license terms](https://ultramotion.pages.dev/license).
