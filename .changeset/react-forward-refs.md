---
"@ui-organized/react": patch
---

`ref` reaches the element on every component whose props accept one. Sixteen components typed `ref` but were plain function components, so under React 18 React dropped it with a warning and the ref stayed null: a composer could not focus its TextArea, a `/` shortcut could not focus a SearchInput, and nothing could measure a Button.

- **Fields:** `Input`, `TextArea`, `SearchInput`, `PasswordInput`, `DateInput` and `DateTimeInput` pass `ref` to their native `<input>` or `<textarea>`. SearchInput's clear button and the date fields' calendar still write through their own refs beside yours.
- **Button** passes it to the element it renders: its `<button>`, the `<a>` it renders for `href`, or your `render` element, whose own ref is kept too.
- **Navigation:** `Breadcrumb` and `Pagination` pass it to their `<nav>`, and `NavItem` and `NavSubItem` to their `<button>`.
- **FloatingPanel:** `FloatingPanelTrigger`, `FloatingPanelHeader`, `FloatingPanelTitle`, `FloatingPanelBody` and `FloatingPanelClose` pass it to their element.

Each of these, and `ChipSegment`, now has a `displayName`, so it is named in React DevTools in a minified build.
