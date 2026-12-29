---
"@ui-organized/blocks-core": patch
"@ui-organized/react-blocks": patch
"@ui-organized/svelte-blocks": patch
"@ui-organized/vue-blocks": patch
"@ui-organized/angular-blocks": patch
---

Blocks no longer drop focus on the page when the control that has it is disabled or taken away (#238). Four buttons disable themselves while focused, and focus now moves to the control next to them: CommentThread's Post, once a sent comment clears the composer, hands it to the composer's field; ProductHeader's gallery arrows hand it to each other at the first and last picture; SettingsSection's Reset, once the caller sets `status` back to `idle`, hands it to the section's first control; AuthForm's "Send a new code", once the caller disables it, hands it to the code's first box. AuthForm also puts focus back in the field the form was sent from once a request that failed is done, since every field is disabled while `submitting`. Three things go away while focus is inside them, and focus moves to the nearest thing left: a dismissed Banner hands it to the next control after it (or the one before), and ResourcePage hands it to its table, at what a Tab into the table reaches, when its selection bar empties under focus and when the page deletes the row whose button opened the delete dialog. The buttons stay natively disabled, and focus only moves when it would otherwise be lost. blocks-core has the helpers behind this (`blockFocusFallback`, `blockRestoreFocus`, `blockFocusBeside`, `returnBlockFocus`, and each block's own rule, such as `resourceFocusFallback`).
