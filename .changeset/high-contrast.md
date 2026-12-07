---
"@ui-organized/utils": minor
---

High-contrast colours: `resolveSemanticColors(scheme, { …, contrast: "high" })`, and the same option on `resolveSemanticRefs`.

- Text, links and status text reach 7:1 on every surface; the labels on primary, outline and destructive fills reach 7:1 on their fills; focus rings, input borders and chart lines reach 4.5:1; every other boundary (dividers, gridlines, status indicators) reaches 3:1.
- Each colour walks its own ramp from where the standard map puts it, so a high-contrast mode follows the brand and neutral you pick. Surfaces, overlays and the curtain don't move.
- `CONTRAST_PAIRS` lists every pair and its floor at both levels. The resolver walks by it, and the contrast test checks both levels across every brand, neutral and tint strength.
- Standard contrast is unchanged: leaving `contrast` out, or passing `"standard"`, resolves exactly as before.
