---
id: install-plugin
title: Install a signed plugin
summary: Pull it from grc.store and see what the CLI recorded.
minutes: 6
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
---

:::terminal{title="Install the OpenSSF GitHub repo scanner"}
$ pvtr install openssf/github-repo
Resolving openssf/github-repo on grc.store (https://hub.grc.store)...
Pulling openssf/github-repo:0.34.0 from oci.grc.store...
Successfully installed openssf/github-repo:0.34.0 (signed by keyless:https://token.actions.githubusercontent.com#https://github.com/ossf/pvtr-github-repo-scanner/.github/workflows/publish-plugin.yaml)

$ pvtr list
| Plugin                | Version   | Installed  | In Current Config  |
| openssf/github-repo   | 0.34.0    | true       | false              |
:::

Four things just happened:

1. **Signature** — the OCI index was signed by the plugin's release identity.
2. **Identity** — the signer is pinned on first install, so a later release
   cannot quietly change publisher.
3. **Digest chain** — the index and every artifact were checked end to end.
4. **Manifest** — `plugins.json` next to the binaries records what was installed.

Every run also checks the binary against that manifest before starting it, so
a plugin changed after install is refused rather than silently executed.

:::callout{type="tip" title="Keep the plugin directory private"}
`plugins.json` is trusted by `--require-signed-plugins`. Anyone who can write
to the binaries directory can edit it, so keep it writable only by you.
:::

:::checkpoint
- `pvtr list` shows the plugin you installed
- You can explain why a releases-page download is different
- You can name the file that records the install digest
:::
