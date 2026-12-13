# Architecture

## Overview

The prototype has four independently testable pieces:

```text
┌─────────────────────┐     ┌──────────────────────┐
│ content/            │     │ examples/demo-plugin │
│ Markdown + manifest │     │ Go + Privateer SDK   │
└─────────┬───────────┘     └──────────┬───────────┘
          │                            │
     ┌────▼───────────────┐     ┌──────▼────────────┐
     │ tourctl (Go)       │     │ reference build   │
     │ load / validate /  │     │ go test + pvtr    │
     │ command check      │     │ install --local   │
     └────┬───────────────┘     └───────────────────┘
          │
     ┌────▼────────────────────────────────────────┐
     │ Vite content plugin                         │
     │ Markdown -> Block[] -> virtual:tour (JSON)  │
     └────┬────────────────────────────────────────┘
          │
     ┌────▼────────────────────────────────────────┐
     │ React app                                   │
     │ hash router, progress store, renderers      │
     └────┬────────────────────────────────────────┘
          │
     ┌────▼────────────────────────────────────────┐
     │ static dist/  (host, docs iframe, CDN)      │
     └─────────────────────────────────────────────┘
```

There is no server and no database. The only state is per-browser progress in
`localStorage`.

## Content model

Every step is a Markdown file with YAML frontmatter:

```yaml
---
id: write-config
title: Write a config that says what to assess
summary: Generate a target, then fill in the three parts that matter.
minutes: 6
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
---
```

`content/tour.yaml` is the manifest: title, tagline, version pins,
`stale-after-days`, and the ordered tracks with their directory names. Track
membership and order come from the directory and the filename prefix.

### Directives

The Markdown body supports four block directives:

```md
:::terminal{title="Install"}
$ pvtr version
v0.25.0
:::

:::callout{type="tip" title="Pin it"}
Markdown **inside** the callout.
:::

:::quiz{question="Which file?"}
- pvtr.yml
+ config.yml
- config.json
---
Why `config.yml` wins.
:::

:::checkpoint
- `pvtr version` works
- `pvtr env` finds the plugin directory
:::
```

The parser respects fenced code: a `:::` inside a code block is text, not a
directive. An unclosed directive or an unknown name is a build error.

### Compiled AST

`web/src/content/render.ts` turns a step into serializable blocks:

```ts
type Block =
  | { type: "markdown"; html: string }
  | { type: "terminal"; title?: string; commands: { command: string; output: string[] }[] }
  | { type: "quiz"; questionHtml: string; options: { html: string; correct: boolean }[]; explanationHtml?: string }
  | { type: "callout"; tone: "note" | "tip" | "warning" | "danger"; title?: string; html: string }
  | { type: "checkpoint"; items: string[] }
  | { type: "exercise"; key: string; promptHtml: string; answers: string[]; hintHtml?: string; successHtml?: string };
```

HTML is produced by `markdown-it` at build time with raw HTML disabled. The
client never parses Markdown, so the bundle stays small and the renderer cannot
be talked into executing content.

## Build pipeline

`web/src/content/vitePlugin.ts` registers a virtual module:

1. Vite asks for `virtual:tour`.
2. The plugin calls `buildTour(contentDir)`.
3. `buildTour` reads `tour.yaml`, walks each track directory in filename order,
   parses frontmatter with `gray-matter`, and renders the body to blocks.
4. The plugin returns `export default <JSON>`.
5. A change under `content/` invalidates the virtual module, so HMR is a normal
   Vite update.

This is why the same content can later feed a CLI or a docs generator: the AST
is plain JSON, not React.

## Web app

```text
web/src/
├── App.tsx                 layout, routes, global shortcuts
├── components/
│   ├── Landing.tsx         hero + track cards
│   ├── Sidebar.tsx         search, tracks, progress, reset
│   ├── StepView.tsx        breadcrumb, blocks, prev/next
│   ├── Terminal.tsx        scripted session state machine
│   ├── CommandPalette.tsx  ⌘K search + actions
│   ├── Quiz.tsx            radio fieldset + explanation
│   ├── Checkpoint.tsx      persisted checklist
│   ├── Logo.tsx            official Privateer mark
│   ├── Callout.tsx         tone + icon + Markdown
│   ├── Markdown.tsx        HTML + delegated copy buttons
│   └── ...
├── content/
│   ├── types.ts            shared AST types
│   ├── render.ts           directive parser + markdown-it (build time)
│   ├── buildTour.ts        filesystem loader (build time)
│   └── vitePlugin.ts       virtual module + HMR
├── hooks/
│   ├── useHashRoute.ts     #/ and #/step/:id
│   ├── useProgress.tsx     localStorage-backed context
│   └── useTheme.ts         light/dark, persisted
└── styles/                 tokens, base, app
```

Routing is hash-based on purpose: the output is a static directory, so deep
links work on GitHub Pages without a rewrite rule.

### Terminal state machine

Each terminal block is a list of `{command, output}` pairs. State is one index:

```text
executed = 0
  ┌─ input prompt for commands[0]
  │    Enter with empty input  -> run commands[0]
  │    Enter with exact text   -> run commands[0]
  │    Enter with wrong text   -> show an error, keep the prompt
  │    Hint                   -> fill the input
  │    Reveal all             -> executed = len(commands)
  └─ commands[0] rendered, prompt for commands[1] ...
```

Commands are compared after removing line continuations and collapsing
whitespace. Multi-line shell commands in the content are joined during
parsing.

