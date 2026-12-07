---
"@ui-organized/angular-table": patch
---

Opening the Columns drawer reliably moves focus into it. Focus is moved in a single attempt after the drawer renders, and occasionally that attempt missed, leaving focus on the Columns button while the drawer was open. If the first attempt misses, the drawer now tries again for up to three frames.
