import { Picture, type PictureProps } from "./picture";

/**
 * How wide an image in a post body is shown: the 800px container minus its
 * 2rem padding on each side, or the viewport minus that padding when narrower.
 * Images narrower than the column are shown at their own width, and their
 * srcset never goes past it.
 */
export const POST_COLUMN_SIZES = "(min-width: 800px) 736px, calc(100vw - 4rem)";

/**
 * <Picture> as posts use it (`<Picture src={shot} alt="…" />` in MDX, no
 * import): `sizes` defaults to the post column.
 */
export function PostPicture({
  sizes = POST_COLUMN_SIZES,
  ...props
}: PictureProps) {
  return <Picture sizes={sizes} {...props} />;
}
