---
"@ui-organized/core": patch
"@ui-organized/svelte": patch
"@ui-organized/angular": patch
---

Tabs too wide for their space can be scrolled back to the first tab again in Svelte and Angular (#376). Reaching either end of the row brought the selected tab back into view, so the start button or the mouse wheel got almost to the first tab and then jumped back to the selected one. The selected tab is now brought into view only when the row starts to overflow, as in React and Vue.

In WebKit, moving with the arrow keys to a tab that is partly out of view now shows the whole tab, in all four libraries (#377). The smooth scroll that brings it into view started while focus was still moving, and WebKit dropped it, which could leave the last tab half cut off. It now starts a frame later. With reduced motion the row still moves at once, without the animation.
