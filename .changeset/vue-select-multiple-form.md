---
"@ui-organized/vue": patch
---

A Vue Select with `multiple` sends every chosen value with its form (#318). Once zag had started, the hidden select was given the chosen values as its `value`, which Vue writes as one string ("a,b"); no option matched it, so every option was unselected and the form sent nothing. Each option now carries its own `selected`, as React's does.
