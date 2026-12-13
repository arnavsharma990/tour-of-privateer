---
id: run-locally
title: Run your plugin like a user
summary: Install it locally, point a target at it, and read the finding.
minutes: 6
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
  sdk: v1.36.0
---

:::terminal{title="Local install"}
$ go build -o demo .
$ pvtr install --local ./demo
Installed local plugin demo
$ pvtr list
| Plugin       | Version   | Installed  | In Current Config  |
| local/demo   | -         | true       | true               |
:::

:::exercise{answer="pvtr install --local ./demo || pvtr install --local demo" hint="Use the local install flag and point at the binary."}
Install the `./demo` binary as a local plugin.
---
`--local <path>` records it as `local/<binary>`, in this case `local/demo`.
:::

A local install is named `local/<binary>`. It is not signed, so it is exactly
what you want while developing and exactly what you do not want in production.

Point a config at it:

```yaml
# config.yml
targets:
  demo:
    plugin: local/demo
    policy:
      catalogs: [demo-baseline]
      applicability: [public]
    vars:
      base_url: https://example.com
```

:::terminal{title="Validate and run"}
$ pvtr config validate
Config: config.yml
ok: demo
Config is valid (1 target checked).

$ pvtr run -l info
run scoped to target "demo"
DEMO-01.01: Failed: GET https://example.com: Strict-Transport-Security header is missing
DEMO-01.02: Failed: Server header advertises "cloudflare"
> demo_demo-baseline: 0 Passed, 0 Warnings, 1 Failed, 1 Possible
:::

The result file lands in `evaluation_results/demo/demo.yaml`. The message is
the one your step returned, so this is the moment to decide whether it is
useful evidence or just noise.

:::callout{type="warning" title="Local installs are outside the signature story"}
`--require-signed-plugins` refuses local installs. That is a feature: local
plugins are for development, and the flag lets CI prove it is only running
verified plugins.
:::

:::quiz{question="What coordinate does `pvtr install --local ./demo` use?"}
- `acme/demo`
+ `local/demo`
- `demo`
---
The local namespace is reserved. A published plugin would be `acme/demo`
after `Publisher: "acme"` is set and `pvtr publish` succeeds.
:::
