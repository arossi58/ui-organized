---
"@ui-organized/cli": patch
---

`uiorg theme` and `uiorg theme sync` warn when the app uses charts and the theme has no chart colours, as in exports from before 6.4. The charts then keep the default palette. Re-export from the 6.4 Theme Builder to fix it. The coverage line now says it counts the components' tokens, since chart colours were never in it.
