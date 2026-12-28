---
"@ui-organized/angular": patch
---

In Safari, clicking an Angular Accordion, Tabs, ToggleGroup item, RadioGroup, RadioCardGroup, SegmentedControl or Switch, or a Popover or date field's calendar button, now focuses it, as it does in React, Vue and Svelte. Safari does not focus a clicked button, radio or checkbox by itself, so focus stayed on the page and the arrow keys did nothing after a click.
