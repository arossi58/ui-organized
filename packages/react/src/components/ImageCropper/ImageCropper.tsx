import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ImageCropper as ArkImageCropper } from "@ark-ui/react";
import { clsx } from "clsx";
import { imageCropperStyles } from "@ui-organized/core";
import {
  createZoomRounder,
  roundZoom,
  trackImageCropperFit,
} from "@ui-organized/core/image-cropper";
import type { ImageCropperProps } from "./ImageCropper.types.js";
import "@ui-organized/core/components/ImageCropper/ImageCropper.css";

/** Every corner and edge, in the order zag names them. */
const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function ImageCropper({
  src,
  alt = "",
  label,
  helperText,
  initialCrop,
  aspectRatio,
  cropShape = "rectangle",
  onCropChange,
  zoom,
  defaultZoom,
  onZoomChange,
  minZoom,
  maxZoom,
  showGrid = true,
  fixedCropArea,
  size = "md",
  className,
}: ImageCropperProps) {
  // The viewport takes the picture's shape, written as the picture loads and
  // before zag measures it (see core's trackImageCropperFit). A layout effect,
  // so the listener is in place before the image can have loaded; again for
  // each picture, whose root is a new element.
  const root = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(
    () => (root.current ? trackImageCropperFit(root.current) : undefined),
    [src],
  );

  // Every change goes through it, reported or not, so it knows the last zoom.
  const [roundZoomChange] = useState(() => createZoomRounder(zoom ?? defaultZoom ?? 1));
  // Where the zoom is, so the next picture's machine starts there.
  const zoomNow = useRef(zoom ?? defaultZoom ?? 1);

  return (
    <ArkImageCropper.Root
      // A new picture gets a new machine, starting at the zoom the last one
      // ended at (core's imageCropper.ts says why).
      key={src}
      ref={root}
      className={clsx(imageCropperStyles({ size, cropShape }), className)}
      initialCrop={initialCrop}
      aspectRatio={aspectRatio}
      cropShape={cropShape}
      onCropChange={onCropChange && ((details) => onCropChange(details.crop))}
      zoom={zoom}
      defaultZoom={zoomNow.current}
      onZoomChange={(details) => {
        zoomNow.current = roundZoom(details.zoom);
        const next = roundZoomChange(details.zoom);
        if (next !== undefined) onZoomChange?.(next);
      }}
      minZoom={minZoom}
      maxZoom={maxZoom}
      fixedCropArea={fixedCropArea}
    >
      {label && <span className="field__label">{label}</span>}

      <ArkImageCropper.Viewport className="image-cropper__viewport">
        <ArkImageCropper.Image src={src} alt={alt} className="image-cropper__image" />
        <ArkImageCropper.Selection className="image-cropper__selection">
          {showGrid && (
            <>
              <ArkImageCropper.Grid axis="horizontal" className="image-cropper__grid" />
              <ArkImageCropper.Grid axis="vertical" className="image-cropper__grid" />
            </>
          )}
          {/* Handles are rendered even when `fixedCropArea` is set — zag disables
              them rather than removing them, so the box keeps its shape. */}
          {HANDLES.map((position) => (
            <ArkImageCropper.Handle
              key={position}
              position={position}
              className={`image-cropper__handle image-cropper__handle--${position}`}
            />
          ))}
        </ArkImageCropper.Selection>
      </ArkImageCropper.Viewport>

      {helperText && <span className="field__description">{helperText}</span>}
    </ArkImageCropper.Root>
  );
}
