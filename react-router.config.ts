import type { Config } from "@react-router/dev/config";
import { renameSync, rmdirSync } from "node:fs";
import { join } from "node:path";
import { tagSlug } from "./app/lib/tags";
import { readPostsFromFs } from "./scripts/posts-fs";

export default {
  ssr: false,
  async prerender() {
    // All posts, drafts included: with ssr:false, loaders only serve paths
    // in this list (and the build fails outright if the post route has a
    // loader but no paths). Drafts are prerendered as unlisted, noindexed
    // preview pages — hidden from the home page and feed, not from the URL.
    const posts = readPostsFromFs();
    // Tag pages only for tags on listed (non-draft) posts, so every tag page
    // has at least one visible post. (Keep drafts' tags overlapping published
    // ones if their chips should resolve.)
    const tagSlugs = [
      ...new Set(
        posts
          .filter((post) => !post.draft)
          .flatMap((post) => post.tags.map(tagSlug)),
      ),
    ];
    return [
      "/",
      "/archive",
      ...posts.map((post) => `/posts/${post.slug}`),
      ...tagSlugs.map((slug) => `/tags/${slug}`),
      // The not-found page (the "*" route), moved to /404.html below.
      "/404",
    ];
  },
  // The host answers unknown paths with /404.html and a 404 status
  // (Cloudflare Pages does by default; Workers static assets with
  // "not_found_handling" in wrangler.jsonc). Without it, every unknown path
  // is the SPA fallback with a 200: a soft 404.
  async buildEnd({ reactRouterConfig }) {
    const client = join(reactRouterConfig.buildDirectory, "client");
    renameSync(join(client, "404", "index.html"), join(client, "404.html"));
    rmdirSync(join(client, "404"));
  },
} satisfies Config;
