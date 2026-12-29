---
name: ui-content
description: Interface copy such as labels, buttons, errors, empty states and notifications, plus localisation. Use to write or fix words in a UI.
---

# Content

Follow the project's voice first. Look for a style guide, then at how existing screens talk.

## Rules

- Lead with what matters to the reader. Cut anything they'd not miss.
- Plain words, active voice, present tense. "You" for the reader.
- Sentence case, unless the product uses title case everywhere.
- One name per thing, the same in navigation, headings, buttons and errors.
  `{{design}} learn` finds pairs such as "Sign in" and "Log in" used together. "Publish" on the button is "Published" in the message.
- Don't blame, joke about problems, or say "please" and "sorry" out of habit.
- Never leave placeholder text. If you don't know the real content, write a believable
  version and flag it.

| Piece | Pattern | Instead of |
| --- | --- | --- |
| Button | Verb and object: "Send invite" | "Submit", "OK" |
| Confirmation | Question names the thing, buttons answer it: "Delete 3 files?" Delete, Keep | "Are you sure?" Yes, No |
| Link | Where it goes: "Billing settings" | "Click here", "Learn more" alone |
| Field label | Noun: "Work email" | "Please enter your email" |
| Help text | What the label can't say, before they need it | Repeating the label |
| Error | What to do: "Enter a number from 1 to 50" | "Invalid input" |
| System error | What happened, what's safe, what next: "We couldn't save. Your draft is still here. Try again" | "Something went wrong" |
| Empty state | What goes here and how to start | "No data" |
| Success | The result: "Invite sent to Carmela" | "Success!" |
| Loading over 3s | What's happening: "Importing 240 contacts" | "Please wait" |
| Toggle | What's on when it's on: "Email me about replies" | "Disable notifications" |

## Dates, numbers and people

- Format with `Intl` or the platform, never by hand. Always give a unit and, if it matters, a time zone.
- "2 hours ago" for recent things, with the exact time available. Dates for older ones.
- Design for zero, one and many: "No files", "1 file", "12 files".
- Names vary: one word, four words, no Latin letters. One "Full name" field is usually right.

## Titles and shared links

A new page, or one people will share, needs its own title, preview and icon: [references/page-head.md](references/page-head.md).

## Characters

- Curly or straight quotes: match the project. A real ellipsis (…), × for sizes, an en dash in ranges, and a
  no-break space between a number and its unit.
- Type the character itself. `\u2019` in JSX text prints as those six characters.

## Ready to translate

- Whole sentences as strings, with named placeholders. Never join fragments.
- Use the plural rules in the i18n library, not `count === 1`. Read each message with 0, 1 and many, and with one person
  where you wrote for a group.
- Leave a third more room, and more for short labels. Don't put text in images.
- If the project has a string catalogue, add to it. Don't hardcode beside it.
- Avoid idioms and culture-bound icons.

## Screen readers

A label has to make sense alone, out of its row or card: "Edit Q3 report". Emoji and symbols
are read aloud, so don't use them as punctuation.
