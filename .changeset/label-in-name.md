---
"@ui-organized/core": patch
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Buttons are now named by the words they show, so a voice-control user can say what they see (WCAG 2.5.3, label in name). In all four libraries:

- Clipboard's copy button is named by its `copyLabel`, then its `copiedLabel` once copied. It was always "Copy to clipboard", so a label such as "Copy URL" (or any translation) gave the button a name nobody could read off it. An empty label still gets "Copy to clipboard".
- Popover's close button is named by its own text: "Done" or "Got it" now answer to that word rather than to "close". A close with no text, an icon alone, is named "Close", and an `aria-label` you pass still wins. Angular's `uioPopoverClose` takes `aria-label` as an input for that.
- Editable's Save button is named "Save". It was named "submit".
- SignaturePad's clear button is named by its `clearLabel`. It was always "clear signature", which it still is when the label is empty.

`@ui-organized/core` adds the shared rules (`clipboardTriggerLabel`, `closeTriggerLabel`) and a `@ui-organized/core/content-name` entry that reads the name a control's content gives it.
