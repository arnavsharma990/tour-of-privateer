---
id: publish
title: Publish it, then prove it
summary: One command builds the OCI index, signs it, and syncs it to grc.store.
minutes: 8
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
  sdk: v1.36.0
---

Publishing needs two independent identities:

1. **A hub token** for the registry push and `/sync`. In CI it is a
   GitHub OIDC token minted for the hub's audience; interactively it comes from
   `pvtr login`.
2. **A Sigstore signing identity.** In GitHub Actions, `pvtr publish` requests
   an OIDC token with audience `sigstore` automatically.

The generated `publish-plugin.yaml` workflow already wires both. The essential
part:

```yaml
permissions:
  contents: read
  id-token: write

steps:
  - uses: actions/checkout@v4
  - uses: actions/setup-go@v5
    with:
      go-version-file: go.mod
  - run: go install github.com/privateerproj/pvtr@v0.25.0
  - run: goreleaser build --snapshot --clean
  - run: pvtr publish
```

Before the first publish, set the fields that identify you:

```go
orchestrator := &pluginkit.EvaluationOrchestrator{
    // ...
    Publisher: "acme",          // grc.store namespace
    License:   "Apache-2.0",     // SPDX expression
}
```

:::exercise{answer="pvtr publish" hint="One command assembles, pushes, signs and syncs."}
Publish the built plugin from the repository root.
---
`pvtr publish` reads the coordinate and evaluated catalogs from the binary itself.
:::

`pvtr publish` reads the coordinate and evaluated catalogs from the built
binary itself, not from flags. That is why they cannot be forged at publish
time by someone who does not own the plugin source.

After it lands:

:::terminal{title="Install what you published"}
$ pvtr install acme/demo
Resolving acme/demo on grc.store (https://hub.grc.store)...
Pulling acme/demo:0.1.0 from oci.grc.store...
Successfully installed acme/demo:0.1.0 (signed by keyless:https://token.actions.githubusercontent.com#https://github.com/acme/demo/.github/workflows/publish-plugin.yaml)

$ pvtr list
| Plugin     | Version   | Installed  | In Current Config  |
| acme/demo  | 0.1.0     | true       | false              |
:::

:::callout{type="warning" title="The first publish pins your identity"}
The first successful publish records the signer identity. Every later publish
must come from the same workflow file. Treat the workflow as part of the
plugin's release contract.
:::

:::checkpoint
- `Publisher` and `License` are set
- `pvtr publish` completed and `/sync` succeeded
- The install output names the signer you expect
- A clean machine can `pvtr install <namespace>/demo` and run it
:::
