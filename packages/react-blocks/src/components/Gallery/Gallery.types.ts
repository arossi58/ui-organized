import type { ReactElement, ReactNode } from "react";
import type {
  BlockGalleryAspectRatio,
  BlockGalleryColumns,
  BlockGalleryImageData,
  BlockGalleryVariant,
} from "@ui-organized/blocks-core";
import type { BlockAlign, BlockHeadingProps, BlockSectionProps } from "../../types.js";

/** One image in a Gallery. */
export interface GalleryImage extends Omit<BlockGalleryImageData, "caption"> {
  /** A line under the image, shown in the gallery and in the lightbox. */
  caption?: ReactNode;
}

export interface GalleryProps extends BlockSectionProps, BlockHeadingProps {
  /**
   * The images, in order. Each needs `alt` text unless it is decoration, and
   * always with `lightbox`, where the alt names the button that opens it.
   * Give each its `width` and `height`, so the page holds its space while it
   * loads: the images load lazily, as they near the screen.
   */
  images: GalleryImage[];
  /**
   * `grid` sets the images in equal cells, cropped to `aspectRatio`.
   * `masonry` sets them in columns, each at its own height. `carousel` shows
   * one at a time, cropped to `aspectRatio`, with buttons and dots to move
   * between them. Defaults to `grid`.
   */
  variant?: BlockGalleryVariant;
  /**
   * The columns of a grid or masonry at its widest: two at first, three from
   * md, and four from lg when set. Defaults to 3.
   */
  columns?: BlockGalleryColumns;
  /**
   * The shape a grid or carousel crops each image to: 1:1 (`square`), 4:3
   * (`landscape`) or 3:4 (`portrait`). Masonry keeps each image's own shape.
   * Defaults to `landscape`.
   */
  aspectRatio?: BlockGalleryAspectRatio;
  /** Whether the heading centres or starts at the edge. Defaults to `center`. */
  align?: BlockAlign;
  /**
   * Makes each image a button that opens it large in a dialog, with every
   * image a slide in a carousel that the arrow keys move through. Closing it
   * puts focus on the button of the image it closed on. Defaults to false.
   */
  lightbox?: boolean;
  /** What a screen reader calls the lightbox's dialog. Defaults to "Image viewer". */
  lightboxLabel?: string;
  /** What a screen reader calls a `carousel` Gallery's carousel. Defaults to "Gallery". */
  label?: string;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
