# ssg-base update: bring the blog up to the current template

## Goal

Bring arbitraryshit.com up to date with ssg-base (github.com/cinderblock/ssg-base,
master `c1faa1f`, plus `18c40d7`, still local, which drops the immutable
`/assets/*` rule), adopting what fits and keeping the MDX post pipeline and the
blog's own setup intact. Requested by Cameron on 2026-12-10 (via an
orchestrating T3 thread). Covers three template changes:

- template modernisation (`ssg-base/plans/template-modernization.md`),
- image optimisation (`ssg-base/plans/image-optimisation.md`),
- hosting on Workers static assets (`ssg-base/plans/workers-static-assets.md`).

## Environment

- Worktree `C:\Users\camer\.t3\worktrees\arbitraryshit.com\ssg-base-update-fbd7d608e29f37c4`,
  branch `ssg-base-update`, from local `master` `0f8fa0b` (5 commits ahead of
  `origin/master`; left as they are).
- Template checkout (read-only): `C:\Users\camer\git\Personal Projects\ssg-base`.
- Ops repo (read-only): `C:\Users\camer\git\Personal Projects\ops`. The site's
  entry is `cloudflare/config/isozilla/arbitraryshit.yaml` (not under
  `projects/`).
- The repo is **public**: nothing business-related goes in it (nothing here is).
- Checks: `bun run fmt:check`, `bun run typecheck`, `bun run build`,
  `bun run test` (Playwright: chromium, firefox, webkit, and the new `hosting`
  project). Heavy runs go through `srmctl`.

## Rules for this branch

- Don't change Cloudflare, the ops repo, ssg-base, or the live site.
- Ask before pushing: pushing `master` deploys the live site.
- Merging must not break the live (Pages) deploy before the cutover.

## How the site deploys today (2026-12-10)

- **Cloudflare Pages, git-connected.** Ops declares a `pages:` block on
  `arbitraryshit.com` (project `arbitraryshit-com`, repo
  `cinderblock/arbitraryshit.com`, branch `master`, `bun run build`, output
  `build/client`); ops sync emits the project, its custom domain, and a proxied
  apex CNAME to `arbitraryshit-com.pages.dev`. `www: redirect`,
  `web_analytics: true` (zone-level auto-install, not tied to Pages).
- GitHub Actions runs CI only (`ci.yml`), plus the daily
  `refresh-github-stats.yml`, whose commits trigger a Pages rebuild.
- Live behaviour, checked read-only with curl: `/nonexistent-page` answers
  **200** (the SPA fallback: a soft 404); `/posts/jarlid` 308-redirects to
  `/posts/jarlid/`; Pages adds `Link` preload headers and
  `Access-Control-Allow-Origin: *`; `/build-info.json` names the deployed
  commit (`ffc3ac2b`, built 2026-12-10 00:05Z).
