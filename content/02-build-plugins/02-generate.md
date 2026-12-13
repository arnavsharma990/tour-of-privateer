---
id: generate
title: Generate a plugin from a catalog
summary: Start from a real Gemara catalog instead of an empty directory.
minutes: 6
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
  sdk: v1.36.0
---

You need Go 1.27+, `pvtr`, and a Gemara Layer 2 catalog. This tour repo ships
a tiny one at `examples/demo-catalog.yaml`; any real catalog works the same way.

:::terminal{title="Scaffold the demo plugin"}
$ pvtr generate-plugin \
    -p examples/demo-catalog.yaml \
    -n demo \
    -g acme \
    -o demo-plugin
Cloning into '.../privateer-templates'...
...
$ ls demo-plugin
Makefile  README.md  data  evaluation_plans  example-config.yml  go.mod  go.sum  main.go
:::

The generated tree is the idiom:

```text
demo-plugin/
├── main.go
├── go.mod
├── Makefile
├── .goreleaser.yaml
├── data/
│   ├── data_collection.go
│   └── catalogs/
│       └── demo-baseline.yaml      # embedded with go:embed
├── evaluation_plans/
│   ├── evaluation_plans.go        # requirement id -> steps
│   └── reusable_steps/
│       └── steps.go
├── example-config.yml
└── .github/workflows/
    └── publish-plugin.yaml
```

:::callout{type="tip" title="Templates are a moving target"}
`generate-plugin` clones `plugin-generator-templates` unless you pass
`--local-templates`. Pin the templates in CI if you need byte-for-byte
reproducibility, and re-generate when the SDK changes.
:::

:::checkpoint
- `demo-plugin` builds with `go build ./...`
- `data/catalogs/` contains your catalog
- `evaluation_plans/evaluation_plans.go` lists every requirement id
:::