### Progress

`ProgressState` is:

```ts
{
  completed: string[];                    // step ids
  checkpoints: Record<string, boolean[]>;  // step id -> item state
  quizzes: Record<string, number>;         // step id + block index -> option
}
```

It is validated on read and written after every change. A malformed or
private-mode value falls back to empty progress instead of breaking the app.

## Go content harness (`tourctl`)

```text
cmd/tourctl/main.go      flags, subcommands, exit codes
internal/tour/
├── content.go           manifest + frontmatter loader
├── validate.go          structural checks, freshness, links
└── commands.go          pvtr command extraction + --help check
```

Commands:

| Command | Purpose |
| --- | --- |
| `tourctl validate -content content` | manifest, frontmatter, directives, quizzes, checkpoints, links, staleness, word budget |
| `tourctl commands -content content` | list every unique `pvtr` invocation and where it came from |
| `tourctl stats -content content` | steps, minutes, words, directives and commands, per track and per step |
| `tourctl versions -content content` | compare the pinned pvtr and SDK versions with GitHub releases |
| `tourctl check -content content -pvtr ./bin/pvtr` | validate, then prove each command's subcommand exists and is listed |
| `tourctl version` | tool version |

Exit codes: `0` clean (warnings allowed), `1` content or command errors, `2`
usage.

The command check intentionally tests the **subcommand path**, not the full
command line: `pvtr run -l info` becomes `pvtr run --help`. That proves the
verb still exists without pretending to have a target, plugin, or network. It
also requires the path to be listed in the parent's `--help` output, so a
hidden alias cannot pass as a command. (`pvtr info` was such an alias for
`pvtr env` in v0.25.0.)

The loader and validator are deliberately independent of the TypeScript
pipeline. They check the contract a writer cares about (structure, freshness,
links), while the TS pipeline owns rendering. If the formats diverge, the web
build and `tourctl validate` disagree, which is exactly the failure CI catches.

## Reference plugin

`examples/demo-plugin/` is a normal Privateer plugin, not a toy stub:

```text
main.go                          orchestrator, target builder, embedded catalog, suite
data/data_collection.go          config.Config -> Payload (base_url required)
data/catalogs/demo-baseline.yaml Gemara Layer 2 catalog
evaluation_plans/evaluation_plans.go   requirement id -> []TypedStep
evaluation_plans/reusable_steps/steps.go       HSTS + Server header checks
evaluation_plans/reusable_steps/steps_test.go  httptest table tests
```

It uses `pluginkit.AddEvaluationSuiteTyped`, which asserts the payload type
once and preserves step names in the result log. `Unknown` is returned for
transport errors; `Failed` is reserved for an observed control failure.

It is a nested Go module so it can depend on a released SDK while the tour
harness stays dependency-light. CI builds it separately.

## Lab container

`labs/` turns the tour into a hands-on environment without changing the content
format:

```text
.devcontainer/devcontainer.json   Go + Node + pvtr + web dependencies
labs/setup.sh                     install pvtr, build the plugin, pvtr install --local
labs/target/main.go               local HTTP target with -hsts and -server flags
labs/config.yml                   one target pointing at 127.0.0.1:8080
labs/start-target.sh              run the target
labs/run.sh                       run the plugin through pvtr
labs/README.md                    exercises: make checks pass, fail, and error
```

The target and plugin are real processes, so the lab exercises the same
contract the tour teaches. It is optional: the web tour has no runtime
dependency on it.

## Testing strategy

| Layer | Tool | What it proves |
| --- | --- | --- |
| Content parser | Vitest | directives, fences, terminals, quizzes, errors |
| Content integration | Vitest | the real `content/` builds, ids are unique, blocks exist |
| Progress store | Vitest | malformed storage falls back safely |
| Go loader/validator | `go test` | frontmatter, duplicates, bad quizzes, links, staleness |
| Command extractor | `go test` | prompts, fences, dedupe, help args, fake binary |
| Components | Vitest + Testing Library | terminal state, quiz feedback, palette search |
| Web build | `tsc --noEmit && vite build` | types and bundling |
| Content | `tourctl validate` | the shipped tour is structurally sound |
| CLI examples | `tourctl check` | every `pvtr` command exists in the pinned release |
| Reference plugin | `go test ./...` | steps behave for pass, fail, unknown, auth |

## Deployment

- `web/dist` is static. Set `TOUR_BASE` for a subpath (`/tour/`).
- GitHub Pages, Netlify, S3, or the docs site's static host all work.
- `?embed=1` removes the header and sidebar for iframe use.
- No server-side rendering, no API keys, no cookies.

## Extension points

- **New directive**: add a case in `render.ts`, a block type in `types.ts`, a
  renderer in `StepView.tsx`, a validator rule in `validate.go`, and a doc entry.
- **New track**: add a manifest entry and a directory of numbered Markdown.
- **Sandbox runner**: implement this interface behind a terminal mode flag;
  the content format does not change.

  ```ts
  interface SandboxRunner {
    start(command: string): AsyncIterable<{ stream: "stdout" | "stderr"; text: string }>;
    dispose(): Promise<void>;
  }
  ```

  The scripted terminal already satisfies the same read model (a command in,
  output lines out), which is why the UI would not need a rewrite.
- **Different renderer**: consume `virtual:tour`'s JSON from a CLI, a docs site,
  or a slide deck.
- **Content translation**: the AST keeps prose as HTML; a locale field would
  need a per-locale content directory and a manifest locale list.
