---
"@ui-organized/core": patch
"@ui-organized/angular": patch
---

An icon's `<svg>` is always `aria-hidden`.

Every library puts an icon's meaning on its host element: hidden when it has no label, `role="img"` with the label when it has one. The `<svg>` inside was hidden only when the icon package hid it itself, which the Lucide packages do and `@ng-icons` does not. So in Angular, a labelled icon also exposed an unnamed image inside it. The SVG is now hidden in all four libraries, whichever icon set drew it, and in Angular for custom `[svg]` markup too.
