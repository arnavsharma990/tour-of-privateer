---
id: install-cli
title: Install pvtr and look around
summary: Get the CLI on your PATH, then ask it where everything lives.
minutes: 5
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
---

Pick one install path:

```bash
# Homebrew (macOS and Linux)
brew install privateerproj/tap/pvtr

# or the install script (verifies the release checksum)
curl -sSL https://raw.githubusercontent.com/privateerproj/pvtr/main/install.sh | bash
```

Then confirm which binary you are actually running:

:::terminal{title="First contact"}
$ pvtr version
v0.25.0
$ pvtr env
Binary:      /opt/homebrew/bin/pvtr
Config:      none
Plugins Dir: /Users/you/.privateer/bin
Plugins:     none
Version:     v0.25.0
Go Version:  go1.27.4
OS/Arch:     darwin/arm64
:::

`pvtr env` answers the questions that matter when something goes wrong: which
binary, which config, which plugin directory. Add `--json` when a script needs
the same answer.

:::callout{type="tip" title="When the CLI cannot find something"}
`pvtr env` is the first stop: it prints the binary, config, plugin directory,
installed plugins, and build details. `pvtr env --json` is the same information
for a script. Compare `Plugins Dir` with where you actually installed a plugin.
:::

:::checkpoint
- `pvtr version` prints the version you expected
- `pvtr env` shows a plugins directory you can write to
- You can explain the difference between the binary, the config, and the plugins directory
:::
