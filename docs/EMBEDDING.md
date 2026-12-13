# Embedding and hosting

The tour is a static site: `web/dist` after `npm run build`. There is no server,
no API key, and no cookie.

## Build for a subpath

```bash
cd web
TOUR_BASE=/tour/ npm run build
```

`base` is passed to Vite, so assets resolve under `/tour/`. Hash routes
(`#/step/...`) continue to work without a rewrite rule.

To build from a content directory outside this repository:

```bash
TOUR_CONTENT_DIR=/path/to/tour-content npm run build
```

## Host it

- **GitHub Pages**: publish `web/dist` from a workflow, set `TOUR_BASE` to the
  repository path.
- **Vercel**: import the repository and set the project Root Directory to
  `web`. `web/vercel.json` defines the install command, build command, and
  `dist` output, so no dashboard overrides are needed.
- **Netlify/Cloudflare Pages**: build command `cd web && npm ci && npm run
  build`, publish directory `web/dist`.
- **Docs site**: copy `web/dist` into the site's static assets and link to it.
- **Local**: `cd web && npm run preview`.

## Embed in the docs

```html
<iframe
  src="https://example.org/tour/?embed=1#/step/mental-model"
  title="Tour of Privateer"
  loading="lazy"
  style="width:100%;height:80vh;border:0"
  sandbox="allow-scripts allow-same-origin"
></iframe>
```

`?embed=1` hides the top bar and sidebar. The footer stays small. Terminals,
quizzes, keyboard navigation, and deep links still work.

Notes:

- `allow-scripts allow-same-origin` is needed for the app and `localStorage`.
  Omit `allow-same-origin` if the embedded page should not share storage with
  the host; progress then lives in an opaque origin and may not persist.
- Progress is stored per origin. An embed on `docs.example.org` and the
  standalone tour on `tour.example.org` do not share progress.
- The iframe has no server-side secrets to expose. Do not add any.
- `postMessage` integration (host-controlled navigation or completion events)
  is not implemented; the hash route is the current contract.

## Deep links

| URL | Shows |
| --- | --- |
| `#/` | Overview |
| `#/step/mental-model` | A specific step |
| `?embed=1#/step/write-a-step` | A specific step without chrome |

Step ids are stable; see `docs/CONTENT-LIFECYCLE.md`.

## Printing and offline

The app is a single page with a hash router, so printing one step works, but
there is no print stylesheet yet. A PWA/offline build is a future option: the
content is already a static JSON module, so a service worker would only need to
cache the shell and assets.
