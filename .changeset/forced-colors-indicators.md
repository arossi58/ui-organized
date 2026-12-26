---
"@ui-organized/core": patch
"@ui-organized/blocks-core": patch
"@ui-organized/table-core": patch
---

Bars, dots, thumbs and swatches stay visible in Windows high contrast mode, in all four libraries. High contrast repaints every background in the page's own background color, so anything drawn by a background alone disappeared: a Progress or Meter bar, a Range's rail and fill, an AngleSlider's ring, a Switch entirely, a checked Radio's dot, an indeterminate Checkbox's dash, the Carousel's dots, the SegmentedControl's chosen segment, Steps' circles and lines, a ScrollArea's thumb, a Splitter's handle, a Drawer's grabber, a field's required dot, the DataTable's column resize handles and the ColorPicker's swatches. They are now drawn in the high contrast theme's own colors: a track takes an outline, a fill or a chosen item takes the theme's highlight color, and a disabled one its disabled color. The ImageCropper's handles are filled, so they read over any photograph, and a ColorPicker swatch keeps its real color, since that color is what it offers. ServiceStatus's history ticks and legend show again too, but in one color, or the disabled color for no data: high contrast has no colors for the five states, so a tick's state stays in its label and tooltip, and the service's in its Tag. Nothing changes outside high contrast mode.
