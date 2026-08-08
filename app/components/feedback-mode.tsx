/**
 * Dev-only feedback mode: click a block (or select text) and leave a note about it.
 *
 * Notes go to a gitignored `feedback.local.md` at the repo root via `/dev/feedback`, so they are
 * easy to read and edit and can never reach a commit.
 *
 * Only mounted under `import.meta.env.DEV` (see root.tsx), so none of this exists in a production
 * bundle.
 *
 * The styles live here as a `<style>` element rather than an imported .css file on purpose: a
 * static CSS import is a side effect Vite cannot tree-shake, so the rules shipped in the
 * production stylesheet even though the component itself was dropped. Inline, they are part of
 * the component and disappear with it. Verified against a clean `bun run build`.
 */
import { useCallback, useEffect, useRef, useState } from "react";

/** Elements worth attaching a note to. A click anywhere resolves to the nearest of these. */
const TARGETS =
  "p, li, h1, h2, h3, h4, h5, h6, blockquote, pre, figure, img, table, dd, dt";

/** Quote enough to identify the spot, not so much that the file becomes a copy of the post. */
const MAX_QUOTE = 400;

interface Draft {
  section: string;
  quote: string;
  element: string;
  /** Viewport position of the click, for placing the composer. */
  x: number;
  y: number;
}

/** A short, readable description of an element: `p.intro`, `h2#why`, `pre`. */
function describe(el: Element): string {
  const id = el.id ? `#${el.id}` : "";
  // Only the first class: the rest is usually framework noise and hurts readability.
  const cls = el.classList.length ? `.${el.classList[0]}` : "";
  return `${el.tagName.toLowerCase()}${id}${cls}`;
}

/** Nearest heading at or above the element, so a note says which section it belongs to. */
function sectionOf(el: Element): string {
  if (/^H[1-6]$/.test(el.tagName)) return el.textContent?.trim() ?? "";
  let node: Element | null = el;
  while (node) {
    let prev: Element | null = node.previousElementSibling;
    while (prev) {
      if (/^H[1-6]$/.test(prev.tagName)) return prev.textContent?.trim() ?? "";
      prev = prev.previousElementSibling;
    }
    node = node.parentElement;
  }
  return "";
}

/**
 * An event target as an Element, or null.
 *
 * `e.target` is not always an Element — a mouseup can land on `document` — and calling `.closest`
 * on one of those throws inside the listener, which silently kills the whole interaction. Found
 * by dispatching a synthetic mouseup on `document` while testing.
 */
function asElement(target: EventTarget | null): Element | null {
  return target instanceof Element ? target : null;
}

function truncate(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > MAX_QUOTE ? `${clean.slice(0, MAX_QUOTE)}…` : clean;
}

