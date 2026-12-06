---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

MessageScroller, a chat log that keeps to the newest message while the reader is there.

- New messages, a streamed reply or an image loading scroll the log down with them, but only while the reader is at the newest message.
- Scrolling up by any means (the wheel, a touch, PageUp or Home, the scrollbar) lets go, and the log stays where the reader put it. A "Jump to latest" button appears; it, or scrolling back down, takes the log back to the end. The button returns focus to the log.
- It's a named, focusable region (`label`, "Messages" by default) holding a `role="log"`. `streaming` makes the log `aria-busy`, so a screen reader reads a streamed reply once it's whole.
- `autoScroll` (true by default) turns following off. `defaultPosition` is `end` (the default) or `start`, for a transcript read from the top. `jumpLabel` names the button. `onAtEndChange` reports when the log reaches its end or leaves it (Vue `atEndChange`, Angular `(atEndChange)`).
- It never grows past a container that has a height: the log scrolls inside it instead. To fill that height while the log is short, give it `height: 100%` (or `flex: 1` in a column); in a container with no height, give it a height or a max-height of its own. `--message-scroller-gap` and `--message-scroller-padding` set the spacing.
- Angular: `<div uioMessageScroller>`.
- Core: the behaviour is `createStickToBottom` from the new `@ui-organized/core/chat` entry, which all four libraries share.
