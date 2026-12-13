---
id: discover-plugins
title: Find a plugin you trust
summary: Browse grc.store and learn what a plugin coordinate means.
minutes: 5
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
---

Everything installable is published to **grc.store** under a coordinate:
`<namespace>/<plugin_id>`.

:::terminal{title="Window shopping"}
$ pvtr list --installable
Plugins that can be installed:
  - openssf/github-repo
  - privateer/pvtr-aws-s3
  - privateer/pvtr-azure-blob-storage
  - privateer/pvtr-gcp-cloud-storage

:::

:::exercise{answer="pvtr list --installable" hint="Start with `pvtr list` and add the flag that means available to install."}
Write the command that lists every plugin you can install.
---
`--installable` asks grc.store what is available. Plain `pvtr list` shows what is already installed.
:::

Presence on grc.store is discovery, not a security review. The install output
names the signer identity, and `pvtr install` verifies the signature and digest
chain before writing anything.

:::callout{type="warning" title="Do not install from a releases page"}
Downloading a plugin binary from GitHub Releases skips the signature and
identity checks that `pvtr install` performs. Install by coordinate.
:::

:::quiz{question="What does a plugin coordinate look like?"}
- `github-repo@openssf`
+ `openssf/github-repo`
- `https://grc.store/github-repo`
---
A coordinate is `<namespace>/<plugin_id>`. An optional `@<version>` pins a
release, for example `openssf/github-repo@0.34.0`.
:::
