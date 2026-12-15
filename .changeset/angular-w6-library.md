---
"@ui-organized/angular": patch
---

Menu takes a `lazy` input that puts its popup in the document only while it is open, as React's `{open && <MenuContent>}` does; without it a menu still attaches once and hides while closed, as Ark's does.

CollapsibleTrigger takes a `bare` input that leaves off `collapsible__trigger` and `text-emphasis-body-large`, matching React's `CollapsibleTrigger render={<button />}`.

Checkbox, Switch and Radio report `data-hover` on `pointermove` and clear it on `pointerleave`, as zag does, so a control that slides under a pointer standing still no longer shows hover.

TextArea takes a `maxLength` input, written as the control's `maxlength`, and its `value` is a two-way `model()`, as on Input.

PromptInput has `aria-disabled` on an empty send button from its first render (a server render included), and `label`, `submitLabel` and `stopLabel` bound to `undefined` keep their defaults ("Stop" for `stopLabel`), as Tag's `removeLabel` does.
