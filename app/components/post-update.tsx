/**
 * A dated update to an already-published post.
 *
 * Posts accrete: the Jarlid post has two updates, written weeks apart, and before this they were
 * each formatted differently and neither appeared in the table of contents. This gives them one
 * shape across every post.
 *
 * It renders a real `<h2>` with a stable id, which is what makes it show up in the TOC — see the
 * `<PostUpdate` branch in `extractHeadings`, which is taught to recognise this component so the
 * build-time heading list matches what the page actually renders.
 *
 * Usage:
 *   <PostUpdate date="2026-08-03" />
 *   ...the update's content, as ordinary markdown...
 */

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/**
 * Format `YYYY-MM-DD` as `3 August 2026`.
 *
 * Deliberately not `toLocaleDateString`: that renders differently on the server and in the
 * browser (and between visitors' locales), which is a hydration mismatch on a prerendered site.
 */
export function formatUpdateDate(date: string): string {
  const [year, month, day] = date.split("-").map(Number);
  if (!year || !month || !day) return date;
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** The id used for both the anchor and the TOC entry. Must match `extractHeadings`. */
export function updateId(date: string): string {
  return `update-${date}`;
}

export function PostUpdate({
  date,
  title,
}: {
  /** ISO `YYYY-MM-DD`. */
  date: string;
  /** Optional subject, e.g. "it's a real client now". */
  title?: string;
}) {
  return (
    <h2 id={updateId(date)} className="post-update">
      <span className="post-update-label">Update</span>
      <time dateTime={date}>{formatUpdateDate(date)}</time>
      {title && <span className="post-update-title">{title}</span>}
    </h2>
  );
}
