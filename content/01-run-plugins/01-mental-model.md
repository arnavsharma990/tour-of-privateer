---
id: mental-model
title: Three nouns and a result file
summary: What pvtr actually does, before you install anything.
minutes: 4
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
---

Privateer is a validation framework for security and compliance checks. The
`pvtr` CLI does not contain the checks itself. It finds plugins, runs them
against your targets, and writes the results to disk.

Three nouns explain almost everything:

| Noun | What it is | Example |
| --- | --- | --- |
| **Target** | The thing being evaluated | a GitHub repository |
| **Plugin** | A signed binary that knows how to evaluate one kind of target | `openssf/github-repo` |
| **Policy** | The control catalog and the applicability you want judged | `osps-baseline`, `maturity-1` |

A config ties them together:

```yaml
targets:
  my-repo:                       # the target's name in the results
    plugin: openssf/github-repo  # who evaluates it
    policy:
      catalogs: [osps-baseline]
      applicability: [maturity-1]
    vars:                        # what the plugin needs to reach it
      owner: privateerproj
      repo: pvtr
```

The flow is always the same:

```text
grc.store ──install──▶ ~/.privateer/bin ──pvtr run──▶ evaluation_results/
     │                        ▲                            │
     └── signed plugin ───────┘         config.yml ────────┘
```

:::callout{type="note" title="You do not need to know Gemara to start"}
Plugins evaluate against [Gemara](https://gemara.openssf.org) control
catalogs. As a user you mostly pick a catalog id and an applicability level.
The next track opens the hood when you write a plugin.
:::

:::quiz{question="Which part decides **what** a plugin checks, rather than **how** it reaches the target?"}
- The `vars` block
+ The `policy` block
- The plugin binary
---
`policy` names the catalog and applicability. `vars` are connection details
the plugin needs, such as an owner, repo, or token.
:::
