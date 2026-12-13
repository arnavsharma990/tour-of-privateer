---
id: validate-config
title: Catch mistakes before the run
summary: One command checks the config the same way pvtr run reads it.
minutes: 4
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
---

:::terminal{title="A config with three problems"}
$ pvtr config validate
Config: config.yml
error: targets.github-repo: plugin openssf/github-repo is not installed in /Users/you/.privateer/bin; install it with: pvtr install openssf/github-repo
error: targets.github-repo.policy.applicability[0]: still the placeholder <applicability>
error: targets.github-repo.policy.catalogs[0]: still the placeholder <catalog-id>
3 errors, 0 warnings.
Error: config is not valid: 3 errors
:::

Fix them, then:

:::terminal{title="A clean config"}
$ pvtr config validate
Config: /Users/you/demo/config.yml
ok: github-repo
Config is valid (1 target checked).
:::

:::exercise{answer="pvtr config validate" hint="It is a subcommand of `config`."}
Which command checks `config.yml` the way `pvtr run` will read it?
---
It reports every problem it finds and exits `1` on errors.
:::

`validate` reports **every** problem instead of stopping at the first one. It
also exits `1` on errors, which makes it a natural CI step before `pvtr run`.

:::callout{type="tip" title="Scope a noisy config"}
`pvtr config validate --target github-repo` checks one target plus the
top-level settings. `pvtr run` can be scoped the same way with
`pvtr run --target github-repo`.
:::

:::checkpoint
- `pvtr config validate` exits 0 on your config
- No value still contains `<` or `>`
- The plugin in `plugin:` appears in `pvtr list`
:::
