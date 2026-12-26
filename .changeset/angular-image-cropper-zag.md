---
"@ui-organized/angular": patch
---

Angular's ImageCropper now moves the picture as the other three libraries do (#314). Zoomed in, the picture can be dragged to pan it, as far as its edges; the mouse wheel over the picture zooms about the pointer instead of scrolling the page; two fingers pinch to zoom and pan; and every other zoom, from a key or a new `zoom`, keeps the crop's centre still. With `fixedCropArea` the picture is dragged, or moved with the arrow keys, under the crop until its edge meets the crop's, so a fixed crop can now choose a part of the picture even at zoom 1.

Alt with an arrow key now keeps `aspectRatio` and a circular crop's shape, as a drag does: a square crop stays square, where it used to lose a pixel of width a press. And when the cropper's box changes size, a window narrowed say, the crop is scaled with it and stays inside it, where before it stayed put and ran out of view.

The arithmetic is zag 1.49's, and it lands on the same numbers React's cropper does.
