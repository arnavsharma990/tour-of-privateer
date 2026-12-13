# Roadmap

The mentoring brief is 12 weeks, ~175 hours, with the first evaluation on
**Feb 26**. This roadmap maps the prototype to that plan. Week numbers are
relative to a mid-January start; the Feb 26 evaluation is the fixed anchor.

## Where the prototype is today

Done in this repository:

- Content format, parser, and renderer for four directive types.
- Two tracks, sixteen steps, quizzes, checkpoints, scripted terminals.
- Official Privateer mark, minimalist layout, command palette, progress,
  themes, keyboard shortcuts, deep links, embed mode.
- Go content harness: load, validate (including word budget), stats, version
  drift, command extraction and checks against a binary.
- Reference plugin with an embedded catalog and passing step tests.
- Optional devcontainer lab with a local HTTP target and exercises.
- Design, architecture, authoring, lifecycle and embedding docs.
- CI skeleton for Go, web, content, and command checks.

Not done:

- Usability testing with newcomers.
- Hosted deployment.
- Container/Codespace path.
- Full output verification.
- Maintainer guide and the community presentation.

## Weeks 1-2: Be a user

**Goal:** feel the friction, not the architecture.

- Install `pvtr` on a clean machine; keep every error.
- Run `openssf/github-repo` against a real repo; read the result file.
- Make a first contribution: a docs fix or a small plugin issue.
- Write a friction log: install, auth, config vars, result reading.
- Interview 2-3 newcomers (or watch them), if the mentors can introduce them.

**Exit:** a ranked list of where people stop, and a first PR.

## Weeks 3-4: Idiomatic plugins

**Goal:** build one plugin end to end before teaching it.

- Generate from a real catalog; keep the generated tree.
- Implement at least two non-trivial steps with tests.
- Run it locally through `pvtr install --local`.
- Publish a dev coordinate or a dry run; record what blocked.
- Write the idiom list: what the generator does, what it leaves to you, what
  the SDK enforces, and what the docs assume.

**Exit:** `examples/demo-plugin` (or a richer successor) and a nine-item idiom
checklist reviewed by a mentor.

## Weeks 5-6: Design

**Goal:** an approved outline of both tracks with sample steps by Feb 26.

- Decide the bite-size budget per step and per track.
- Choose the interactivity tiers; prototype the scripted terminal if needed.
- Outline every step with title, one-line outcome, and the check.
- Write 3-4 sample steps in full, one from each track plus one tricky one.
- Two review rounds with mentors; incorporate both.
- Freeze ids and the navigation model.

**Deliverable:** `docs/DESIGN.md` plus a reviewed outline. This is the first
evaluation.

## Weeks 7-8: Content complete

**Goal:** every step written and checked against current releases.

- Write the remaining steps.
- Run every command on the pinned release.
- Trim every terminal recording.
- Add the quiz/checkpoint for each step.
- Two review rounds per step.
- Run `tourctl validate` and `tourctl check` in CI.

**Exit:** no TODOs in `content/`; all steps green; pins and dates real.

## Weeks 9-11: Build and test

**Goal:** the tour is pleasant to use and survives real people.

- Finish the UI: navigation, progress, search, embed, mobile.
- Add the polish that earns trust: copy buttons, focus states, reduced motion,
  error recovery.
- Test with 3-5 people new to Privateer, think-aloud, one hour each.
- Fix the top friction points; do not add features during the test.
- Add accessibility checks (keyboard-only pass, screen reader spot check).
- Wire deployment for a preview URL.

**Exit:** a moderated test report, a prioritized fix list, and a deployed
preview.

## Week 12: Publish

**Goal:** launch and explain it.

- Deploy the tour to a stable URL and embed it in the docs.
- Write the maintainer guide: how to add a step, bump a pin, and review a PR.
- Announce in the Privateer and OpenSSF channels.
- Prepare the late-April presentation: problem, design decisions, demo,
  evidence from testing, what is next.
- Final evaluation and handoff.

## Milestones

| Milestone | Week | Evidence |
| --- | --- | --- |
| M0 Friction log + first PR | 2 | issues, notes |
| M1 Idiom checklist | 4 | `docs/DESIGN.md`, plugin |
| M2 Design approved | 6 | outline + sample steps, two reviews |
| M3 Content complete | 8 | all steps, CI green |
| M4 Usable build | 11 | deployed preview, test report |
| M5 Public launch | 12 | live URL, maintainer guide, talk |

## Success criteria

- A newcomer can go from zero to a plugin run in under 15 minutes.
- A developer can generate, modify, test, and locally install a plugin using
  only the tour.
- The content passes the command check against the pinned release.
- At least three external testers complete track 1 without a guide.
- The maintainer guide lets someone else add a step without the original
  author.

## Risks to the schedule

| Risk | Response |
| --- | --- |
| Plugin APIs move mid-authoring | pin, batch the bump, re-run the check |
| Hosted plugin run needs secrets | keep the sandbox out of v1 |
| Content sprawls | enforce 2-8 minutes and one idea |
| Testers are hard to schedule | book them in week 9, not week 11 |
| The UI eats the content budget | content complete before polish |

## What is deliberately deferred

- Hosted sandbox.
- A plugin-maintenance step for `search`, `verify`, `outdated` and `uninstall`
  once a pvtr release ships them (they are on `main`, not in the pinned release).
- Translations.
- Video.
- Certificates or badges.
- A CLI `tour` subcommand, though the AST is ready for one.
