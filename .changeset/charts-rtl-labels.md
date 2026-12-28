---
"@ui-organized/charts-core": patch
---

Charts keep their labels inside the plot on a right-to-left page. The plot inherited the page's direction, which swaps the sides an SVG label anchors to, so a reference line's label ran some 55px off the right edge, axis numbers ran into the plot and treemap labels left their tiles, in all four libraries. The plot is now laid out left to right in every direction, as its axes already were; text in a right-to-left script still reads right to left inside its label.
