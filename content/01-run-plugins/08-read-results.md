---
id: read-results
title: Read the result file
summary: Where the evidence lands and what to look at first.
minutes: 5
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
---

A run writes one directory per target:

```text
evaluation_results/
└── github-repo/
    ├── github-repo.yaml   # the evaluation log
    └── github-repo.log    # the run log
```

The YAML is a Gemara evaluation log. Its shape, abridged:

```yaml
# evaluation_results/github-repo/github-repo.yaml (keys, abridged)
name: github-repo_osps-baseline
result: Failed                  # aggregate for the suite
catalog-id: osps-baseline
start-time: 2026-12-13T...
end-time: 2026-12-13T...
control-evaluations:
  result: Failed
  evaluations:                  # one entry per control
    - name: OSPS-QA-01
      result: Passed
      control:
        entry-id: OSPS-QA-01
      assessment-logs:          # one entry per requirement
        - requirement:
            entry-id: OSPS-QA-01.01
          result: Passed
          message: Repository publishes a security policy
          recommendation: ...
```

Read it in this order: `result` for the headline, then each evaluation's
`result`, then the `message` on the ones that are not `Passed`. A `NeedsReview`
result is a finding that a human should look at, not an automatic failure.

Keeping an install healthy:

:::terminal{title="Where to look next"}
$ pvtr list --all
| Plugin                | Version   | Installed  | In Current Config  |
| openssf/github-repo   | 0.34.0    | true       | true               |

:::

The CLI grows: this tour is pinned to `v0.25.0`. `pvtr --help` on the version
you installed is the authoritative command list, and the tour is updated when a
release adds or removes one.

:::callout{type="note" title="What you just learned"}
You can install and trust a plugin, describe a target, validate the config,
run the assessment, and explain the exit code. That is the whole user loop.
:::

:::checkpoint
- You found a non-passing result and read its message
- You can explain what `pvtr list --all` adds over `pvtr list`
- You can name the four places you would check when a run misbehaves
:::
