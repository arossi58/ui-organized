import type { UsageGuide } from "../types.js";

export const authFormUsage: UsageGuide = {
  slug: "auth-form",
  codeName: "AuthForm",
  summary:
    "The page where someone gets into an account: one form for signing in, signing up, asking for a reset, choosing a new password or entering a code. It holds the values, checks them and hands them over. Checking them against an account is yours.",
  useWhen: [
    "A page of its own for signing in or signing up, with the form in a card in the middle or beside a picture.",
    "The steps around it: asking for a reset link, choosing a new password, and entering a code sent by email or text.",
    "A form that needs checking, a busy state, a clear failure and autofill that works, without wiring each by hand.",
  ],
  avoid: [
    {
      text: "A form that sends a message rather than proving who someone is.",
      instead: ["contact"],
    },
    {
      text: "Asking for a password again inside the app, before a risky action. That is a short dialog over the page, not a page.",
      instead: ["dialog"],
    },
    {
      text: "A sign-up that also needs a plan, a team and a profile. Create the account with this block, then ask for the rest a step at a time.",
      instead: ["wizard"],
    },
    {
      text: "A password or a code somewhere in a settings page. Use the control alone.",
      instead: ["password-input", "pin-input"],
    },
  ],
  guidance: [
    {
      do: "Ask for what the account needs and nothing else. Each `mode` has that list by default, with the `autoComplete` tokens a password manager looks for.",
      dont: "Add a phone number, a job title and a second copy of the email to a sign-up. Every field is a reason to leave.",
      example: "fields",
    },
    {
      do: "Give each mode the words for what it does: a `title` that says where the reader is and a `submitLabel` that says what the press does.",
      dont: "Reuse one title and a button that says Submit for every step, so choosing a new password reads like signing in.",
      example: "labels",
    },
    {
      do: "Say a failure in `errorMessage` without saying which half was wrong, and keep what was typed so the reader can fix it.",
      dont: "Tell the reader the address has no account. That tells anyone who asks which addresses do.",
    },
    {
      do: "Set `status` from your request: `submitting` while it runs, then `error` or `success`. The block disables itself, raises the alert and moves focus.",
      dont: "Leave `status` at `idle` and show your own spinner beside the form, so a second press sends the request twice.",
    },
    {
      do: "Keep `padding` at `none` and `width` at `full`, the defaults, when the form is the whole page, and set `fill` to make it as tall as the window.",
      dont: "Put the block inside another padded, width-limited section. The card is already as narrow as a form reads at, and it centres itself.",
    },
  ],
  accessibility: [
    "The section is named by its title. Set `headingLevel` to what the page needs: `1`, the default, when the form is the page.",
    "A submit with errors puts each message under its field, tied to it, and moves focus to the first field that is wrong.",
    "A failure is an alert, read when it arrives. A success takes the form's place and takes focus, so a screen reader starts from the result.",
    "The strength meter is named with its word. The score is yours to work out, and each button in `providers` is yours to name.",
  ],
  content: [
    "There is no default copy. Every label, message and button word is a prop, so the form can be in any language.",
    "Write the `footerLink` as a question and its answer: the `text` asks, the link names the other page.",
    "Keep `terms` to one sentence with its links. A wall of legal text under the button is not read.",
  ],
  related: [
    {
      slug: "password-input",
      when: "The control this block uses for a password, with the button that shows and hides it.",
    },
    {
      slug: "pin-input",
      when: "The control this block uses for a code, one box a digit.",
    },
    {
      slug: "contact",
      when: "The same checking and the same states, for a message rather than an account.",
    },
  ],
};
