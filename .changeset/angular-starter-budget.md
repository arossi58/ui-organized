---
"@ui-organized/cli": patch
---

The Angular starter's `initial` bundle budget is 2 MB (warning) and 2.5 MB (error), up from 1.5 MB and 2 MB. An app made with `--with table,charts,blocks` comes to 1.63 MB, so its first `ng build` warned that it was over budget before you had written anything.
