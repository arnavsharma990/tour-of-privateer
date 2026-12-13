---
id: plugin-anatomy
title: What a plugin actually is
summary: A Go binary, an RPC boundary, and a payload the SDK hands to your steps.
minutes: 5
last-verified: 2026-12-13
verified-against:
  sdk: v1.36.0
---

In practice, a Privateer plugin is a standalone Go binary built with the SDK. `pvtr` starts it as a child
process and talks to it over RPC using `hashicorp/go-plugin`. That boundary is
why a plugin can be written, versioned, signed, and installed independently of
the CLI.

Inside the binary, four pieces matter:

```text
main.go
├── EvaluationOrchestrator   declares plugin name, version, publisher, catalogs
├── DataLoader               turns config.Config into your Payload
├── Evaluation plans         map requirement id -> []step
└── embedded catalogs        the Gemara catalog(s) your steps judge
```

The generated entry point is deliberately boring:

```go
func main() {
    orchestrator := &pluginkit.EvaluationOrchestrator{
        PluginName:    PluginName,
        PluginVersion: Version,
        PluginUri:     "github.com/acme/demo",
        Publisher:     "acme",     // grc.store namespace, needed to publish
        License:       "Apache-2.0",
    }
    orchestrator.AddLoader(data.Loader)

    if err := orchestrator.AddReferenceCatalogs(dataDir, files); err != nil {
        os.Exit(shared.InternalError)
    }

    orchestrator.AddRequiredVars(RequiredVars)
    if err := pluginkit.AddEvaluationSuiteTyped(
        orchestrator, "demo-baseline", nil, evaluation_plans.Suite_demo_baseline,
    ); err != nil {
        os.Exit(shared.InternalError)
    }

    runCmd := command.NewPluginCommands(PluginName, Version, GitCommitHash, BuiltAt, orchestrator)
    if err := runCmd.Execute(); err != nil {
        os.Exit(shared.InternalError)
    }
}
```

The plugin also serves the same command surface as `pvtr` for local debugging:
`version`, `run`, `publish-manifest`, and friends. `pvtr` uses that surface
during `install --local` and `publish`.

:::callout{type="note" title="Why the process boundary matters"}
It keeps the trust boundary explicit. The CLI verifies a plugin before it runs
it, and a plugin crash cannot take down the CLI. It also means plugins can be
written in any language that speaks the RPC protocol, even though the SDK is Go.
:::

:::quiz{question="Which part turns the user's `vars` into the data your steps receive?"}
- The evaluation plan
+ The data loader
- The embedded catalog
---
The loader receives `*config.Config` and returns your `Payload`. Steps only see
the payload the loader built.
:::
