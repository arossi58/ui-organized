---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

PromptInput, a composer for a chat.

- The text field starts one line tall and grows with what's typed, up to `maxRows` lines (8 by default), then scrolls.
- Enter sends and Shift+Enter adds a line. The Enter that ends an IME composition (Japanese, Chinese, Korean input) never sends, and neither does blank text. Once sent, the field clears itself.
- `status` takes the AI SDK's `useChat` statuses: `ready`, `submitted`, `streaming` and `error`. While a message is submitted or a reply streams, the send button is Stop (`onStop`) and Enter does nothing; `error` sends again.
- The send button keeps focus when it turns into Stop and back. With nothing to send it is `aria-disabled`, not `disabled`, so a keyboard user on Stop isn't dropped to the document when the reply ends.
- `attachments` sit above the text and `tools` at the start of the row beside the button. A press on the composer's own surface moves focus to the field.
- `value`/`defaultValue`/`onValueChange` (Svelte `bind:value`, Vue `v-model`, Angular `[(value)]`), `onSubmit` (Vue `@submit`, Angular `(submitted)`), `label` ("Message" by default), `placeholder`, `name`, `submitLabel`, `stopLabel` and `disabled`. React's `ref` reaches the textarea.
- Angular: `<form uioPromptInput>`, with `uioPromptInputAttachments` and `uioPromptInputTools` for the slots.
- Core: `autosize` joins `createStickToBottom` in `@ui-organized/core/chat`, and `isPromptSubmitKey`, `isPromptBusy`, `canSubmitPrompt` and `pressFocusesPrompt` are in the main entry.
