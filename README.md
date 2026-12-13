# Tour of Privateer

> From your first `pvtr run` to your first published plugin.

A prototype of the **Tour of Privateer**, a guided, interactive tutorial for the
[Privateer](https://privateerproj.com) ecosystem, in the spirit of the Tour of
Go: short pages, one idea each, clicked through in order.

This repository is a self-contained prototype for the OpenSSF Privateer
mentorship project. It contains a working web tour, the content pipeline that
feeds it, a Go content harness, and a reference plugin that the second track
teaches you to build.

![The tour overview](docs/assets/tour-home.jpeg)
*The overview: two tracks, progress, and the full step list.*

![A step with a terminal and a quiz](docs/assets/tour-step.jpeg)
*A step: prose, a terminal you can drive, and a check.*

```text
content/*.md ──▶ tourctl validate ──▶ tour.yaml pins + freshness checks
      │
      └──▶ Vite content plugin ──▶ virtual:tour (JSON) ──▶ React app ──▶ static dist/
                                                                  │
                                          pvtr / SDK release pins┘
```

## The tour

Two sequential tracks, sixteen bite-sized steps, roughly 90 minutes:

| Track | What you learn | Steps |
| --- | --- | --- |
| **01 · Run plugins with the CLI** | Install `pvtr`, find and inspect a signed plugin, write a config, validate it, run it, read the result file. | 8 |
| **02 · Build plugins with the SDK** | Understand the plugin process model, generate from a catalog, load a payload, write a typed step, run it locally, test it, publish it. | 8 |

Every step has the same rhythm: a concept, one command or code sample, and a
check. Each track ends with a checkpoint rather than a certificate.

## What is in this prototype

- **A real web app** (`web/`) with the official Privateer mark, track
  navigation, progress that survives a reload, a keyboard command palette
  (`⌘K` / `Ctrl K`) with full-text step search, quizzes, free-text exercises,
  checkpoints, per-step notes, light/dark themes, and a scripted terminal with
  tab completion and history.
- **Content as Markdown** (`content/`), not hard-coded JSX. A custom directive
  syntax (`:::terminal`, `:::quiz`, `:::callout`, `:::checkpoint`) compiles to a
  serializable JSON AST at build time.
- **A Go content harness** (`cmd/tourctl`, `internal/tour`) that validates the
  manifest, frontmatter, directive structure, quiz answers, local links,
  freshness and the per-step word budget; measures the tour with `stats`;
  compares pins with GitHub releases; and runs every `pvtr` command in the
  content against a pinned CLI binary, rejecting hidden aliases.
- **A working reference plugin** (`examples/demo-plugin/`) with an embedded
  Gemara catalog, a typed payload, two typed steps, and table-driven tests.
- **Version pinning** in `content/tour.yaml` (`pvtr`, SDK, Go) plus a
  `last-verified` date per step, so "is this still true?" has an answer.
- **Design, architecture and authoring docs** in [`docs/`](docs/), including the
  decisions behind bite size, interactivity, idioms and staying current.

## Try it

Requirements: Node 22+ for the web app; Go 1.27+ for the harness and the plugin.

```bash
# web tour
cd web
npm install
npm run dev            # http://localhost:5173

# content harness
cd ..
go run ./cmd/tourctl validate -content content
go run ./cmd/tourctl stats -content content
go run ./cmd/tourctl versions -content content
go run ./cmd/tourctl commands -content content

# if you have the pinned pvtr binary
go run ./cmd/tourctl check -content content -pvtr /path/to/pvtr

# reference plugin
cd examples/demo-plugin
go test ./...
go build -o demo .
./demo debug -c config.yml --target demo -l info
```

Or use the Makefile from the repository root: `make dev`, `make validate`,
`make test`, `make build`, `make check`.

## Deploy

The web app is static.

- **Vercel**: import this repository and set the project **Root Directory** to
  `web`. The checked-in `web/vercel.json` installs, builds, and serves `dist`.
  Hash routing means no rewrite rules are needed. Vercel Web Analytics is wired
  in `web/src/App.tsx` and reports each hash route as its own page view; enable
  Analytics on the Vercel project to start collecting it.
- **Any static host**: `cd web && npm ci && npm run build`, then serve
  `web/dist`. Set `TOUR_BASE` when serving from a subpath.

## Interactivity, honestly

The terminal in the web app is a **recording**, not a sandbox. It teaches the
shape of a session with no install, no network, and no risk. When a step needs a
real machine it says so and gives you the exact commands to run locally. The
prototype supports three tiers of interaction:

1. **Scripted terminal** (default, zero setup): type commands, take a hint, or
   reveal the session.
2. **Real local run** (optional): install `pvtr`, run the plugin, inspect the
   result file.
3. **Devcontainer lab** (optional): a Codespace/devcontainer with `pvtr`, the
   demo plugin and a local HTTP target, so you can make checks pass and fail on
   purpose. See [`labs/README.md`](labs/README.md).

A hosted sandbox remains a documented extension point. See
[`docs/DESIGN.md`](docs/DESIGN.md#interactivity).

## Staying current

The tour is pinned to a release, not to `main`:

```yaml
versions:
  pvtr: v0.25.0
  sdk: v1.36.0
  go: "1.27"
```

Each step carries `last-verified`. `tourctl validate` warns when a step is older
than `stale-after-days` or longer than the word budget, `tourctl versions`
compares the pins with GitHub releases, and CI runs `tourctl check` with the
pinned binary to prove every `pvtr` subcommand still exists and is listed by
the CLI. Terminal output is kept illustrative and trimmed, so a small output
change does not require rewriting a lesson. The full process is in
[`docs/CONTENT-LIFECYCLE.md`](docs/CONTENT-LIFECYCLE.md).

## Repository map

```text
.
├── content/                 # the tour: tour.yaml + two track directories
├── web/                     # Vite + React + TypeScript front end
│   ├── src/content/         # Markdown -> JSON AST pipeline
│   ├── src/components/      # terminal, quiz, callout, checkpoint, layout
│   └── src/styles/          # design tokens, base, app
├── cmd/tourctl/             # content harness CLI
├── internal/tour/           # loader, validator, command extractor
├── examples/
│   ├── demo-catalog.yaml    # a tiny Gemara Layer 2 catalog
│   └── demo-plugin/         # working reference plugin
├── labs/                    # optional devcontainer lab: target, scripts, exercises
├── docs/                    # design, architecture, authoring, lifecycle, roadmap
└── .github/workflows/       # CI: Go, web, content, command check
```

## Embedding

The build is a static site. Host it anywhere, or embed it in the project docs:

```html
<iframe
  src="https://example.org/tour/?embed=1#/step/mental-model"
  title="Tour of Privateer"
  style="width:100%;height:80vh;border:0"
></iframe>
```

`?embed=1` hides the app chrome but keeps navigation, terminals and quizzes.
See [`docs/EMBEDDING.md`](docs/EMBEDDING.md).

## Status

This is a **prototype**, not the finished tour:

- All sixteen steps are written and render.
- The terminal is scripted; the hosted sandbox is not implemented.
- The reference plugin builds, tests and runs.
- The content harness validates structure and commands; it does not diff full
  terminal output.
- Copy has not yet been tested with newcomers. That is the next milestone.

## License

Apache-2.0. See [LICENSE](LICENSE).

## Acknowledgements

Built for the OpenSSF Privateer community. The tour owes its shape to the Tour
of Go, and its content to the `pvtr` CLI, the Privateer SDK, the example plugin
and the plugin generator templates maintained by the Privateer project.
