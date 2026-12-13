# Design

## Context

Privateer runs automated assessments against control catalogs. The `pvtr` CLI
installs signed plugins from grc.store and runs them against a target; plugins
are written in Go with the Privateer SDK. Newcomers get a README, a handful of
repositories, and no ordered path from "I ran it once" to "I wrote one."

The Tour of Go is the reference model: short pages, one idea each, clicked
through in order, with a runnable example on almost every page. This prototype
adapts that model to Privateer.

## Who it is for

- **A developer new to Privateer** who is comfortable with Go, Git and a shell,
  but has never installed a plugin or read an evaluation log.
- **A contributor** who wants to fix or extend a plugin.
- **A plugin author** who needs the idioms without reverse-engineering three
  repositories.
- **A maintainer** who wants one canonical answer to "where do I start?"

It is not a Go tutorial, a Gemara specification, or a replacement for the
reference documentation.

## Learning outcomes

By the end of the tour, a learner can:

**As a user**

- Install `pvtr` and explain which binary, config, and plugin directory are in
  play.
- Find a plugin on grc.store, inspect its signer, install it, and know what was recorded.
- Write and validate a target config without committing a secret.
- Run an assessment, read the result file, and explain the exit code.
- Update or remove a plugin without breaking trust.

**As a plugin author**

- Explain the plugin process model: a Go binary, an RPC boundary, a payload
  loader, embedded catalogs, and evaluation steps.
- Generate a plugin from a Gemara catalog.
- Validate config once in the loader and declare required vars.
- Write a typed step that returns a result, evidence, and an honest confidence.
- Register the suite, install the plugin locally, and run it through `pvtr`.
- Test a step in isolation and publish the plugin with a verified identity.

## Principles

1. **One idea per page.** If a step needs two "and"s in its title, split it.
2. **Show, then name.** A command or code sample comes before the vocabulary
   that explains it.
3. **Every page ends with a check.** A quiz, a checkpoint, or a command whose
   output you can inspect.
4. **No hidden setup.** If a step assumes a plugin, a catalog, or a target, the
   page says where it came from.
5. **Truthful simulation.** The terminal is labeled simulated. Recorded output
   is trimmed, never invented to look like a live run.
6. **Content is data.** Lessons live in Markdown, not in components, so a
   writer can add a step without touching the app.
7. **Pinned to a release.** Examples name a version. Freshness is a check, not a
   hope.

## Structure

Two sequential tracks, because the brief is explicit: learn Privateer as a
user first, then learn how idiomatic plugins are written.

```text
01 Run plugins with the CLI       02 Build plugins with the SDK
   mental model                     process model
   install + look around            generate from a catalog
   discover + inspect               payload + required vars
   install + inspect                one typed step
   write config                     register + build
   validate                         run locally
   run + exit codes                 test + benchmark
   read results + maintain          publish + prove
   ── checkpoint ──                 ── checkpoint ──
```

### Bite size

A step is **2 to 8 minutes** and fits on roughly one screen of prose plus one
interactive block. The cap is deliberate: the whole tour is 90 minutes, and a
newcomer can stop between pages without losing the thread.

The default template:

```text
title        a verb phrase, not a noun phrase
summary      one sentence: what you will be able to do
body         1 concept + 1 example
           / 1 table or list when there are exactly 3-5 things
interaction  terminal, quiz, exercise, or checkpoint
```

What does *not* get its own step: installation alternatives (one step covers
all four paths), every CLI flag (the tour links to `--help`), or a full catalog
walkthrough (the second track uses one requirement).

### Two tracks, not one

The split is a dependency order, not a difficulty order. A user who has never
seen a result file cannot appreciate why a step returns `Unknown` instead of
`Failed`. The first track builds the mental model the second track relies on.

## Interactivity

The open question in the brief: plugins need a binary, config, and target, so
what should the guide actually run?

| Option | Setup | Fidelity | Risk | Verdict |
| --- | --- | --- | --- | --- |
| **Copy/paste only** | none | low | none | necessary fallback, not enough alone |
| **Scripted terminal** | none | medium | none | **default**: teaches command shape and expected output |
| **Local real run** | pvtr + plugin + network | high | user's machine | **supported**: every command is real and copyable |
| **Container / Codespace** | Docker or GitHub account | high | image drift, network | **prototype**: `.devcontainer` + `labs/` |
| **Hosted sandbox** | service + secrets + abuse controls | high | cost, security | **out of scope for v1** |

The prototype ships copy/paste, the scripted terminal, real local runs, and a
devcontainer lab with a local target. The scripted terminal is the default
because it makes the first minute free: you can type `pvtr version` before you
install anything. Real runs are marked as such and always include the exact
commands. A hosted sandbox remains the extension point (`SandboxRunner` in the
architecture doc).

