import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type MutableRefObject,
  type RefObject,
} from "react";
import { ImageCropper as ArkImageCropper, useImageCropperContext } from "@ark-ui/react";
import { clsx } from "clsx";
import { imageCropperStyles } from "@ui-organized/core";
import {
  createZoomRounder,
  readImageCropperArea,
  roundZoom,
  trackImageCropperArea,
  trackImageCropperFit,
  type ImageCropperAreaTracker,
} from "@ui-organized/core/image-cropper";
import type { CroppedImageOptions, ImageCropperProps } from "./ImageCropper.types.js";
import "@ui-organized/core/components/ImageCropper/ImageCropper.css";

/** Every corner and edge, in the order zag names them. */
const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Reports the area (#311) from below the Ark root, the only place its context
 * hook reaches. Renders nothing; when it reports is core's
 * `trackImageCropperArea`. Keyed with the root, so each picture gets its own.
 *
 * React renders a machine's change after the machine makes it, and zag reads
 * its state as last rendered, so every check waits for the event to finish and
 * then for a commit, which a render of this component forces. Forced at once,
 * from the window's capture listener, the render would run in that listener's
 * microtask, ahead of zag's own handling of the same key.
 */
function AreaReporter({
  root,
  zoom,
  echo,
  cropMoved,
  onAreaChange,
}: {
  root: RefObject<HTMLDivElement | null>;
  /** Filled in with the tracker's `cropMoved`, which the root's `onCropChange` calls. */
  cropMoved: MutableRefObject<() => void>;
  zoom: number | undefined;
  /** The zoom last reported to the page, which a controlled `zoom` hands back unchanged. */
  echo: MutableRefObject<number | undefined>;
  onAreaChange: ImageCropperProps["onAreaChange"];
}): null {
  const api = useImageCropperContext();
  const latest = useRef(api);
  latest.current = api;
  const report = useRef(onAreaChange);
  report.current = onAreaChange;

  const queue = useRef<(() => void)[]>([]);
  const [, wake] = useReducer((n: number) => n + 1, 0);
  useIsomorphicLayoutEffect(() => {
    for (const check of queue.current.splice(0)) check();
  });

  const tracker = useRef<ImageCropperAreaTracker | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const getCroppedImage = (options?: CroppedImageOptions) =>
      latest.current.getCroppedImage(options);
    const tracking = trackImageCropperArea(el, {
      read: () => readImageCropperArea(latest.current),
      report: (area) => report.current?.(area, getCroppedImage),
      defer(check) {
        setTimeout(() => {
          queue.current.push(check);
          wake();
        }, 0);
      },
    });
    tracker.current = tracking;
    cropMoved.current = tracking.cropMoved;
    return () => {
      tracking.stop();
      tracker.current = null;
      cropMoved.current = () => {};
    };
  }, [root, cropMoved]);

  // A zoom the page set. Not one it only handed back: that zoom was the
  // machine's own, already reported with whatever moved it.
  const mounted = useRef(false);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (zoom === undefined) return;
    if (roundZoom(zoom) === echo.current) {
      echo.current = undefined;
      return;
    }
    tracker.current?.changed();
  }, [zoom, echo]);

  return null;
}

export function ImageCropper({
  src,
  alt = "",
  label,
  helperText,
  initialCrop,
  aspectRatio,
  cropShape = "rectangle",
  onCropChange,
  onAreaChange,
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
  // The zoom last reported, so a controlled `zoom` handed back is told apart
  // from one the page chose (see AreaReporter).
  const echo = useRef<number | undefined>(undefined);
  // The machine lays the crop out a render after the picture loads.
  const cropMoved = useRef<() => void>(() => {});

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
      onCropChange={(details) => {
        cropMoved.current();
        onCropChange?.(details.crop);
      }}
      zoom={zoom}
      defaultZoom={zoomNow.current}
      onZoomChange={(details) => {
        zoomNow.current = roundZoom(details.zoom);
        const next = roundZoomChange(details.zoom);
        if (next === undefined) return;
        // Only a zoom the page has not got yet can come back as an echo.
        if (next !== zoom) echo.current = next;
        onZoomChange?.(next);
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
      <AreaReporter
        root={root}
        zoom={zoom}
        echo={echo}
        cropMoved={cropMoved}
        onAreaChange={onAreaChange}
      />
    </ArkImageCropper.Root>
  );
}
