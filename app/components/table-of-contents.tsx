// A compact in-page table of contents, rendered near the top of a post.
// Shows h2/h3 only, and only when there are at least two of them — short
// posts get nothing. Ids come from the build-time heading extraction, so the
// #anchors match rehype-slug's.
export function TableOfContents({
  headings,
}: {
  headings: { depth: number; text: string; id: string }[];
}) {
  const items = headings.filter((h) => h.depth === 2 || h.depth === 3);
  if (items.length < 2) return null;

  // The opening of a post has no heading of its own, so it was unreachable from the contents —
  // conspicuous once a post grows updates, because the original piece was the one thing you
  // couldn't jump back to.
  const withIntro = [{ depth: 2, text: "The original post", id: "" }, ...items];

  return (
    <nav className="post-toc" aria-label="Table of contents">
      <p className="post-toc-title">Contents</p>
      <ol>
        {withIntro.map((h) => (
          <li
            key={h.id || "top"}
            className={h.depth === 3 ? "post-toc-sub" : undefined}
          >
            {/* An empty id means the top of the page rather than an anchor. */}
            <a href={h.id ? `#${h.id}` : "#"}>{h.text}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
