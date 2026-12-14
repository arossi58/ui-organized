import { forwardRef, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { Carousel, Dialog, DialogContent, SectionHeader } from "@ui-organized/react";
import {
  blockGalleryListStyles,
  blockGalleryStyles,
  cx,
  galleryImageKey,
  galleryKeyIndex,
  returnGalleryFocus,
} from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { GalleryImage, GalleryProps } from "./Gallery.types.js";

/**
 * The picture itself. Lazy, so a long gallery loads as it is scrolled to; its
 * `width` and `height` hold its space until then.
 */
function Picture({ image, className }: { image: GalleryImage; className: string }) {
  return (
    <img
      className={className}
      src={image.src}
      alt={image.alt}
      width={image.width}
      height={image.height}
      loading="lazy"
      decoding="async"
    />
  );
}

/**
 * A grid of images, a masonry of them at their own heights, or a carousel,
 * under a heading, each with its caption.
 *
 * The images are a list, so a screen reader hears how many there are, and
 * each with a caption is a figure. With `lightbox`, each is a button that
 * opens a dialog holding every image in a carousel, at the one pressed. The
 * dialog is only rendered while open, and closing it puts focus on the button
 * of the image it closed on.
 */
export const Gallery = forwardRef<HTMLElement, GalleryProps>(function Gallery(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    images,
    variant = "grid",
    columns = 3,
    aspectRatio = "landscape",
    align = "center",
    lightbox = false,
    lightboxLabel = "Image viewer",
    label = "Gallery",
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;

  // The carousel's page, held here so the lightbox can leave it on the image
  // it closed on, and so only that slide's button is in the tab order.
  const [page, setPage] = useState(0);
  // The lightbox: whether it is open, the image it shows, the button that
  // opened it, and what had focus then (the button, or in Safari, which never
  // focuses a clicked button, whatever had it before).
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const opener = useRef(0);
  const focused = useRef<Element | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const cancelFocus = useRef<(() => void) | undefined>(undefined);
  useEffect(() => () => cancelFocus.current?.(), []);

  const count = images.length;
  const current = Math.min(index, count - 1);
  const showing = lightbox && open && count > 0;

  const openAt = (at: number, button: HTMLButtonElement) => {
    cancelFocus.current?.();
    opener.current = at;
    focused.current = button.ownerDocument.activeElement;
    setIndex(at);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    if (variant === "carousel") setPage(current);
    const target = buttons.current[current];
    if (target) {
      cancelFocus.current = returnGalleryFocus(target, [
        buttons.current[opener.current],
        focused.current,
      ]);
    }
  };

  // The arrows move from anywhere in the dialog. A key the carousel's own
  // parts have already handled (its dots, or its track once focused) is
  // marked handled, and left alone here.
  const onViewerKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.defaultPrevented) return;
    const dir = getComputedStyle(event.currentTarget).direction === "rtl" ? "rtl" : "ltr";
    const next = galleryKeyIndex(event, current, count, dir);
    if (next == null) return;
    event.preventDefault();
    setIndex(next);
  };

  const figure = (image: GalleryImage, at: number) => (
    <figure className="block-gallery__figure">
      {lightbox ? (
        <button
          ref={(el) => {
            buttons.current[at] = el;
          }}
          type="button"
          className="block-gallery__open"
          aria-haspopup="dialog"
          // A slide out of view is hidden from screen readers, so its button
          // leaves the tab order too.
          tabIndex={variant === "carousel" && at !== page ? -1 : undefined}
          onClick={(event) => openAt(at, event.currentTarget)}
        >
          <Picture image={image} className="block-gallery__image" />
        </button>
      ) : (
        <Picture image={image} className="block-gallery__image" />
      )}
      {image.caption != null && (
        <figcaption className="block-gallery__caption text-default-body-small">
          {image.caption}
        </figcaption>
      )}
    </figure>
  );

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockGalleryStyles({ variant, align, aspectRatio }), className)}
    >
      <div className="block-gallery__layout">
        {hasTitle && (
          <SectionHeader
            size="lg"
            align={align}
            eyebrow={eyebrow}
            title={<span id={titleId}>{title}</span>}
            description={description}
            actions={actions}
            headingLevel={headingLevel}
          />
        )}
        {variant === "carousel" ? (
          <Carousel
            className="block-gallery__carousel"
            label={label}
            page={page}
            onPageChange={setPage}
            slides={images.map((image, at) => ({
              id: galleryImageKey(image),
              content: figure(image, at),
            }))}
          />
        ) : (
          <ul className={blockGalleryListStyles({ variant, columns })}>
            {images.map((image, at) => (
              <li key={galleryImageKey(image)} className="block-gallery__item">
                {figure(image, at)}
              </li>
            ))}
          </ul>
        )}
      </div>
      {showing && (
        <Dialog
          open
          onOpenChange={(next) => {
            if (!next) close();
          }}
        >
          <DialogContent
            size="lg"
            className="block-gallery__lightbox"
            aria-label={lightboxLabel}
            onKeyDown={onViewerKeyDown}
          >
            <Carousel
              className="block-gallery__viewer"
              page={current}
              onPageChange={setIndex}
              slides={images.map((image) => ({
                id: galleryImageKey(image),
                content: (
                  <figure className="block-gallery__view">
                    <Picture image={image} className="block-gallery__view-image" />
                    {image.caption != null && (
                      <figcaption className="block-gallery__view-caption text-default-body-medium">
                        {image.caption}
                      </figcaption>
                    )}
                  </figure>
                ),
              }))}
            />
          </DialogContent>
        </Dialog>
      )}
    </Section>
  );
});
