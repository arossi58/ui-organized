---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

Message, MessageGroup and Bubble, the first of the chat components: a turn in a conversation, a run of turns from one sender, and the text in a shape that points at whoever said it.

- **Message:** an `avatar` beside a `header` (the author and the time), the content and a `footer` (actions, or a delivery status). `align` is `start` for the other party and `end` for your own messages. It follows the reading direction, so under `rtl` `end` is on the left.
- **MessageGroup:** consecutive messages from one sender. The avatar is drawn once, beside the last message, and the header once, above the first. The Messages inside take the group's `align`.
- **Bubble:**
  - `variant` is `neutral` (the default), `brand` for your own messages, `outline`, `ghost` or `error`. `ghost` is unfilled and runs the full width, for an assistant's long replies.
  - It takes its side from the Message, and its tighter corner points at the avatar.
  - `reactions` sits under it.
  - It's at most 80% of the message's column. To change that, set `--bubble-max-width` on the bubble.
- **Angular:**
  - `<div uioMessage>`, `<div uioMessageGroup>` and `<div uioBubble>`;
  - slots `[uioMessageAvatar]`, `[uioMessageHeader]`, `[uioMessageFooter]` and `[uioBubbleReactions]`.
