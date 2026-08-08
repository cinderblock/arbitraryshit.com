/**
 * Dev-server sink for in-page feedback notes.
 *
 * This is Vite middleware rather than a React Router route on purpose: the site builds with
 * `ssr: false` and is fully prerendered, so there is **no server in production** for a route
 * action to live on — the build rejects `action`/`loader` exports outright. Middleware with
 * `apply: "serve"` cannot exist in a production build by construction, which is a stronger
 * guarantee than remembering to guard a route.
 *
 * Notes append to a gitignored markdown file at the repo root: easy for a human to edit, easy for
 * an agent to read, impossible to commit by accident.
 */
import { appendFile } from "node:fs/promises";
import type { Plugin } from "vite";

const ROUTE = "/dev/feedback";
const FILE = "feedback.local.md";

/** Enough to identify a spot, not so much that the file becomes a copy of the post. */
const MAX_QUOTE = 400;

interface FeedbackNote {
  path: string;
  section: string;
  quote: string;
  element: string;
  comment: string;
}

/**
 * Wrap quoted text in a fence long enough to contain it.
 *
 * A quote containing ``` would otherwise break out of the block and corrupt every later entry in
 * the file — and quoting code samples is exactly what this gets used for.
 */
function fence(text: string): string {
  const longest = Math.max(
    0,
    ...[...text.matchAll(/`+/g)].map((m) => m[0].length),
  );
  const ticks = "`".repeat(Math.max(3, longest + 1));
  return `${ticks}\n${text}\n${ticks}`;
}

function render(note: FeedbackNote, when: string): string {
  const quote = note.quote.replace(/\s+/g, " ").trim().slice(0, MAX_QUOTE);
  const lines = [
    `## ${note.path}${note.section ? ` — ${note.section}` : ""}`,
    "",
    `- **when:** ${when}`,
    `- **element:** \`${note.element}\``,
  ];
  if (quote) lines.push("", "referenced text:", "", fence(quote));
  lines.push("", note.comment.trim(), "", "---", "");
  return lines.join("\n");
}

export function feedbackSink(): Plugin {
  return {
    name: "feedback-sink",
    // Dev server only. Never part of `vite build`.
    apply: "serve",
    configureServer(server) {
      server.middlewares.use(ROUTE, async (req, res) => {
        if (req.method !== "POST") {
          res.statusCode = 405;
          res.end("POST only");
          return;
        }

        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const note = JSON.parse(
            Buffer.concat(chunks).toString("utf8"),
          ) as FeedbackNote;

          if (!note?.comment?.trim()) {
            res.statusCode = 400;
            res.end("comment is required");
            return;
          }

          const when = new Date().toISOString().replace("T", " ").slice(0, 19);
          await appendFile(FILE, render(note, when), "utf8");

          // Echo to the terminal too: notes are usually left while the dev server is in view,
          // and it confirms the write without opening the file.
          server.config.logger.info(
            `[feedback] ${note.path} — ${note.comment.trim()}`,
          );

          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ ok: true, file: FILE }));
        } catch (error) {
          res.statusCode = 500;
          res.end(String(error));
        }
      });
    },
  };
}
