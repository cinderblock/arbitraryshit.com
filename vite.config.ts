import mdx from "@mdx-js/rollup";
import { reactRouter } from "@react-router/dev/vite";
import rehypeShiki from "@shikijs/rehype";
import rehypeSlug from "rehype-slug";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import { defineConfig } from "vite";
import { imagetools } from "vite-imagetools";
import { feedbackSink } from "./plugins/feedback-sink.ts";

// Widths built for an image imported with `?picture`. Widths larger than the
// source are clamped to it, so a small image yields fewer files.
const PICTURE_WIDTHS = [640, 960, 1280, 1920, 2560];

export default defineConfig({
  plugins: [
    // `import shot from "./shot.png?picture"` builds AVIF, WebP, and a fallback
    // (PNG for PNG sources, JPEG otherwise) at each width, with hashed file
    // names, for the <Picture> component. Directives in the import override
    // these (e.g. `?w=400;800&picture`). Other image imports are untouched.
    imagetools({
      defaultDirectives: async (url, metadata) => {
        if (!url.searchParams.has("picture")) return new URLSearchParams();
        const fallback = (await metadata()).format === "png" ? "png" : "jpg";
        return new URLSearchParams({
          w: PICTURE_WIDTHS.join(";"),
          format: `avif;webp;${fallback}`,
          as: "picture",
        });
      },
    }),
    mdx({
      remarkPlugins: [remarkFrontmatter, remarkGfm],
      rehypePlugins: [
        rehypeSlug,
        [
          rehypeShiki,
          {
            themes: {
              light: "github-light",
              dark: "github-dark",
            },
          },
        ],
      ],
    }),
    reactRouter(),
    // Dev-only: receives in-page feedback notes. `apply: "serve"` keeps it out of builds.
    feedbackSink(),
  ],
  server: {
    // Not Vite's default 5173: every site made from ssg-base uses that, and
    // Playwright reuses whatever already listens on its port, so tests could
    // silently run against another site's dev server. strictPort fails
    // instead of moving to the next free port.
    port: 5317,
    strictPort: true,
    host: "0.0.0.0",
    allowedHosts: ["noook", "noook.tsl"],
  },
});
