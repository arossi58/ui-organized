---
"@ui-organized/svelte-blocks": patch
"@ui-organized/svelte": patch
---

Svelte blocks and components keep their own state when a page passes their props as a spread (`<AuthForm {...props} />`). Any change to the spread used to throw away what the reader had done: AuthForm's fields emptied while the page was signing up, TodoList's filter went back to All when a task was added, and a FAQ question, Pricing period, Tabs, Select, Switch or Accordion went back to the first choice made. A typed Input, TextArea, SearchInput or PromptInput emptied, and an open Dialog, Popover or Collapsible closed. They now keep it, as React, Vue and Angular do, and a page that binds or passes the value still controls it. One change follows from this: a page that sets a value back to `undefined` now hands it back to the component, which keeps showing its last value, as React's do. To clear one, pass an empty value such as `""` or `[]`.
