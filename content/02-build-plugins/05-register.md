---
id: register
title: Register the suite and describe the target
summary: Wire the catalog, the loader, and the steps into one binary.
minutes: 5
last-verified: 2026-12-13
verified-against:
  sdk: v1.36.0
---

The generated `main.go` already does the important wiring. Keep these calls in
this order:

```go
orchestrator := &pluginkit.EvaluationOrchestrator{
    PluginName:    PluginName,
    PluginVersion: Version,
    PluginUri:     "github.com/acme/demo",
    Publisher:     "acme",
    License:       "Apache-2.0",
}
orchestrator.AddLoader(data.Loader)

// Embedded catalogs become reference catalogs the suite can resolve.
if err := orchestrator.AddReferenceCatalogs(dataDir, files); err != nil {
    os.Exit(shared.InternalError)
}

// Reject a config before any step runs.
orchestrator.AddRequiredVars(RequiredVars)

// The SDK asserts the payload type once and keeps each step's name.
if err := pluginkit.AddEvaluationSuiteTyped(
    orchestrator, "demo-baseline", nil, evaluation_plans.Suite_demo_baseline,
); err != nil {
    os.Exit(shared.InternalError)
}
```

Optionally describe what was evaluated so the result log says more than the
target name:

```go
orchestrator.AddTargetBuilder(func(c *config.Config) gemara.Resource {
    return gemara.Resource{
        Id:   c.GetString("base_url"),
        Name: "demo endpoint",
        Type: gemara.Software,
    }
})
```

Build it:

:::terminal{title="Compile the plugin"}
$ go build -o demo .
$ ./demo version
0.1.0-dev
:::

:::callout{type="tip" title="Use the typed helpers"}
`AddEvaluationSuiteTyped` keeps your step's function name in the result log.
Wrapping a step in your own closure first erases that name, which makes a
failing result much harder to trace.
:::

:::checkpoint
- `go build -o demo .` succeeds
- `./demo version` reports the plugin name
- The catalog id in `AddEvaluationSuiteTyped` matches the embedded catalog
:::
