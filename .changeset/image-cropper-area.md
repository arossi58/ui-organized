---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

ImageCropper now tells the page which part of the picture was chosen (#311). Before, it reported only the crop box, in the box's own pixels. A new callback receives the area, `{ x, y, width, height }` in the picture's own pixels from its top-left corner, rounded to whole pixels however the picture is zoomed or panned, and `getCroppedImage`, which draws that area:

- React and Svelte: `onAreaChange(area, getCroppedImage)` on `ImageCropper`.
- Vue: the `areaChange` event (`@area-change`), with the same two arguments.
- Angular: the `areaChange` output on `uioImageCropper`, carrying `{ area, getCroppedImage }`. The component's `getCroppedImage()` method draws it too.

`getCroppedImage({ type, quality, maxSize, output })` resolves to a PNG `Blob` by default, or to a data URL with `output: "dataUrl"`, at the area's own size, or scaled down into `maxSize`. It draws the crop as it is when called, and resolves to `null` before the picture loads or for a cross-origin picture served without CORS.

The area is reported once the crop is laid out on a picture, on load and again for each new `src`, and then at the end of each change: when a drag, resize, pan or pinch lets go, after each key press that moved, resized, zoomed or panned, 150 ms after the wheel stops, and after the page sets `zoom`. It is reported only when the area changed, never during a drag; `onCropChange` still follows a drag as it moves. The four libraries report the same areas at the same moments.

`@ui-organized/core/image-cropper` adds `trackImageCropperArea` and `readImageCropperArea`, which the four libraries share.
