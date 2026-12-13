---
"@ui-organized/vue": patch
---

NumberField's label names its input on a server-rendered page. The label was written with two `for` attributes and the browser kept the one that matched nothing, so the label named no control until hydration, which also warned of a mismatch.