const CSS = `
.fb-toggle {
  position: fixed;
  right: 16px;
  bottom: 16px;
  z-index: 2147483000;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  background: rgba(20, 20, 24, 0.85);
  color: #eee;
  font: inherit;
  font-size: 0.8rem;
  cursor: pointer;
  backdrop-filter: blur(10px);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35);
}
.fb-toggle:hover {
  border-color: rgba(255, 255, 255, 0.45);
}
.fb-toggle.on {
  background: #b4531f;
  border-color: #e2793c;
  color: #fff;
}

.fb-hint,
.fb-status {
  position: fixed;
  right: 16px;
  bottom: 60px;
  z-index: 2147483000;
  max-width: 320px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(20, 20, 24, 0.9);
  color: #ddd;
  font-size: 0.76rem;
  line-height: 1.4;
  backdrop-filter: blur(10px);
}
.fb-status {
  bottom: 60px;
  border-left: 3px solid #e2793c;
}

/* Make it unmistakable which block a click will attach to. */
body.fb-active {
  cursor: crosshair;
}
.fb-hover {
  outline: 2px solid #e2793c !important;
  outline-offset: 3px;
  border-radius: 2px;
  background: rgba(226, 121, 60, 0.08);
}

.fb-pill {
  position: fixed;
  z-index: 2147483001;
  padding: 5px 11px;
  border-radius: 999px;
  border: 1px solid #e2793c;
  background: #b4531f;
  color: #fff;
  font: inherit;
  font-size: 0.74rem;
  cursor: pointer;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4);
}

.fb-composer {
  position: fixed;
  z-index: 2147483001;
  width: 360px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 10px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: rgba(18, 18, 22, 0.96);
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(14px);
  cursor: auto;
}

.fb-target {
  display: flex;
  gap: 8px;
  align-items: baseline;
  font-size: 0.72rem;
  color: #9aa;
}
.fb-target code {
  color: #e2793c;
  font-size: 0.72rem;
}
.fb-section {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* The quoted text is reference material, not the point — keep it visually quiet and bounded so a
   long paragraph can't push the input off screen. */
.fb-quote {
  max-height: 84px;
  overflow-y: auto;
  padding: 6px 8px;
  border-left: 2px solid rgba(226, 121, 60, 0.5);
  background: rgba(255, 255, 255, 0.04);
  border-radius: 4px;
  font-size: 0.74rem;
  line-height: 1.45;
  color: #bbb;
}

.fb-composer textarea {
  min-height: 76px;
  resize: vertical;
  padding: 8px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.16);
  background: rgba(0, 0, 0, 0.35);
  color: #eee;
  font: inherit;
  font-size: 0.82rem;
}
.fb-composer textarea:focus {
  outline: none;
  border-color: #e2793c;
}

.fb-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
.fb-actions button {
  padding: 6px 12px;
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.18);
  background: transparent;
  color: #ccc;
  font: inherit;
  font-size: 0.78rem;
  cursor: pointer;
}
.fb-actions button:disabled {
  opacity: 0.45;
  cursor: default;
}
.fb-actions .fb-save {
  background: #b4531f;
  border-color: #e2793c;
  color: #fff;
}
`;

