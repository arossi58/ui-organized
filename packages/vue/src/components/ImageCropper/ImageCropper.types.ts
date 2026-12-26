export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * The part of the picture inside the crop box, in the picture's own pixels:
 * `x` and `y` from its top-left corner, however it is zoomed or panned, rounded
 * to whole pixels. What a server needs to crop the original file.
 */
export interface ImageCropperArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** What `getCroppedImage` takes. Every option has a default. */
export interface CroppedImageOptions {
  /** The image's format, such as `"image/jpeg"`. Defaults to `"image/png"`. */
  type?: string;
  /** From 0 to 1, for a lossy `type` such as `"image/jpeg"`. Defaults to 1. */
  quality?: number;
  /**
   * The largest the image may be. A bigger area is scaled down to fit, keeping
   * its shape. Without it, the image is the area's own size.
   */
  maxSize?: { width: number; height: number };
  /** `"blob"` for a `Blob`, or `"dataUrl"` for a data URL. Defaults to `"blob"`. */
  output?: "blob" | "dataUrl";
}

/**
 * Draws the part of the picture inside the crop box, as the box is when it is
 * called. Resolves to `null` when the picture cannot be drawn: before it has
 * loaded, or from another origin that does not allow it (CORS).
 */
export type GetCroppedImage = (options?: CroppedImageOptions) => Promise<Blob | string | null>;

export interface ImageCropperProps {
  /** Image to crop. A data URI or a URL. */
  src: string;
  /** Alternative text for the image. */
  alt?: string;
  /** Accessible label rendered above the viewport. */
  label?: string;
  /** Helper text rendered below the viewport. */
  helperText?: string;
  /** Crop box the editor opens with. Defaults to the largest centred box. */
  initialCrop?: CropRect;
  /** Locks the crop box to a ratio, e.g. `1` for square or `16 / 9`. */
  aspectRatio?: number;
  /** Shape of the crop box. `circle` still reports a square rect. Defaults to 'rectangle'. */
  cropShape?: "rectangle" | "circle";
  /**
   * Controlled zoom level. Use `v-model:zoom` for two-way binding. `zoomChange`
   * reports it rounded to six decimal places.
   */
  zoom?: number;
  /** Initial zoom for the uncontrolled case. Defaults to 1. */
  defaultZoom?: number;
  /** Smallest zoom level. Defaults to 1. */
  minZoom?: number;
  /** Largest zoom level. Defaults to 5. */
  maxZoom?: number;
  /** Draws rule-of-thirds guides inside the crop box. Defaults to true. */
  showGrid?: boolean;
  /** Prevents the crop box being moved or resized. Defaults to false. */
  fixedCropArea?: boolean;
  /** Size variant, setting the viewport's greatest height. Defaults to 'md'. */
  size?: "sm" | "md" | "lg";
}
