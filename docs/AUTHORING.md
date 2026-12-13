# Authoring a step

A step is one Markdown file in a track directory:

```text
content/
├── tour.yaml
├── 01-run-plugins/
│   ├── 01-mental-model.md
│   └── 02-install-cli.md
└── 02-build-plugins/
    └── ...
```

The filename prefix sets the order inside the track. The directory comes from
`tour.yaml`. Nothing else is registered by hand.

## Frontmatter

```yaml
---
id: install-cli
title: Install pvtr and look around
summary: Get the CLI on your PATH, then ask it where everything lives.
minutes: 5
last-verified: 2026-12-13
verified-against:
  pvtr: v0.25.0
  sdk: v1.36.0
---
```

| Field | Required | Rules |
| --- | --- | --- |
| `id` | no | Unique, lowercase, hyphenated. Defaults to the filename without its number prefix. |
| `title` | yes | A verb phrase. Sentence case. |
| `summary` | yes | One sentence, no period needed. |
| `minutes` | yes | 1-30. Anything over 8 needs a reason. |
| `last-verified` | yes | `YYYY-MM-DD`. Update only after checking the step against the pinned releases. |
| `verified-against` | no | Overrides the manifest pins for this step. Unknown keys warn. |

## Directives

### Terminal

```md
:::terminal{title="Install and inspect"}
$ pvtr version
pvtr version v0.25.0
$ pvtr env
Binary: /opt/homebrew/bin/pvtr
:::
```

- Every command line starts with `$ `.
- Output follows until the next `$ `.
- Lines ending in `\` continue the command.
- Keep output trimmed. Remove timestamps, hostnames, and long tables that do not
  teach anything.
- Mark a session as real only if it was recorded from a real run. The UI already
  says "simulated"; do not undermine it with invented precision.

### Callout

```md
:::callout{type="warning" title="Secrets do not belong in the file"}
`pvtr` does not expand `${TOKEN}` inside `vars`.
:::
```

`type` is one of `note`, `tip`, `warning`, `danger`. The body is Markdown.

### Quiz

```md
:::quiz{question="Where do plugin-specific values go?"}
- Under `policy`
+ Under `vars`
- In a separate config file
---
`policy` selects the controls; `vars` carries the plugin's inputs.
:::
```

- At least two options.
- Exactly one option starts with `+`; the rest start with `-`.
- `---` separates the explanation, which is Markdown.
- Ask about a decision, not a fact you just printed. "Which command would you
  run next?" beats "What is the flag called?"

### Exercise

```md
:::exercise{answer="pvtr list --installable" hint="Start with `pvtr list`."}
Write the command that lists every plugin you can install.
---
`--installable` asks grc.store what is available.
:::
```

- `answer` is required. Separate accepted alternatives with `||`.
- Answers are compared after trimming, collapsing whitespace, and dropping a
  leading `$ `.
- `hint` is inline Markdown and stays hidden until requested.
- Text after the first `---` is shown only after a correct answer.
- Use an exercise for a decision or a command the reader should produce, not
  for trivia a quiz already covers.

### Checkpoint

```md
:::checkpoint
- `pvtr version` prints the pinned release
- `pvtr env` shows a writable plugins directory
:::
```

Checkpoint items are observable. "Understand X" is not checkable; "explain why
the signer is pinned" is.

## Style

- **Second person, active voice.** "Run `pvtr env`", not "the user should run".
- **One idea.** If the page needs a second "and", split it.
- **Commands before concepts.** Show the thing, then name it.
- **Concrete nouns.** `openssf/github-repo`, not "a plugin".
- **No placeholder secrets.** Use `<your-token>` or an environment variable and
  say why.
- **No unexplained jargon.** Gemara gets a one-line gloss the first time.
- **Link out instead of teaching everything.** `--help` and the developer
  reference exist.
- **Do not claim a live run.** The terminal is a recording unless the step says
  otherwise.

## Version pins

- Examples use the versions in `content/tour.yaml`.
- If a step depends on a different version, pin it in `verified-against` and
  explain why.
- A release bump is a content review, not just a YAML edit. Re-run the commands
  in `CONTENT-LIFECYCLE.md`.

## Before you open a PR

```bash
go run ./cmd/tourctl validate -content content
go run ./cmd/tourctl stats -content content
go run ./cmd/tourctl check -content content -pvtr /path/to/pinned/pvtr
cd web && npm test && npm run build
```

`stats` is the bite-size check: a step over the manifest's `max-step-words`
also gets a warning from `validate`.

- [ ] Frontmatter is complete and the date is today's real check.
- [ ] Every command in the step was actually run.
- [ ] Terminal output is trimmed but not invented.
- [ ] The quiz has exactly one correct answer and an explanation.
- [ ] Links resolve (local links are checked by `tourctl`).
- [ ] The step takes 2-8 minutes.
- [ ] The next step follows naturally.

## Common validator errors

| Message | Fix |
| --- | --- |
| `unclosed directive :::terminal` | Add the closing `:::` on its own line. |
| `unknown directive :::sandbox` | Use one of the four supported names, or add a renderer first. |
| `a quiz needs exactly one option marked with '+'` | Mark one option `+`, the rest `-`. |
| `a terminal needs at least one '$ command'` | Add a prompt line or remove the block. |
| `an exercise needs answer="..."` | Add the expected answer to the directive header. |
| `duplicate step id` | Rename `id` in one of the files. |
| `frontmatter is missing last-verified` | Add `last-verified: YYYY-MM-DD`. |
| `local link target ... does not exist` | Fix the relative path or remove the link. |
| `last verified ..., more than N days ago` | Re-verify the step and bump the date. |

## Reviewing a step

A reviewer reads for:

1. **Accuracy**: would this command work on the pinned release?
2. **Load**: is there exactly one new idea?
3. **Sequence**: does it need something the previous step did not teach?
4. **Evidence**: is the terminal output useful, or just long?
5. **Check**: does the quiz/checkpoint test the idea rather than trivia?
6. **Tone**: does it sound like a colleague at a terminal?

Two review rounds per step is the target from the mentorship brief. Use the
GitHub PR review, not a chat thread, so the reasoning stays with the content.