Why not a hosted sandbox now: a plugin run needs a binary, a config, a target,
network egress, and a token. Every one of those is a security decision. A tour
that ships a scripted session plus a local path teaches the same commands
without asking a newcomer to hand a token to an unfamiliar web page.

## Idioms the second track teaches

The list is the review checklist for every plugin step:

- The orchestrator owns identity, catalogs, loader, required vars and suites.
- Config is validated **once** in the loader; steps assume a typed payload.
- Steps are registered through the typed helpers so their names survive in the
  result log.
- A step returns `(result, message, confidence)`; transport errors are
  `Unknown`, not `Failed`.
- The message is evidence: what was checked and what was observed.
- Every catalog requirement is represented, even by a `NotImplemented` step.
- `Publisher` and `License` are part of the plugin, not a publish flag.
- Tests target the step with a fake payload and a fake server.

## Staying current

Three layers, in order of cost:

1. **Pins.** `content/tour.yaml` names the `pvtr`, SDK and Go versions. The
   footer and every step can show them.
2. **Dates.** Every step has `last-verified`. `tourctl validate` warns after
   `stale-after-days` (180 by default).
3. **Executable checks.** `tourctl check` extracts every `pvtr` command from
   the content and runs `<pvtr> <subcommand> --help` against the pinned binary.
   CI installs that release. A removed subcommand fails the build.

What is deliberately *not* checked: full terminal output. It is illustrative
and trimmed, and pinning it byte-for-byte would make the tour brittle without
making it more correct. The review process for output changes is in
[`CONTENT-LIFECYCLE.md`](CONTENT-LIFECYCLE.md).

## Navigation and UX

- Linear by default: previous/next, with a completion state per step.
- A sidebar with both tracks, searchable, so a learner can jump back.
- Progress in `localStorage`, keyed by content version; no account.
- Deep links (`#/step/<id>`) and an embed mode (`?embed=1`) for the docs site.
- Keyboard: arrows for navigation, `?` for shortcuts, `/` for search.
- Light and dark themes, with the OS preference as the default.
- The terminal is optional: reveal-all is always available.

## Accessibility

- Semantic landmarks, a skip link, and visible focus.
- Quizzes are a `fieldset` with real radio inputs; the explanation is announced
  in a live region.
- The terminal has a labeled input and a polite live announcement; it never
  traps focus.
- Checkpoints are native checkboxes.
- Color is never the only signal: result text says Correct / Not quite.
- `prefers-reduced-motion` disables transitions and the blinking cursor.
- Contrast is checked against the token palette, not left to chance.

## Success measures

For the final tour, not just this prototype:

- **Completion**: ≥ 60% of people who start track 1 finish it; ≥ 40% of those
  start track 2.
- **Time**: median 90 minutes for both tracks, no single step over 10.
- **First success**: a learner can install and run a plugin in under 15 minutes.
- **Contribution**: at least one attendee opens a plugin PR after the tour.
- **Confusion**: the top three drop-off steps are reviewed every quarter.

In a prototype review, the useful proxy is a think-aloud test with 3-5 people
new to Privateer: where do they stop, what do they copy wrong, what do they
expect to happen?

## Non-goals

- Replacing the developer reference or the API docs.
- Teaching Go, Git, YAML, or HTTP from scratch.
- Covering every plugin, catalog, or CLI flag.
- Running arbitrary code in the browser.
- Being a certification or an assessment record.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Content rots as the SDK moves | pins, dates, command check, quarterly review |
| Simulated output teaches the wrong thing | label it, keep it trimmed, make real commands copyable |
| Too much prose per page | 2-8 minute budget, one idea, CI word-count warning (planned) |
| Two tracks become one long slog | checkpoints, resume, per-track progress |
| Example plugin diverges from the tour | it lives in this repo and is built in CI |
| Terminal steals keyboard shortcuts | shortcuts ignore inputs and the terminal has no global capture |

## Open questions and the current stance

| Question | Stance in this prototype |
| --- | --- |
| Smallest useful step? | One concept + one example + one check. 2-8 minutes. |
| Copy-paste, container, Codespace, or sandbox? | Scripted terminal by default; local real run supported; sandbox behind an adapter. |
| Which idioms? | The nine-item checklist above, driven by what the generator emits. |
| How does it stay current? | Version pins, per-step dates, executable command checks, quarterly review. |
| Should the tour run code in the browser? | No. Go compilation and plugin execution belong on a real machine. |
| Should it be one page per track? | No. The Tour of Go format wins for stickiness and resumability. |
| Where does it live? | Static site, embeddable in the docs; same content can feed a future CLI `tour` command. |
