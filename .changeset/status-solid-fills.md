---
"@ui-organized/tokens": minor
"@ui-organized/utils": minor
"@ui-organized/core": patch
---

Every solid Tag has its own fill token, as caution's has since 6.3.0: `--color-status-success-solid`, `--color-status-info-solid`, `--color-status-info-secondary-solid` and `--color-status-error-solid`. At standard contrast each equals its status colour, so nothing a theme shows changes.

They exist for high contrast. A status colour is also drawn straight onto the page, as Toast's icon and Avatar's dot, and high contrast lightens it in dark mode so it holds 3:1 there. The Tag's light label on that same colour then fell to 4.07:1. Now high contrast darkens the solid fills instead, to 7:1 under the label, in both modes. That also closes the light-mode gap for success, caution and info-secondary Tags, at high contrast only.

No theme has to define the new tokens. They are listed under `optional` in `token-contract.json`, and a Tag in a theme without them draws its status colour as before.
