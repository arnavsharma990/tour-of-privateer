# demo plugin

The reference plugin for the **Tour of Privateer** track *Build plugins with
the SDK*. It is deliberately small: one embedded catalog, one payload type,
two typed evaluation steps, and tests.

```bash
cd examples/demo-plugin
go mod tidy
go test ./...
go build -o demo .

# Run it through the CLI you installed:
pvtr install --local ./demo
pvtr run -c config.yml -l info
```

The tour's Markdown is the lesson. This directory is the proof that the lesson
compiles.

Layout:

```text
demo-plugin/
├── main.go                         # orchestrator, catalog, suite, commands
├── data/
│   ├── data_collection.go          # config -> Payload
│   └── catalogs/
│       └── demo-baseline.yaml     # embedded with go:embed
├── evaluation_plans/
│   ├── evaluation_plans.go        # requirement id -> steps
│   └── reusable_steps/
│       ├── steps.go               # the actual checks
│       └── steps_test.go
└── config.yml
```
