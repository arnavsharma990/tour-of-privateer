---
id: run
title: Run it, then read the exit code
summary: pvtr is quiet when everything passes. Here is how to make it talk.
minutes: 6
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
---

:::terminal{title="A run with per-check logging"}
$ pvtr run -l info
OSPS-QA-01.01: Passed: Repository publishes a security policy
OSPS-QA-02.01: Passed: Repository uses a dependency update tool
OSPS-BR-01.01: Failed: Release artifacts are not signed
...
> github-repo_osps-baseline: 12 Passed, 1 Warnings, 3 Failed, 16 Possible
$ echo $?
1
:::

The default log level is `error`, so a run where every check passes prints
almost nothing. `-l info` shows each check; `-l debug` and `-l trace` go deeper.

Useful flags:

| Flag | Why |
| --- | --- |
| `--target <name>` | Run one target from a shared config |
| `--concurrency 4` | Run up to four plugins at once |
| `-w <dir>` | Write results somewhere other than `evaluation_results/` |
| `-o json` | Change the result format (`yaml`, `json`, `sarif`, `gemara`) |
| `--autoinstall` | Install missing configured plugins first |

Exit codes are part of the interface:

| Code | Meaning |
| --- | --- |
| `0` | every check passed |
| `1` | at least one check failed |
| `2` | the run was aborted |
| `3` | internal error |
| `4` | bad usage or config |
| `5` | the plugin ran no tests |

:::quiz{question="A CI job runs `pvtr run` and fails with exit code 1. What is the most likely cause?"}
- pvtr could not find the config file
+ A control evaluation failed
- The plugin crashed
---
A missing config or bad flag is usually `4`. A failed check is `1`. A crash
inside the plugin surfaces as `3`.
:::
