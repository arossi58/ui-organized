---
"@ui-organized/angular": patch
---

Components draw their own icons whatever names your app registered.

- **Clipboard, and CodeBlock's copy button:** the copy icon, and the check after copying, were missing.
- **DateInput and DateTimeInput:** the calendar button had no icon unless the app had registered a "calendar" icon by name.

Each named its icon with a plain string, which Angular reads as one of your icon set's own names.
