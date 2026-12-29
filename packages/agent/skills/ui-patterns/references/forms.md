# Forms

**Fields**
- Every field has a visible label above it. Placeholders are examples, never labels.
- Mark the rarer kind: "(optional)" when most are required.
- One column. Two fields share a row only when they're one thing, such as city and postcode.
- Size a field to its answer. A postcode field as wide as an address misleads.
- Ask only what you need now. Each extra field loses people.
- Pick the control that makes the answer cheapest. Use defaults when most people would choose the same.
- Set `type`, `inputmode` and `autocomplete`, so phones show the right keyboard and
  password managers work. Never block paste.
- Reject what makes no sense as well as what's missing: a zero amount, an end before its start.
- Show what will be filled in for them, such as a default due date, before they save.
- Accept any reasonable format, such as spaces in card numbers, and clean it yourself.

**Validation**
- Check when they leave a field, not while they type. Once a field has shown an error,
  update on each keystroke, so the fix is visible.
- The message sits by the field, tied to it with `aria-describedby`, and says how to fix
  it: "Enter a date after 1 March".
- On submit, move focus to the first problem. With several, add a summary linking to each.
- Don't disable submit to signal missing fields. Let them press it and show what's missing.
- Server errors keep everything typed.
- Enter that finishes composing Japanese, Chinese or Korean text mustn't submit: check `event.isComposing`.

**Submitting**
- The button names the outcome, shows progress in place, and can't fire twice.
- On success go somewhere useful, or confirm beside the button.
- Warn about unsaved changes only when there are some.

**Longer forms**
- Group under headings before splitting into steps. Split when later questions depend on
  earlier answers, or on a phone.
- Steps show progress, allow going back without loss, and end with a review if it's costly.
- Save drafts of anything that takes more than a couple of minutes.
- Don't ask for something they've already given. Fill it in, or offer it.
- If a session will end, warn first, let them extend it, and keep the form after signing in again.

**Settings**
- Instant or saved: choose one per page. Switches apply at once. Fields need Save.
- Every switch changes something today. If the part behind it isn't built, leave the switch out.
- Put destructive settings last, apart, with what will happen spelled out.

**Sign-in**
- One visible path first, alternatives below. Offer passkeys if the backend does.
- Show-password control, no confirm field, requirements visible before the error.
- "Email or password is incorrect" doesn't reveal which. Keep the email filled in.
- Code entry: one field that accepts paste and autofill (`one-time-code`).

**Checkout**
- Full cost before the last step. Guest checkout. Wallet buttons first on phones.
- Keep the order summary in view, and make the last button say what happens: "Pay £42".