export function FeedbackMode() {
  const [active, setActive] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  /** Offered next to a text selection; clicking it opens the composer. */
  const [pill, setPill] = useState<Draft | null>(null);
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const close = useCallback(() => {
    setDraft(null);
    setPill(null);
    setComment("");
  }, []);

  // Highlight the block under the cursor so it's obvious what a click will attach to.
  useEffect(() => {
    if (!active || draft) return;

    let marked: Element | null = null;
    const mark = (el: Element | null) => {
      if (marked === el) return;
      marked?.classList.remove("fb-hover");
      el?.classList.add("fb-hover");
      marked = el;
    };

    const onMove = (e: MouseEvent) => {
      const el = asElement(e.target)?.closest(TARGETS) ?? null;
      mark(el?.closest(".fb-ui") ? null : el);
    };
    document.addEventListener("mousemove", onMove);
    return () => {
      document.removeEventListener("mousemove", onMove);
      mark(null);
    };
  }, [active, draft]);

  // Selecting text offers a note on the spot — no toggle required.
  //
  // This is the main way in. Requiring "turn the mode on, then click" meant selecting a sentence
  // did nothing at all, which is the opposite of what the tool is for. An unobtrusive pill next
  // to the selection stays out of the way when you were only copying something.
  useEffect(() => {
    const onUp = (e: MouseEvent) => {
      if (asElement(e.target)?.closest(".fb-ui")) return;

      // The browser finalises the selection after mouseup, so read it on the next tick.
      setTimeout(() => {
        const sel = window.getSelection();
        const text = sel?.toString() ?? "";
        if (!sel || sel.isCollapsed || !text.trim()) {
          setPill(null);
          return;
        }

        const range = sel.getRangeAt(0);
        const rect = range.getBoundingClientRect();
        // Anchor to whichever element actually contains the selection.
        const node = range.commonAncestorContainer;
        const el =
          (node.nodeType === Node.ELEMENT_NODE
            ? (node as Element)
            : node.parentElement
          )?.closest(TARGETS) ??
          node.parentElement ??
          document.body;

        setPill({
          section: sectionOf(el),
          quote: truncate(text),
          element: describe(el),
          x: Math.max(8, rect.right - 40),
          y: rect.bottom + window.scrollY - window.scrollY,
        });
      }, 0);
    };

    document.addEventListener("mouseup", onUp);
    return () => document.removeEventListener("mouseup", onUp);
  }, []);

  // In feedback mode a click anywhere attaches a note to that block. Suppression stays attached
  // even while the composer is open, so a stray click on a link can't navigate away and lose a
  // half-typed note.
  useEffect(() => {
    if (!active) return;

    const onClick = (e: MouseEvent) => {
      const target = asElement(e.target);
      if (target?.closest(".fb-ui")) return; // our own chrome

      e.preventDefault();
      e.stopPropagation();
      if (draft) return;

      // A selection is a more precise reference than the whole block, so prefer it.
      const selection = window.getSelection()?.toString() ?? "";
      const el = target?.closest(TARGETS) ?? target ?? document.body;

      setPill(null);
      setDraft({
        section: sectionOf(el),
        quote: truncate(selection || el.textContent || ""),
        element: describe(el),
        x: e.clientX,
        y: e.clientY,
      });
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [active, draft]);

  useEffect(() => {
    if (draft) inputRef.current?.focus();
  }, [draft]);

  // Escape backs out one level at a time: composer first, then the mode itself.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (draft) close();
      else if (active) setActive(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, draft, close]);

  useEffect(() => {
    document.body.classList.toggle("fb-active", active);
    return () => document.body.classList.remove("fb-active");
  }, [active]);

  async function save() {
    if (!draft || !comment.trim() || saving) return;
    setSaving(true);
    try {
      const response = await fetch("/dev/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          path: window.location.pathname,
          section: draft.section,
          quote: draft.quote,
          element: draft.element,
          comment,
        }),
      });
      if (!response.ok) throw new Error(await response.text());
      setStatus("saved to feedback.local.md");
      close();
    } catch (error) {
      // Keep the draft on failure — losing a typed note to a fetch error would be maddening.
      setStatus(`could not save: ${error}`);
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!status) return;
    const timer = setTimeout(() => setStatus(null), 4000);
    return () => clearTimeout(timer);
  }, [status]);

  return (
    <>
      <style>{CSS}</style>
      <button
        type="button"
        className={`fb-ui fb-toggle${active ? " on" : ""}`}
        onClick={() => {
          setActive((v) => !v);
          close();
        }}
      >
        {active ? "Feedback: on" : "Feedback"}
      </button>

      {active && !draft && (
        <div className="fb-ui fb-hint">
          Click any paragraph to attach a note. Esc to exit.
        </div>
      )}

      {pill && !draft && (
        <button
          type="button"
          className="fb-ui fb-pill"
          style={{
            left: Math.min(pill.x, window.innerWidth - 130),
            top: Math.min(pill.y + 6, window.innerHeight - 44),
          }}
          onClick={() => {
            setDraft(pill);
            setPill(null);
          }}
        >
          Add note
        </button>
      )}

      {draft && (
        <div
          className="fb-ui fb-composer"
          style={{
            // Keep the composer on screen when clicking near an edge.
            left: Math.min(draft.x, window.innerWidth - 380),
            top: Math.min(draft.y + 12, window.innerHeight - 240),
          }}
        >
          <div className="fb-target">
            <code>{draft.element}</code>
            {draft.section && (
              <span className="fb-section">{draft.section}</span>
            )}
          </div>
          {draft.quote && <div className="fb-quote">{draft.quote}</div>}
          <textarea
            ref={inputRef}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="What should change here?"
            onKeyDown={(e) => {
              // Enter saves; Shift+Enter for a second line.
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void save();
              }
            }}
          />
          <div className="fb-actions">
            <button type="button" onClick={close} disabled={saving}>
              Cancel
            </button>
            <button
              type="button"
              className="fb-save"
              onClick={() => void save()}
              disabled={saving || !comment.trim()}
            >
              {saving ? "Saving…" : "Save note"}
            </button>
          </div>
        </div>
      )}

      {status && <div className="fb-ui fb-status">{status}</div>}
    </>
  );
}
