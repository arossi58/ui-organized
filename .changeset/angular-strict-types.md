---
"@ui-organized/angular": patch
"@ui-organized/angular-charts": patch
"@ui-organized/angular-blocks": patch
"@ui-organized/angular-table": patch
---

The Angular packages are built with strict null checks, so their published types keep `| null` and `| undefined`. A strict app can bind `[(zoomRange)]` to a `signal<ChartZoomRange | null>(null)`, and a nullable signal to `description`, `syncId` or `view`, without TS2322.

Inputs bound under another name, such as `[disabled]` and `[readOnly]`, are public, so an app with `strictInputAccessModifiers` (the `ng new` default) can bind them without TS2445.

In a strict app, `(valueChange)` on Select, Tabs and SegmentedControl now types `$event` as `T | undefined`, which is what it always emitted: the event shares its name with the `value` model, which can be cleared. A handler that takes only `T` needs a guard (`$event !== undefined && pick($event)`).
