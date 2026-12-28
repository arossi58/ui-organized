/**
 * Written out in full rather than extending a shared base.
 *
 * `svelte-package` emits no `.d.ts` for a component whose props interface
 * reaches a type it cannot re-export, so a private base interface silently costs
 * this component its types. Every prop is spelled here for that reason — and
 * `CropRect` is exported for the same one: `onCropChange`'s argument has to be
 * nameable from outside.
 */
export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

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
  /** Called continuously as the crop box moves or resizes. */
  onCropChange?: (crop: CropRect) => void;
  /** Controlled zoom level. Bindable: `bind:zoom`. */
  zoom?: number;
  /** Initial zoom for the uncontrolled case. Defaults to 1. */
  defaultZoom?: number;
  /** Called when the zoom changes, with the zoom rounded to six decimal places. */
  onZoomChange?: (zoom: number) => void;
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
  class?: string;
}
