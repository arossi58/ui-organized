---
"@ui-organized/react": patch
"@ui-organized/svelte": patch
"@ui-organized/vue": patch
"@ui-organized/angular": patch
---

Tour: action buttons do what their docs say, and are named by what they say.

- **An action with no `action` is a Next**, as `TourStepAction` documents. React, Svelte and Vue passed it to zag as given, and zag treats a missing action as a custom one with no function, so `{ label: "Start" }` drew a button that did nothing. It now moves the tour on, and is primary like any Next. Angular already did this.
- **Action buttons are named by their visible label.** zag labels next, previous and dismiss buttons "next step", "previous step" and "close tour", and that label won over the button's text, so a Start or Done button was announced as something it does not say and voice control could not find it by its label (WCAG 2.5.3). All four libraries now use the button's own label.
- **Svelte and Vue: a step with no `target` and no `type` opens**, as a centred step, as documented. The machine rejected it ("has no target or type") and the tour never opened. React already inferred the type.
- **Svelte and Vue: closing a tour reports `null`** through `onStepChange` (`stepChange` in Vue), as documented. The zag version these two bundle stopped clearing the step on dismiss, so the callback never heard it and the caller's state kept the last step.
- **Svelte: `stepId` is followed only when it changes.** The sync also re-ran on the tour's own updates, so a Next was undone if the prop had not caught up. React had the same race.
