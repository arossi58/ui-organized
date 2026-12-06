---
"@ui-organized/svelte": patch
"@ui-organized/svelte-table": patch
"@ui-organized/svelte-charts": patch
---

The Svelte packages no longer ship their test files.

Their tests sit beside the source, and the build copied them into the package: 16 test modules and three test fixtures in `@ui-organized/svelte`, with their declarations and source maps, plus a few in the table and charts packages. They are now left out of the published files.
