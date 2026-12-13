# Security

This is a static prototype: no server, no accounts, no cookies, no secrets.
Progress is kept in the browser's `localStorage`.

## Reporting

Please do not open a public issue for a vulnerability. Report it privately
through GitHub's private vulnerability reporting on the repository, or contact
the maintainers listed in the project metadata. Include the affected page,
browser, steps to reproduce, and impact.

## What matters here

- **Content is executable advice.** A malicious or careless command in a step is
  a real risk: readers copy it. Review commands for destructive flags, secrets,
  and surprise network calls.
- **No tokens in content.** Examples use placeholders or environment variables.
- **No remote HTML.** The Markdown renderer disables raw HTML. Keep it that way.
- **No third-party scripts.** The app has no analytics, fonts, or scripts from
  another origin.
- **Embeds.** Use `sandbox="allow-scripts allow-same-origin"` when embedding; the
  app needs storage for progress.

The terminal in the web app is a recording. It does not execute anything, and
it must never be presented as a live environment.
