---
"@ui-organized/angular": patch
"@ui-organized/core": patch
---

Angular components leave Enter and Escape alone while someone is typing Japanese, Chinese or Korean (#393). Those keys accept or drop a word in the middle of the typing, but Angular's TagsInput added the tag or ended a tag's edit, Editable saved or cancelled, Combobox picked the highlighted option, CommandMenu ran the highlighted command, and Dialog, like every other overlay, closed on Escape. They now ignore a keydown that belongs to the typing, as React, Vue and Svelte already do. Core's new `isComposingKey` is the check, and `isPromptSubmitKey` now uses it too.
