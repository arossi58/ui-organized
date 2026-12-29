---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

Clipboard, and CodeBlock's copy button, say "Copied" only when the copy worked (#271). When the browser refused clipboard access, such as a page without permission or an iframe without `clipboard-write`, the button still changed to "Copied" over an empty clipboard, in all four libraries, and React, Svelte and Vue left the rejected write unhandled. A refused copy now keeps the button's label, icon and accessible name on the copy state, and nothing is left unhandled.

To tell the reader, listen for the new error, which receives the browser's reason:

- React and Svelte: `onCopyError` on `Clipboard` and `CodeBlock`.
- Vue: the `copyError` event (`@copy-error`) on `Clipboard` and `CodeBlock`.
- Angular: the `copyError` output on `uioClipboard` and `uioCodeBlock`.

A successful copy behaves as before: the same `timeout` (3000 ms by default), and `onStatusChange` / `statusChange` is still called with `true` once per copy, now after the text is on the clipboard rather than at the press. The markup is unchanged. React, Svelte and Vue no longer use Ark's Clipboard machine for this. On a page without the async clipboard, the `execCommand("copy")` fallback now counts as failed when the browser says it did not copy.

`@ui-organized/core` adds a `@ui-organized/core/clipboard` entry (`copyText`, `createCopyStatus`) that the four libraries share.
