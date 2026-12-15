import type { UsageGuide } from "../types.js";

export const cookieConsentUsage: UsageGuide = {
  slug: "cookie-consent",
  codeName: "CookieConsent",
  summary:
    "Asks a visitor which cookies a site may set, and hands back the answer. A strip that leaves the page usable, with the choices behind a customize button, or a modal dialog that waits for a choice. Storing the answer is yours.",
  useWhen: [
    "The site sets cookies that need a visitor's agreement before they are used.",
    "A visitor should be able to allow some kinds of cookie and refuse others.",
    "A visitor comes back to change an earlier choice, from a link such as Cookie settings.",
  ],
  avoid: [
    {
      text: "News for every visitor, such as a release or an event.",
      instead: ["banner"],
    },
    {
      text: "Confirming one risky action before it happens.",
      instead: ["alert-dialog"],
    },
    {
      text: "Settings a signed-in reader changes on a page of their own.",
      instead: ["switch"],
    },
    {
      text: "A site that only sets the cookies it needs to work, which has nothing to ask.",
    },
  ],
  guidance: [
    {
      do: "Give reject and accept the same words in kind, such as Reject all and Accept all.",
      dont: "Name accept plainly and hide refusing behind a vague label such as Maybe later.",
      example: "plain-labels",
    },
    {
      do: "Say what each kind of cookie does for the visitor, in a sentence.",
      dont: "List categories by name alone, so the visitor has to guess what Analytics means.",
      example: "describe-categories",
    },
    {
      do: "Start every optional category off, and let the visitor turn it on.",
      dont: "Start optional categories on, so that saving without reading agrees to everything.",
    },
    {
      do: "Use the banner when the page can be read before choosing, and pin it clear of the content.",
      dont: "Block the whole page with the dialog when nothing on it depends on the answer.",
    },
    {
      do: "Remember the answer, and offer a link that brings the choices back.",
      dont: "Ask again on every visit, or leave no way to change a choice once it is made.",
    },
  ],
  accessibility: [
    "The banner is a region named Cookie consent, so a screen reader can find it and skip it. Change the name with `regionLabel`, or pass `aria-label`.",
    "Reject and accept are the same button at the same size, side by side, so refusing takes no more effort than agreeing.",
    "The dialog variant keeps focus inside it and does not close on Escape or a click outside. The preferences dialog does, and returns focus to the customize button.",
    "A required category's switch is on and disabled. Use its description to say why it can't be turned off.",
  ],
  content: [
    "Keep the message to a sentence or two, and link to the full policy rather than quoting it.",
    "Name the categories for what they do, such as Analytics, and describe each in plain words.",
    "Write the save button for what it saves, such as Save choices.",
  ],
  related: [
    { slug: "banner", when: "the strip announces something rather than asking." },
    { slug: "dialog", when: "the question is not about cookies." },
    { slug: "switch", when: "one setting is turned on or off outside a consent prompt." },
  ],
};
