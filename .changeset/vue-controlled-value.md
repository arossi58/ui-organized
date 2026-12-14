---
"@ui-organized/vue": patch
---

`v-model` now sets what Accordion, Tabs, Radio and RadioCardGroup show. Each passed its value to Ark under the wrong name, so a controlled value was ignored: the component showed its default until clicked, and a value changed from outside never moved it.
