---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

ImageCropper now shows the whole picture, in all four libraries (#310). Before, the image kept its own pixel size inside a full-width box, so a large photo showed only its top-left corner and the crop could not reach the rest. The box now takes the picture's shape: as tall as `size` allows (200, 280 or 360px), or as wide as the field if that runs out first, and centred in the width it leaves. A picture smaller than the box is scaled up to fill it; the crop still reports the picture's own pixels. Until the picture loads, the field keeps a full-width placeholder at the size's height.

A crop now survives the window narrowing and widening again (#316). Because the box keeps the picture's shape, a resize scales the crop evenly, so a square crop stays square and comes back to its size, where before it shrank for good. Angular's crop does not yet follow a resize at all; that comes with #314.

A new `src` now gets a crop laid out afresh against the new picture's box, as its first load would lay it out, `initialCrop` included. The zoom carries over to the new picture and the pan starts again, centred. In React, Svelte and Vue the cropper's internals are rebuilt for each picture, so a crop box that had focus loses it to the page.

The work is done by `trackImageCropperFit`, a new `@ui-organized/core/image-cropper` entry, which writes the picture's ratio onto the box as the picture loads.
