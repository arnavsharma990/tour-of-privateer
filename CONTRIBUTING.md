# Contributing

Thanks for helping. This repository is a prototype, so small, reviewed changes
are better than large rewrites.

## Prerequisites

- Go 1.27+
- Node 22+ and npm
- Git
- Optional: a `pvtr` binary at the pinned release for the command check
- Optional: Docker + Dev Containers for the hands-on lab (`labs/README.md`)

## Setup

```bash
git clone <this repo>
cd tour-of-privateer

# web
cd web && npm install && cd ..

# go
go mod download

# everything
make test
```

## Development commands

```bash
make dev          # Vite dev server
make validate     # tourctl validate on content/
make check        # validate + all tests + production build
make test         # web and Go tests
make build        # web/dist
```

To check the CLI commands in the content against a real binary:

```bash
go run ./cmd/tourctl check -content content -pvtr "$(command -v pvtr)"
```

## Adding or changing a tour step

Read [`docs/AUTHORING.md`](docs/AUTHORING.md). The short version:

1. Add `content/<track>/NN-name.md` with complete frontmatter.
2. Use only `terminal`, `callout`, `quiz`, and `checkpoint` directives.
3. Run the commands you show.
4. Run `go run ./cmd/tourctl validate -content content`.
5. Run `cd web && npm test && npm run build`.
6. Open a PR with the commands you ran in the description.

Content changes are reviewed for accuracy, load, sequence, and tone, not just
grammar. Two review rounds are the target for a new step.

## Code changes

- Keep the content format writer-friendly. New syntax needs a validator rule,
  a renderer, a type, tests, and a doc entry.
- Prefer a small dependency-free component over a framework.
- Do not put Markdown parsing into the client bundle.
- Keep `tourctl` standard-library-first (YAML is the one dependency).
- Add a test for a parser, validator, or step behavior change.
- Run `gofmt` and the TypeScript build before pushing.

## Tests

```bash
# web
cd web && npm test

# go
go test ./...

# reference plugin
cd examples/demo-plugin && go test ./...
```

The reference plugin is a nested Go module, so the root `go test ./...` does not
cover it. CI has a separate job.

## Pull requests

- One concern per PR.
- Describe what you ran and what you expected.
- Link the issue if there is one.
- Do not bump version pins in a content-only PR unless you re-verified the
  affected steps.
- Do not commit tokens, local paths with a username, or generated build output.

## Commit style

Conventional-ish prefixes help the changelog: `content:`, `web:`, `tourctl:`,
`docs:`, `ci:`, `fix:`, `feat:`. No strict enforcement.

## Code of conduct

Participation is governed by the OpenSSF code of conduct. See
[`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).

## License

Contributions are accepted under Apache-2.0, the license of this repository.
