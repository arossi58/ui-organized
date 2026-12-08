---
"@ui-organized/utils": minor
"@ui-organized/tokens": minor
---

APCA as a second contrast standard. `resolveSemanticColors` and `resolveSemanticRefs` take `contrastStandard: "apca"` to hold the colours they derive by contrast (the filled-button label, the primary fill states, the link, and the outline button's hover and press fills) to APCA Lc 60 instead of WCAG 2.x's 4.5:1. At high contrast those roles go to Lc 75 instead of 7:1. WCAG 2.x stays the default and resolves exactly as before. New exports: `apcaContrast`, `apcaLuminance`, `textContrast`, `TEXT_CONTRAST_MIN`, `TEXT_CONTRAST_HIGH` and the `ContrastStandard` type. `pickPrimaryLabel` takes the standard as its third argument and reports the label's APCA `lc` beside its WCAG `ratio`.

theme.json records the standard in the builder's extension, as `contrastStandard: "apca"`. It is a colour input like the brand shade, so a mode can override it, and `readBaseInputs` and `writeBaseInputs` carry it. A file without the field means WCAG 2.x, and a WCAG theme is written exactly as before.
