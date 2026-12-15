---
"@ui-organized/blocks-core": minor
"@ui-organized/react-blocks": minor
"@ui-organized/svelte-blocks": minor
"@ui-organized/vue-blocks": minor
"@ui-organized/angular-blocks": minor
---

Six new blocks, in React, Svelte, Vue and Angular: Contact (with ContactDialog), Locations, Wizard, CookieConsent, StatusPage and Reviews.

- **Contact:** a form built from a list of fields, with topics, ways to get in touch, a captcha slot and a honeypot. It validates, moves focus to the first invalid field, and hands the caller the trimmed values; sending is the caller's. `ContactDialog` is the same form in a dialog.
- **Locations:** places with addresses and details beside a slot for the caller's map. A selectable list tells the caller which place to show.
- **Wizard:** steps with a step indicator, a `validateStep` check before moving forward, and focus and an announcement on each change.
- **CookieConsent:** a banner or a modal dialog with a switch per category. Reject and accept carry the same weight, and storing the choice is the caller's.
- **StatusPage:** a not-found, error, success or maintenance page, with a code, actions and a media slot.
- **Reviews:** a rating summary with its distribution beside or above a list of reviews.

`@ui-organized/blocks-core` carries each block's styles, data shapes and logic (validation, step order, consent, the distribution's shares), which every framework's adapter shares.
