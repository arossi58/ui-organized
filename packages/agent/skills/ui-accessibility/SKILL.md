---
name: ui-accessibility
description: Keyboard, screen reader, focus, contrast and WCAG 2.2 AA. Use to audit or fix accessibility, or before building a custom widget.
---

# Accessibility

The target is WCAG 2.2 AA. It comes from structure, so decide it before styling.

## Find problems

```
{{design}} audit <path> --rule clickable-element,unnamed-control,unlabelled-field,image-alt,low-contrast,focus-hidden
{{design}} contrast <text> <background>
```

The script reads source, so it can't see computed names, focus order or what's announced.
When the page can run, `{{design}} look <url>` presses Tab, reads the names a screen reader gets and
measures contrast against the real pixels. Use the project's axe setup too, then check by hand. Automated checks find less than half of real problems.

## By hand, in this order

1. **Keyboard only.** Reach and use everything with Tab, Shift+Tab, Enter, Space, arrows and
   Escape. Focus is always visible, follows reading order, and is never trapped, except
   inside a modal.
2. **Names.** Each control's name says what it does, and contains its visible text.
3. **Structure.** One `h1`, headings in order, landmarks, real lists and tables.
4. **Changes.** Anything that appears without a page load is announced or gets focus.
5. **Zoom to 400%**, **text to 200%**, and wider text spacing (`look` tries that one). Nothing is lost.
6. **Colour.** Read it in greyscale. Does anything lose its meaning?

## Rules that settle most cases

- Use the native element or the system's component. ARIA changes what's announced and adds no
  behaviour, so `role="button"` still needs focus, Enter and Space.
- No ARIA is better than wrong ARIA.
- Icon-only controls need a name for the action: "Delete invoice", not "trash".
- `alt` says what the image adds. Decorative is `alt=""`. Never omit it.
- Placeholder isn't a label. A `title` isn't one either.
- Errors: `aria-invalid`, plus `aria-describedby` to the message.
- Hover content must also open on focus, stay while hovered, and close with Escape.
- Dialog: focus moves in, stays in, and returns to the trigger. The background is inert.
- Anything that moves by itself for over 5 seconds, such as a carousel or video, can be paused.
- Video has captions, audio has a transcript, and sound never starts by itself.
- A skip link comes first when a header repeats on every page.
- Removing or disabling the focused thing drops focus. Move it on purpose.
- Status messages: `role="status"`. Urgent ones: `role="alert"`, sparingly.

**New in 2.2:** targets at least 24 by 24px or spaced apart. Focus not hidden under sticky bars.
Dragging has a single-pointer alternative. Help in a consistent place. Don't ask for the same
information twice. No memory or puzzle tests to sign in.

**Preferences:** `prefers-reduced-motion`, `prefers-contrast`, and `forced-colors`, where
backgrounds and shadows vanish, so state needs a border or outline.

## Building a custom widget

Read [references/widgets.md](references/widgets.md) for the expected keys and roles. Prefer an
accessible headless library if the project has one, since the hard part is behaviour.

## Reporting

Say who is blocked and from what: "Keyboard users can't open the row menu". Give the WCAG
number after that. Never claim something is "accessible" or "compliant" from a scan. Say what
was checked and what wasn't.
