---
"@ui-organized/core": minor
"@ui-organized/react": minor
"@ui-organized/svelte": minor
"@ui-organized/vue": minor
"@ui-organized/angular": minor
---

Tour ends with a Done button.

A step that names no `actions` gets Back and Next. The last step used to show Back and a disabled Next, so the only way to finish was the close button. It now shows Back and Done. Done is the primary button and ends the tour, reported as a step change to `null` like any dismissal.

Rename it with the new `doneLabel` prop (default `"Done"`):

```tsx
<Tour steps={steps} stepId={stepId} onStepChange={setStepId} doneLabel="Start building" />
```

A step that sets its own `actions` is unchanged. `@ui-organized/core` exports the default row as `defaultTourActions(steps, stepId, doneLabel)`.
