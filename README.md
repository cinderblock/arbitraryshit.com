# ArbitraryShit.com

Random little projects, arbitrarily documented. A fully static blog with a
bespoke stack — no off-the-shelf SSG.

## Stack

- **React 19** + **React Router 8** — SPA mode (`ssr: false`) with every route
  prerendered to static HTML at build time
- **MDX** — posts are `.mdx` files with YAML frontmatter; shiki highlights
  code at build time (zero client JS for highlighting)
- **Vite 8** — build tool and dev server
- **Bun** — package manager and runtime
- **Playwright** — end-to-end tests
- **oxfmt** + **lefthook** — formatting and pre-commit hooks
- **vite-imagetools** (sharp) — images converted to AVIF and WebP at several
  widths at build time, shown with `<Picture>`
- **Cloudflare** — git-connected build + hosting (push to `master` deploys;
  GitHub Actions runs CI only): Pages today, moving to Workers static assets
  (see [Deployment](#deployment))

## Writing a post

Create a folder under `app/posts/` — the folder name is the URL slug:

```
app/posts/my-cool-thing/
  index.mdx     — required; the post
  photo.jpg     — images live next to the words (shown with <Picture>)
  widget.tsx    — interactive React components, imported by the MDX
```

`index.mdx` starts with frontmatter:

```mdx
---
title: "My Cool Thing"
date: "2026-07-11"
description: "One-liner shown on the home page and in the RSS feed."
tags:
  - hardware
  - web
---

Words. Markdown. Code blocks get highlighted automatically.
```

- **Images**: photos and screenshots are imported with `?picture` and shown
  with `<Picture>` (available in every post's MDX, no import):

  ```mdx
  import photo from "./photo.jpg?picture";

  <Picture src={photo} alt="…" />
  ```

  See [Images](#images). An SVG is a plain `<img src={diagram} … />` with
  `width` and `height`.

- **Interactive elements**: export a component from a `.tsx` file in the post
  folder, import it in the MDX, drop it in the prose. It hydrates client-side.
- **AI-first content**: wrap it in `<AiGenerated>` (available in every post's
  MDX, no import) so it's visibly — but quietly — marked (tint, accent edge,
  italic prose, small "AI" mark).
- **Drafts**: add `draft: true` to the frontmatter. Drafts are listed in dev
  (with a badge); in production they're unlisted — off the home page and
  feed, `noindex` for crawlers — but still built, so the URL works as a
  shareable preview.
- **Permalinks**: the post lives at `https://arbitraryshit.com/posts/<folder-name>`
  as prerendered HTML with a canonical tag; headings get anchor ids, so
  `/posts/my-cool-thing#some-section` deep-links work too.
- **Repo card**: add `github: owner/repo` to show a standardized GitHub card
  under the title — latest release/tag, stars, open issues, open PRs,
  contributors, and last-activity date. Pin the commit you wrote against to
  also get a "N commits since" drift line:

  ```yaml
  github:
    repo: owner/repo
    commit: <git -C <project> rev-parse HEAD>
  ```

- **Linking posts**: `builds-on: [other-slug]` for directional dependencies
  (tools built on other tools) — renders "Builds on …" under the title and a
  "Built on by …" backlink on the other post. `related: [other-slug]` for
  non-directional links, also symmetric. Inline markdown links to
  `/posts/<slug>` work anywhere in the body. Typo'd slugs fail the build.
- **Tags**: add `tags: [...]` to show topic chips on the home list and post
  header, each linking to a prerendered `/tags/<tag>` index of matching posts.

`app/posts/post-template/` is a permanent draft you can copy to start a post.

Commit, push to `master`, and Cloudflare builds and deploys it.

You get these automatically, no frontmatter needed:

- **Reading time** — an estimate ("N min read") beside each post's date, from
  a build-time word count of the prose.
- **Table of contents** — a "Contents" box on any post with two or more
  headings; its anchors match the headings' ids.
- **Prev/next navigation** — older/newer neighbor cards at the foot of a post.
- **Archive** — `/archive` lists every post grouped by year (linked in the
  footer).
- **Social cards** — a 1200×630 Open Graph image is generated per post (and a
  site default) at build time and referenced from each page's `og:image`.

## Images

Raster images (photos, screenshots) are converted at build time by
[vite-imagetools](https://github.com/JonasKruckenberg/imagetools) and sharp,
from ssg-base:

- **Formats**: AVIF, WebP, and a fallback (PNG for a PNG source, JPEG
  otherwise), each at widths of 640, 960, 1280, 1920, and 2560 pixels, never
  wider than the source. Files are named by content hash in `/assets/`, and
  metadata (EXIF, GPS) is removed.
- **Markup**: `<Picture>` (`app/components/picture.tsx`) renders a `<picture>`
  with a `<source>` per format and an `<img>` with the source's `width` and
  `height`, so the page doesn't shift as it loads. In posts, `sizes` defaults
  to the post column (`app/components/post-picture.tsx`), so phones don't
  fetch a desktop file.
- **Loading**: lazy and async by default. `priority` loads an image right away
  at high priority (`fetchpriority="high"`); use it only for a large image
  near the top of a post.
- **Per image**: directives before `picture` override the preset, e.g.
  `./logo.png?w=200;400&picture`. `picture` must come last in the query for
  TypeScript to type it. The preset is in `vite.config.ts`.

`scripts/check-build.ts` fails the build if a page has an `<img>` without
`width` and `height`, or a raster image that isn't a `<Picture>` of a
`?picture` import. That includes Markdown `![…](./photo.png)` images, which
Vite doesn't process (they'd ship a broken `./photo.png` link). Converted
images are cached in `node_modules/.cache/imagetools`, so only new or changed
images slow the build.

## How posts are wired

Built to stay O(1) per page view as the blog grows — no bundle or page
downloads more because there are more posts:

- `scripts/posts-fs.ts` — single source of truth: enumerates
  `app/posts/*/index.mdx` and parses frontmatter via `node:fs`. Used by the
  prerender list in `react-router.config.ts`, the feed generator
  (`scripts/generate-feed.ts`), and route loaders (via
  `app/lib/posts.server.ts`).
- Route loaders run at **build time** (`ssr: false` + prerender), so post
  metadata ships as per-route `.data` files and prerendered HTML — never as
  JavaScript. The home route's loader carries the full list; each post
  route's loader carries only its own frontmatter.
- `app/lib/posts.ts` — client side: post bodies are only ever imported
  dynamically (`import.meta.glob`), so each post plus its interactive
  components is its own chunk, fetched only when that post is viewed.

## Feeds

Generated at build time by `scripts/generate-feed.ts`, capped to the 20
newest published posts (drafts excluded). Three formats, site-wide and again
scoped to every tag:

| Scope | RSS 2.0              | Atom 1.0             | JSON Feed 1.1         |
| ----- | -------------------- | -------------------- | --------------------- |
| Site  | `/feed.xml`          | `/atom.xml`          | `/feed.json`          |
| Tag   | `/tags/<t>/feed.xml` | `/tags/<t>/atom.xml` | `/tags/<t>/feed.json` |

Items carry their tags as categories. Every page advertises the site feeds
for reader autodiscovery; tag pages additionally advertise their own three
and show a visible RSS link.

`scripts/verify-feeds.ts` runs last in the build and fails it if a feed is
malformed, advertises a URL that wasn't generated, or a tag page is missing
its feed links.

## GitHub stats

`data/github-stats.json` is a committed snapshot of each referenced repo's
latest release/tag, stars, issues, PRs, contributors, last-push date, and
"commits ahead of each post's pinned sha". `.github/workflows/refresh-github-stats.yml`
refreshes it daily (and on demand via workflow_dispatch), committing only
when something changed — that commit triggers the Cloudflare rebuild
that bakes fresh numbers into the static pages. So the cards stay current
without any push to the blog. Run `bun run refresh:github` locally after
adding a repo to a post.

## Scripts

| Script              | Description                            |
| ------------------- | -------------------------------------- |
| `bun run dev`       | Start dev server                       |
| `bun run build`     | Build site + feeds + OG, and check it  |
| `bun run preview`   | Serve the build as Cloudflare does     |
| `bun run deploy`    | Deploy the build to the Worker by hand |
| `bun run test`      | Run Playwright tests                   |
| `bun run test:ui`   | Run tests with Playwright UI           |
| `bun run fmt`       | Format all files with oxfmt            |
| `bun run fmt:check` | Check formatting                       |
| `bun run typecheck` | Type check                             |

## Deployment

Cloudflare builds from this repo on every push to `master` (`bun run build`,
output `build/client`). The hosting, custom domain, and DNS are managed in the
ops repo (`cinderblock/ops`, `cloudflare/config/isozilla/arbitraryshit.yaml`)
— never changed by hand. The GitHub Actions workflow (`ci.yml`) only checks
the code (format, types, tests, and build) and deploys nothing.

**Today the site is a Cloudflare Pages project** (`arbitraryshit-com`). The
repo is ready to move to
[Workers static assets](https://developers.cloudflare.com/workers/static-assets/),
the template's hosting: an assets-only Worker (`wrangler.jsonc`, with no
Worker script) that serves `build/client`, built and deployed by **Workers
Builds**. The cutover needs ops changes and a Workers Builds connection; the
steps are in `plans/ssg-base-update.md`. Until then Pages ignores
`wrangler.jsonc` (it has no `pages_build_output_dir`), and reads the same
`_headers` and `_redirects` files.

`wrangler.jsonc` sets:

- `not_found_handling: "404-page"`: unknown paths get `404.html` with a 404
  status (below).
- `html_handling: "drop-trailing-slash"`: pages are served at React Router's
  URLs, without `.html` or a trailing slash (`/posts/x`, not `/posts/x/`), the
  same as each page's canonical link. (Pages redirects the other way.)
- `workers_dev: false` and `preview_urls: true`: production is served only on
  arbitraryshit.com, and branch Previews on `workers.dev` (marked `noindex`).
- `previews: {}`: Previews use the same settings as production.
  `wrangler preview` needs the block, even empty.

Drafts are still the staging mechanism: a Preview is only for checking a
branch before it merges.

### Unknown paths get a real 404

The not-found page (the `"*"` route) is prerendered to `build/client/404.html`,
which both Pages and Workers static assets serve with a 404 status for any path
that isn't a page or a file. Without it, unknown paths would get the SPA
fallback with a 200, which search engines treat as a soft 404.
`scripts/check-build.ts` runs right after `react-router build` and fails the
build if `404.html` is missing or isn't the not-found page (and on unoptimised
images; see [Images](#images)).

### Headers and redirects

`public/_headers` sets the response headers: security headers on every page,
and `Access-Control-Allow-Origin: *` on the feeds so web-based readers can
fetch them. Don't add a year-long `immutable` cache for `/assets/`: a
`_headers` rule also applies to the 404 for a missing file there, which a
page can hit just after a deploy, and the browser would keep that 404. The
default (`max-age=0, must-revalidate` with an ETag) costs one 304 per asset
per visit instead. Its `Content-Security-Policy` has no `script-src`,
because React Router writes inline scripts into each page.
`public/_redirects` holds the old post URLs; for a slug rename, redirect the
bare path, the trailing-slash form, and `/*`.

### Build info

`scripts/generate-build-info.ts` writes `/build-info.json` with the commit the
site was built from (`WORKERS_CI_COMMIT_SHA` on Workers Builds,
`CF_PAGES_COMMIT_SHA` on Pages, local git otherwise). The ops uptime worker
compares it with `master` hourly and alerts when deploys stall.

### Preview locally

Serve the build as Cloudflare does, with `wrangler.jsonc`, `_headers`, and
`_redirects`:

```sh
bun run build
bun run preview
```

It listens on port 4317 (set in `wrangler.jsonc`; not ssg-base's 4173, which
every site made from the template shares) on every interface. The
`hosting` Playwright project (`tests/hosting.spec.ts`) runs against it and
checks the 404 status, the headers, and the redirects. If the port fails with
"Address already in use" on Windows, Hyper-V may have reserved it (check with
`netsh int ipv4 show excludedportrange protocol=tcp`).

## Themes

The site ships ten built-in style variants (Editorial, Terminal, Brutalist,
Aurora, Blueprint, Synthwave, Swiss, Nord, Notebook, Ink) plus the Default
look, switchable from the header **Theme** picker. Each variant is one file in
`app/styles/themes/` — a set of `:root[data-theme="<id>"]` overrides (mostly
color variables plus a few decorative rules), inert until the attribute is set
on `<html>` by `app/components/theme-switcher.tsx`.

- **Adding/removing a theme is a file operation.** Drop `app/styles/themes/<id>.css`
  (rules targeting `:root[data-theme="<id>"]` — the filename _is_ the id) and it's
  bundled and listed in the picker automatically; delete the file to remove it.
  `app/styles/themes/index.ts` auto-discovers them with `import.meta.glob`, so
  there's no central list to edit. Themes list alphabetically; the label is the id
  capitalized.

- **First visit** picks a random variant (re-rolled each visit); choosing one
  in the picker saves it to `localStorage` for future visits.
- **`?theme=<id>`** deep-links a specific look (e.g. `?theme=nord`), overriding
  the saved/random choice — handy for sharing.
- The initial theme is applied by a tiny inline script in `<head>` (shares the
  theme list with the picker) so there's no flash before hydration.
- **Default** has a subtle mouse-reactive gradient (`GradientBackground`, ported
  from cameron.tacklind.com); each named theme paints its own background.

## Development tips

- Append `?light` to any URL during development to force light mode.
- Favicons adapt to light/dark mode (`public/favicon-*.svg`).
