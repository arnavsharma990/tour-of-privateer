---
id: write-config
title: Write a config that says what to assess
summary: Generate a target, then fill in the three parts that matter.
minutes: 6
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
---

`pvtr run` reads `./config.yml` by default. The fastest way to get a correct
shape is to let the CLI write it:

:::terminal{title="Generate a starter config"}
$ pvtr init --plugin openssf/github-repo --catalog osps-baseline --applicability maturity-1
Wrote config.yml with 1 target: github-repo
Next steps:
  - Add the vars each plugin needs; see its README.
  - Check it: pvtr config validate
  - Run: pvtr run
:::

Then edit it:

```yaml
targets:
  github-repo:                    # target name; also the results directory
    plugin: openssf/github-repo   # installed coordinate
    policy:
      catalogs: [osps-baseline]
      applicability: [maturity-1]
    vars:
      owner: privateerproj
      repo: pvtr
      token: ${GITHUB_TOKEN}       # pvtr does not expand this for you; see below
```

:::callout{type="warning" title="Secrets do not belong in the file"}
`pvtr` does **not** expand `${GITHUB_TOKEN}` inside `vars`. Either paste a token
you keep out of version control, or set it through the environment:

```bash
export PVTR_TARGETS_GITHUB_REPO_VARS_TOKEN=ghp_...
```

The exact env-var name is derived from the target and var key. `pvtr config
validate` accepts a placeholder when the matching `PVTR_*` variable is set.
Never commit a config that contains a token.
:::

A few rules that save time:

- `targets:` is a map. The key becomes a directory name, so prefer lowercase
  letters, digits, `_` and `-`.
- `plugin:` is the coordinate `pvtr list` shows, or `local/<name>` for a local
  install.
- `policy.catalogs` and `policy.applicability` must both be non-empty.
- `vars` are defined by the plugin. Its README is the contract.

:::quiz{question="Where do plugin-specific values like `owner` and `repo` go?"}
- Under `policy`
+ Under `vars`
- In a separate plugin config file
---
`policy` selects the controls; `vars` carries the plugin's own inputs.
:::