- The ops uptime worker watches the site (`workers/uptime/src/config.ts`: an
  HTTPS check, and the deploy-drift check that compares `/build-info.json`
  with `master`'s HEAD). Neither depends on Pages.

## Decisions: adopt, adapt, skip

### Template modernisation

- **Real 404 — adopted, adapted.** The blog's `prerender()` is an explicit
  list (posts, tags, archive), so `"/404"` is appended to it rather than using
  the template's `getStaticPaths()`. Same `buildEnd` move to
  `build/client/404.html`. Pages serves a top-level `404.html` with a 404
  status too, so this fixes the soft 404 on Pages as soon as it merges, before
  any hosting change.
- **`scripts/check-build.ts` — adopted.** Runs right after `react-router build`
  (before the feed, sitemap, OG, and build-info scripts), so a bad build fails
  fast. The blog's own `verify-feeds.ts` stays last in the chain.
- **CI checks only — adopted (already the case), updated.** `ci.yml` already
  deployed nothing. Adopted from the template: `actions/checkout@v7`, the
  Playwright report as an artifact on failure, and the `hosting` project.
  `refresh-github-stats.yml` also moves to `checkout@v7`.
- **oxfmt — adopted (already the case).** 0.57 → 0.82. Same config.
- **Current dependency versions — adopted.** Everything to latest stable,
  including TypeScript 7.0 (native compiler) and satori 0.64; no source
  changes needed. `vite.config.ts` now imports its plugin with a `.ts`
  extension (Vite warned that its native config loader will need it), with
  `allowImportingTsExtensions` in `tsconfig.json`.
- **`.gitattributes` `* text=auto eol=lf` — adopted, adapted.** The blog's file
  deliberately checked out CRLF on Windows. But oxfmt only writes LF and has
  no `"auto"` setting (its schema: `"auto"` is not supported), so a fresh
  Windows checkout failed `fmt:check` on 66 of 67 files before any change.
  The blog's binary entries stay (plus `*.avif`).
- **Icons, theme colour, `app/site.ts`/`pageMeta()`, `bun run icons` —
  skipped.** The blog has its own: light/dark SVG favicons, per-post OG cards
  from satori (`scripts/generate-og.tsx`), and its own meta per route.
- **Scripts resolving paths from `import.meta.url` — skipped.** The blog's
  `posts-fs.ts` is deliberately cwd-relative (route loaders run it from the
  bundled server build).
- **`resolve.tsconfigPaths` — skipped.** The blog uses relative imports
  throughout (a recorded gotcha in `arbitraryshit-blog.md`); nothing needs the
  `~/*` alias.
- **Dev server port — changed from the template's 5173 to 5317**
  (`strictPort`; `db8c61f`). Every ssg-base site uses 5173, and Playwright's
  local `reuseExistingServer` reuses whatever listens there, so with sibling
  sites' tests running on this machine (a dozen were queued in srmctl), this
  site's tests could pass or fail against another site.

### Image optimisation

- **vite-imagetools `?picture` preset — adopted as is** (widths 640–2560,
  AVIF + WebP + fallback).
- **`<Picture>` — adopted** as `app/components/picture.tsx` (the blog names
  component files in kebab-case), plus **an MDX equivalent**:
  `app/components/post-picture.tsx` wraps it with `sizes` defaulting to the post
  column (`(min-width: 800px) 736px, calc(100vw - 4rem)`), and
  `mdx-components.ts` exposes it to every post as `<Picture>`, with no import
  (like `<AiGenerated>`). A post writes
  `import shot from "./shot.png?picture"` and `<Picture src={shot} alt="…" />`.
- **Build checks — adopted as is** (the image half of `check-build.ts` is
  byte-identical to the template's). Verified against the pre-change build: it
  flagged all three post screenshots (no width/height, not optimised) and the
  post template's SVG (no width/height).
- **Posts converted:** Jarlid's screenshot and PlugSight's two screenshots
  (mechanical markup edits, no content change). None gets `priority`: none is
  clearly the top-of-page image once the title, repo card, and contents box
  render. The post template documents the new way, shows a raster example
  (`example-photo.png`, 1280×480, rendered from `example.svg` with sharp), and
  gives its SVG `width`/`height`.
- **Markdown images (`![…](./x.png)`) — not converted to `<Picture>`
  automatically.** A rehype plugin could rewrite them, but it adds a
  dependency and a second way to write images; the build check already fails
  on them (they were already broken: Vite doesn't process them, as the Jarlid
  rename found). Revisit if writing JSX for images gets annoying.
- **Global `img` CSS — skipped.** `.post-body img` already has
  `max-width: 100%; height: auto`, which is what `width`/`height` need.

### Hosting on Workers static assets

- **`wrangler.jsonc` — adopted**, `name: "arbitraryshit-com"` (the Pages
  project's name, so the ops naming stays the same), `compatibility_date`
  2026-12-10, `not_found_handling: "404-page"`, `html_handling:
  "drop-trailing-slash"`, `workers_dev: false`, `preview_urls: true`,
  `previews: {}`. Preview port **4317**, not the template's 4173: other
  sessions previewing sibling sites hold 4173, and Windows let two `workerd`
  processes listen on it at once, so requests reached the wrong site.
- **`public/_headers` — adopted, adapted.** The template's security headers,
  plus `Access-Control-Allow-Origin: *` on the
  feeds: Pages sends that on every file, Workers static assets on none, and
  web-based feed readers need it. HSTS stays without `includeSubDomains`
  (`leds.` is GitHub Pages, `test.` proxies elsewhere). No `script-src`
  (React Router's inline scripts, the Web Analytics beacon). No
  `immutable` `/assets/*` rule, following template `18c40d7`: a `_headers`
  rule also covers a missing asset's 404, which a page can hit right after a
  deploy, and the browser would keep it for a year.
- **`public/_redirects` — kept.** Workers static assets reads the same file.
- **`bun run preview` → `wrangler dev`, `bun run deploy` — adopted.**
- **`hosting` Playwright project — adopted, extended** with the blog's own
  cases (the Jarlid rename redirects, trailing-slash handling, feeds, and
  `build-info.json`).
- **`scripts/generate-build-info.ts`** reads `WORKERS_CI_COMMIT_SHA` /
  `WORKERS_CI_BRANCH` (Workers Builds) before `CF_PAGES_*`, so the
  deploy-drift monitor keeps working after the cutover.
- **README Deployment — adopted, adapted** to say the site is on Pages until
  the cutover.

## Why merging is safe before the cutover

- **Pages ignores `wrangler.jsonc`.** Pages reads a Wrangler file only when it
  has `pages_build_output_dir`; without it, Pages logs a warning and uses its
  dashboard (here, ops) settings
  (https://developers.cloudflare.com/pages/functions/wrangler-configuration/).
- **Pages honours the same `_headers` and `_redirects` files**, so headers and
  redirects are the same before and after the cutover.
- **Pages already serves `404.html` with a 404 status**, so the real 404
  starts working on merge.
- **Build tools:** Pages' v3 image defaults to Bun 1.4.x since 2026-10, which
  reads this `bun.lock`; sharp (vite-imagetools) ships prebuilt Linux
  binaries.
- **Behaviour changes on merge, all intended:** unknown paths answer 404
  instead of the SPA fallback with 200; the new security headers. Headers in
  `_headers` replace what Pages would send by default, so the feeds' CORS
  header isn't doubled.

## Cutover to Workers (done 2026-12-25)

Same shape as tomsawyerlabs.com's move (ops `fc4d2ef1`, 2026-11-20), but with
the Worker provisioned and checked first, since there's no pre-launch
hostname to test on. Each ops step is a separate, per-change approval, and
runs through the ops pre-push dry run. Nothing below has been applied.

### Step 0: merge this branch

Push `master` with this branch merged (asks first: it deploys through Pages).
Check the live site afterwards: `/build-info.json` names the new commit,
`/nonexistent-page` answers 404, and the new headers are present.

### Step 1 (ops): provision the Worker; the apex stays on Pages

`cloudflare/config/isozilla/arbitraryshit.yaml`:

```diff
@@ -23,6 +23,16 @@
   email:
     cameron: cameron@tacklind.com

+# The arbitraryshit-com Worker (Workers static assets), built and deployed by
+# Workers Builds from github.com/cinderblock/arbitraryshit.com. Provisioned
+# ahead of the cutover so Workers Builds can be connected and a deploy checked
+# on its Preview URL; arbitraryshit.com stays on the Pages project until the
+# next change moves it here.
+- worker:
+    name: arbitraryshit-com
+    external: true
+    provision: true
+
 - domain: leds.arbitraryshit.com
   proxy:
     cinderblock.github.io: Test domain for new awesomeledlist.com
```

A standalone object-form `worker:` entry (as in `clients/contemplarium.yaml`);
the workers handler honours `provision` without a domain, so sync creates the
empty Worker and attaches no hostname. Sync shows one create, no deletes.

### Step 2 (ops): connect Workers Builds

**Replaces the dashboard steps below (2026-12-25).** Ops config can now make
the Git connection, with a `builds:` block on the Worker (ops
`cloudflare/README.md`, "Workers Builds"). The table's values are in the
block, `repo_id: 1289554527`. Applied 2026-12-25 as ops `90005007`: 1 create,
0 updates, 0 deletes. Read back from the Builds API, every production and
preview setting matches the block.
Step 3's diff must carry the `builds:` block along to the domain's `worker:`.

The dashboard version, kept for the values:

1. Repository access: https://github.com/settings/installations, then
   **Configure** on Cloudflare Workers and Pages. `cinderblock/arbitraryshit.com`
   has been on the selected list since 2026-08-04 (the Pages outage); confirm
   it still is.
2. Open
   https://dash.cloudflare.com/c5987fbfdbb396ef3121459c26125cc0/workers/services/view/arbitraryshit-com/production/settings,
   then **Build**, then **Connect**:

   | Setting                                        | Value                                                                                |
   | ---------------------------------------------- | ------------------------------------------------------------------------------------ |
   | Git account                                    | `cinderblock`                                                                        |
   | Repository                                     | `arbitraryshit.com`                                                                  |
   | Production branch                              | `master`                                                                             |
   | Disable builds                                 | off                                                                                  |
   | Build command                                  | `bun run build`                                                                      |
   | Deploy command                                 | `bunx wrangler deploy`                                                               |
   | Previews Base tab: Builds for Preview branches | on                                                                                   |
   | Previews Base tab: Preview command             | `bunx wrangler preview`                                                              |
   | Advanced: Path (root directory)                | `/`                                                                                  |
   | Advanced: API token (dropdown)                 | `Workers Builds - 2026-09-23 01:27` (the existing one), unless a newer one is listed |
   | Advanced: Variables                            | none                                                                                 |
   | Advanced: Build caching                        | on                                                                                   |

   No `BUN_VERSION`: the build image defaults to Bun 1.4.x. Set the Previews
   Base settings before any other branch is pushed: a branch's Preview copies
   them on its first build and keeps them.

3. Push a commit to `master` (connecting doesn't build). Until step 3, each
   push builds twice: Pages (live) and the Worker (not routed yet). Check the
   build with `bun builds arbitraryshit-com` (ops `cloudflare/`), and the
   deployed version on its Preview URL (`preview_urls: true`): 200 on `/`, 404
   on an unknown path, `/build-info.json` naming the commit, the headers.

### Step 3 (ops): move the apex to the Worker; tombstone the Pages project

```diff
@@ -1,14 +1,16 @@
 # arbitraryshit.com

 - domain: arbitraryshit.com
-  # Static blog: CF Pages builds from GitHub on push to master.
-  # Pages emits the proxied apex CNAME -> arbitraryshit-com.pages.dev,
-  # which replaces the old hyper.media apex cname (commented below).
-  pages:
-    repo: cinderblock/arbitraryshit.com
-    production_branch: master
-    build_command: bun run build
-    build_output_dir: build/client
+  # Static blog (github.com/cinderblock/arbitraryshit.com), served by the
+  # arbitraryshit-com Worker (Workers static assets) since <cutover date>.
+  # Workers Builds builds and deploys it from master; ops provisions the empty
+  # worker and attaches the hostname. Replaces the arbitraryshit-com Pages
+  # project, whose apex CNAME had replaced the old hyper.media apex cname
+  # (commented below).
+  worker:
+    name: arbitraryshit-com
+    external: true
+    provision: true
   # cname:
   #   cinderblock.hyper.media:
   #     ttl: 60
@@ -23,15 +25,10 @@
   email:
     cameron: cameron@tacklind.com

-# The arbitraryshit-com Worker (Workers static assets), built and deployed by
-# Workers Builds from github.com/cinderblock/arbitraryshit.com. Provisioned
-# ahead of the cutover so Workers Builds can be connected and a deploy checked
-# on its Preview URL; arbitraryshit.com stays on the Pages project until the
-# next change moves it here.
-- worker:
-    name: arbitraryshit-com
-    external: true
-    provision: true
+# The blog's old Pages project, replaced by the arbitraryshit-com Worker above.
+# Drop this entry once it's gone.
+- delete:
+    pages-project: [arbitraryshit-com]

 - domain: leds.arbitraryshit.com
   proxy:
```

- The dry run lists the deletes (the apex CNAME to `pages.dev`, the Pages
  custom domain, the tombstoned project); the pre-push hook needs
  `ALLOW_DELETES=1 git push` once they're read. Sync applies deletes before
  creates, so the apex has no record for the seconds between removing the
  Pages CNAME and attaching the Worker's custom domain.
- The tombstone goes in this same change, as for tomsawyerlabs.com: an
  undeclared Pages project is a held delete, which fails `sync-verify`. It
  also removes the easy rollback. Rolling back means reverting this ops
  change, which recreates a fresh Pages project that builds on the next push.
- `www: redirect`, `web_analytics: true` (zone-level), email routing, and the
  uptime worker's checks don't change.
- Once the project is gone, drop the `- delete:` entry (a separate change).

### Step 4: check the live site

`/` 200 with the `_headers` headers; `/nonexistent-page` 404; `/posts/jarlid/`
307 to `/posts/jarlid` (Pages redirected the other way, 308); the
`/posts/pandora-desktop` redirects 301; feeds with
`Access-Control-Allow-Origin: *`; `/build-info.json` matches `master`; the Web
Analytics beacon in the HTML; `www.` still redirects. The deploy-drift monitor
stays quiet.

### Pages features this gives up

- Pages adds `Link: <…>; rel=modulepreload` headers (Early Hints) from each
  page's HTML. Workers static assets doesn't; the same preloads are still in
  each page's `<head>`, so the loss is small.
- Pages sent `no-store` on 404s and `Access-Control-Allow-Origin: *` on every
  page. The Worker sends `max-age=0, must-revalidate` on 404s and CORS only on
  the feeds, as `_headers` says.
- Worker Previews are an open beta (2026-11); Pages' branch previews weren't.
  Drafts stay the blog's staging mechanism either way.

## Findings / gotchas

- A fresh worktree (CRLF checkout) failed `fmt:check` on every file; see the
  `.gitattributes` decision.
- The apitorrent draft (`0f8fa0b`, unpushed on master) had its outline in an
  MDX `{/* */}` comment, which oxfmt rewrites into invalid syntax, so master's
  `fmt:check` (and CI) failed. Moved into YAML frontmatter comments, the
  blog's convention (`bd52095`).
- `tests/features.spec.ts` "is absent on a post with no headings" used Jarlid,
  which gained headings in `13efbf7`; it failed in every browser. Now uses
  Building This Site (`830620f`).

- Verified with `wrangler dev` (port 4317): `/` 200 with every `_headers`
  header; `/nonexistent-page`, `/posts/nonexistent-post` 404 with the
  not-found page; `/posts/jarlid/` 307 to `/posts/jarlid`; all three
  `/posts/pandora-desktop` forms 301 to `/posts/jarlid`; `/index.html` 307 to
  `/`; `/404.html` 307 to `/404` (200); `/_headers` and `/_redirects` 404;
  feeds `application/xml` / `application/json` with
  `Access-Control-Allow-Origin: *`; `/build-info.json` 200 JSON; every response,
  hashed assets included, `public, max-age=0, must-revalidate` with an ETag
  (304 on revalidation; the missing-asset 404 isn't immutable). `wrangler deploy --dry-run` reads the
  build's 151 files and reports no bindings.
- Port contention: the first `wrangler dev` probe on 4173 answered 404 for
  real pages. `netstat` showed two `workerd` listeners on 0.0.0.0:4173, ours
  and hyparhuts.org's ssg-base-update thread's; requests reached theirs.
  Hence the site-specific ports (4317 preview, 5317 dev).
- Image sizes: Jarlid's screenshot (1080×783 PNG, 640 kB) builds to AVIF of
  12–20 kB per width; the `<img>` fallback stays PNG.

- Ops pushes for this came from a sibling worktree off `origin/master`
  (`~/.t3/worktrees/ops/arbitraryshit-worker`): the shared ops `master` held
  another thread's unpushed change. Its pre-push dry run needs the
  token env loaded by Bun (`bun --env-file=…/cloudflare/.env.local`); sourcing
  the file in `sh` strips quotes and fails with `Handler 'server' failed …
  JSON Parse error: Expected '}'`.
- GitHub app access for step 2 is confirmed: the Cloudflare Workers and Pages
  app ran a check on `ae8dc78` (2026-12-17).

## Progress

- [x] Compare the site with the template; read ops config and the live site.
- [x] `.gitattributes` LF (`1076840`).
- [x] apitorrent draft fmt fix (`bd52095`).
- [x] Dependencies to latest (`fc9b5f0`), stale TOC test (`830620f`).
- [x] Real 404 + `check-build.ts` (`3010c54`).
- [x] Images: vite-imagetools, `<Picture>` in MDX, posts, checks, tests
      (`225b4a4`).
- [x] Dev server on its own port (`db8c61f`).
- [x] Hosting: `wrangler.jsonc`, `_headers`, preview, hosting tests, README
      (`a118f25`); CI updates (`a6db7ea`).
- [x] Checks: `fmt:check`, `typecheck`, `build` (check-build passes on 18
      pages; feeds verified), and Playwright **120/120** (chromium, firefox,
      webkit, hosting), all through srmctl.
- [x] Template `18c40d7`: no immutable `/assets/*`; asset revalidation test
      (304, missing asset's 404 not immutable); hosting tests 9/9.
- [x] Merge approved (2026-12-10): `origin/master` (daily stats refreshes)
      merged into the branch cleanly; fmt, typecheck, build pass. Local
      `master` not moved: the main checkout has uncommitted `bun.lock` and
      `data/github-stats.json` edits.
- [x] Pushed `29257b9` to `origin/master` 2026-12-10 3:33 PM PST (23:33Z);
      CI green; Pages live with that commit (`build-info.json`). Live checks:
      unknown path 404 with the not-found page, security headers, feed CORS,
      `<picture>` with AVIF on Jarlid, missing asset 404 `no-store`.
- [x] Cutover step 1: ops `d6787964` pushed 2026-12-17 (approved). Dry run and
      CI: 1 create, 0 updates, 0 deletes; `Created worker: arbitraryshit-com`;
      sync-verify clean. The apex is still on Pages.
- [x] Cutover step 2: ops `90005007` pushed 2026-12-25 (approved). CI and
      sync-verify clean; connection read back and correct.
- [x] First Worker build: `e266b37` pushed 2026-12-25 (approved); Workers
      Builds, Pages, and CI all green. On the Worker's version URL: all 17
      sitemap pages are byte-identical to the live site, real 404s, the
      `_headers` headers, feed CORS, the old-slug redirects 301, and the
      Jarlid post's images load.
- [x] Step 3: ops `671c0f8a` pushed 2026-12-25 (approved, deletes included).
      The first CI run moved the domain but failed to delete the Pages project
      (8000028, "you must first delete all custom domains": sync deletes the
      project before its domain, already in ops `ISSUES.md`). Re-running the
      failed jobs deleted it; sync-verify clean.
- [x] Step 4: live site checked on the Worker: 17 pages and 33 assets, 404,
      headers, feeds, old redirects, `www`, analytics beacon. No outage seen.
- [x] Pages wording and `CF_PAGES_*` removed from the docs, comments, and
      `generate-build-info.ts`.
- [x] HTTP redirects to HTTPS again (Pages did it itself; Workers doesn't):
      ops `3acfdd3d`, `ssl: always_use_https: true` on the zone, pushed
      2026-12-25 (approved). `http://` answers 301 to `https://`. The finished
      `- delete:` entry is dropped too.
- [x] Docs cleanup pushed as `573eaaf` (approved), the first deploy through
      Workers Builds alone.

## Open questions

1. ~~Merge and push?~~ Answered: yes; pushed `29257b9` 2026-12-10.
2. ~~Start the Workers cutover?~~ Answered: yes (2026-12-16); step 1 applied
   2026-12-17, step 3 approved and applied 2026-12-25.

## Follow-ups at merge time

- The `arbitraryshit-post` skill (`~/.claude/skills/arbitraryshit-post/SKILL.md`,
  "Images") still says `import img from "./pic.png"` + `<img>`. After this
  merges, that fails the build: it should say `?picture` + `<Picture>`.
  Done after the push: home-config `0cf6fbe`.
