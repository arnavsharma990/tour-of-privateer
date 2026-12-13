# Keeping the tour current

The tour is documentation with a build. It goes stale the same way docs do,
except that a stale command fails in public. This is the maintenance contract.

## What is pinned

`content/tour.yaml`:

```yaml
versions:
  pvtr: v0.25.0      # CLI commands and terminal recordings
  sdk: v1.36.0       # plugin APIs, generator output, publish flow
  go: "1.27"         # plugin prerequisites
stale-after-days: 180
```

A step may add `verified-against` when it depends on a different release, but
the default is the manifest.

## Three layers of freshness

1. **Pins** make drift visible. The footer shows what the reader is looking at.
2. **Dates** make neglect visible. `tourctl validate` warns after
   `stale-after-days`.
3. **Executable checks** make removal visible. `tourctl check` fails when a
   `pvtr` subcommand in the content no longer exists in the pinned binary.

What the checks cannot see: changed output, changed flags, changed config keys,
or a plugin that still exists but behaves differently. That is the reviewer's
job.

### Worked example

While this prototype was being built, `tourctl check` against `v0.25.0`
rejected `pvtr search`, `pvtr verify`, `pvtr outdated`, and `pvtr uninstall`.
They exist on `main`, but not in the release a user installs. The content was
rewritten to the `v0.25.0` command surface. That is the intended behavior: the
tour teaches what someone can run today, and it gains a maintenance step when a
release ships the new commands.

## When pvtr or the SDK releases

Triage in this order:

- [ ] Run `tourctl versions -content content` to see whether the pins are behind.
- [ ] Read the release notes for **removed or renamed** commands, flags, config
      keys, and exported SDK identifiers.
- [ ] Bump the pin in `tour.yaml` only after the review, not before.
- [ ] Build the pinned binary and run `tourctl check`.
- [ ] Run the first track against a real plugin install.
- [ ] Run `examples/demo-plugin` tests and a local install.
- [ ] Re-read every step that names a version, command, or output shape.
- [ ] Update `last-verified` on steps you actually re-ran.
- [ ] If terminal output changed materially, update the recording and trim it.

A patch release with no user-visible change still needs the command check. A
minor release is a full content review.

## Terminal recordings

Record on a clean machine with a neutral prompt, then trim:

- Keep the command and the line that proves the point.
- Drop timestamps, full paths with a username, and unrelated log lines.
- Keep errors verbatim. A cleaned-up error is worse than no error.
- Never invent output to match the prose. If the output no longer teaches the
  idea, change the command or the prose.

Use `$ ` as the prompt in content. The renderer owns the styling.

## Staleness and review cadence

- **Per PR**: `tourctl validate` and the web build.
- **Per release**: the triage list above.
- **Quarterly**: a content review even with no release. Open the oldest five
  steps by `last-verified`, run them, or mark them explicitly as unverified.
- **Before a workshop or conference**: a full pass on the machine and network
  the room will use.

`stale-after-days: 180` is a warning, not a failure. A step can be old and
correct; the date starts the conversation, it does not end it.

## Ownership

The tour is a community artifact. The maintainers of the privateer-sdk and
pvtr repos are the source of truth for behavior; the tour maintainers own the
pins, the scripts, and the prose. When a release changes behavior, the release
owner should open a tour issue with the release notes link. The tour's CI is the
backstop, not the first line of defense.

## Content versioning

Step ids are stable. If a step is removed, its id may be reused only after a
major content version, because saved progress and deep links refer to it. The
manifest's `schema` covers the content format; the app's storage key includes a
version suffix (`tour-of-privateer/progress/v1`) so a breaking change can start
clean instead of misapplying old state.
