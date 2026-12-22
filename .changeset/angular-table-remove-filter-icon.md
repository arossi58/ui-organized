---
"@ui-organized/angular-table": patch
---

The "Remove filter" item in an Angular DataTable filter chip's menu shows its trash icon again. It named the icon `trash`, which no icon library has under that name (Lucide's is `trash-2`), so the item drew no icon and dev builds logged a missing-icon warning. It now asks for the components' own trash glyph, which maps to whichever icon library is registered, as React, Vue and Svelte do (#214).
