/**
 * The cases CookieConsent is compared in, shared by the SSR spec (`src/cases`)
 * and the browser scenarios. Playwright loads the scenarios without Vite, so
 * this file imports types and nothing else: no `.svelte` or `.vue` file, and
 * no value from a package. `propsOf` comes from `blockMarketing.ts`, a sibling.
 *
 * Text is passed as strings: the title and every button's label are text props
 * in the ports. The categories are blocks-core's `BlockConsentCategoryData`,
 * and `defaultConsent` its `BlockConsentData`. Callbacks are not in these
 * cases: every framework spells them its own way, so the ports' unit tests
 * cover what `onConsentSave` is sent.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is `blockMarketing.ts`'s, word for word: a case's
 * `props.slots` maps slot name to text; a slot present renders as exactly
 * `<div class="parity-slot" data-slot="<name>">text</div>`; a slot absent
 * passes nothing at all; `slots` is the fixture's to read, never a prop the
 * block is given. CookieConsent has one slot, `message`, and React requires
 * it, so it is in every case.
 *
 * ── Two lists ───────────────────────────────────────────────────────────────
 *
 * `COOKIE_CONSENT_CASES` are the banner's, which a server renders as the
 * banner itself: the SSR gate and the browser both compare them.
 *
 * `COOKIE_CONSENT_BROWSER_CASES` render nothing on a server: the `dialog`
 * variant waits for the page before it opens its modal Dialog (portalled to
 * the body), and a closed block is nothing at all. They are the browser
 * scenarios' alone, where the dialog can be waited for.
 */
import type {
  BlockConsentCategoryData,
  BlockConsentData,
  BlockCookieConsentVariant,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

/** Slots: `message` (in every case: React requires it). */
export type CookieConsentCaseProps = {
  variant?: BlockCookieConsentVariant;
  defaultOpen?: boolean;
  title?: string;
  categories: BlockConsentCategoryData[];
  defaultConsent?: BlockConsentData;
  acceptLabel: string;
  rejectLabel: string;
  customizeLabel?: string;
  saveLabel?: string;
  preferencesTitle?: string;
  regionLabel?: string;
  "aria-label"?: string;
  slots: ParitySlots;
};

const NECESSARY: BlockConsentCategoryData = {
  id: "necessary",
  label: "Necessary",
  description: "The site can't work without them.",
  required: true,
};

const CATEGORIES: BlockConsentCategoryData[] = [
  NECESSARY,
  { id: "analytics", label: "Analytics", description: "Count visits, with no names attached." },
  // No description: the item is its switch alone.
  { id: "marketing", label: "Marketing" },
];

const COPY = {
  categories: CATEGORIES,
  acceptLabel: "Accept all",
  rejectLabel: "Reject all",
  customizeLabel: "Customize",
  saveLabel: "Save choices",
  preferencesTitle: "Cookie preferences",
  slots: { message: "We use cookies to keep the site working." },
};

export const COOKIE_CONSENT_CASES: BlockCase<CookieConsentCaseProps>[] = [
  { name: "default", props: COPY },
  { name: "title", props: { ...COPY, title: "Cookies" } },
  // Nothing optional: no customize button, whatever its label.
  { name: "required only", props: { ...COPY, categories: [NECESSARY] } },
  { name: "no categories", props: { ...COPY, categories: [] } },
  // Optional categories, but no label for the button: it isn't drawn.
  { name: "no customize label", props: { ...COPY, customizeLabel: undefined } },
  { name: "region label", props: { ...COPY, regionLabel: "Privacy" } },
  // A caller's name wins over `regionLabel`.
  { name: "aria-label", props: { ...COPY, regionLabel: "Privacy", "aria-label": "Cookies" } },
  // Changes nothing until the preferences are opened: see the scenarios.
  {
    name: "defaultConsent",
    props: { ...COPY, defaultConsent: { necessary: false, marketing: true } },
  },
];

export const COOKIE_CONSENT_BROWSER_CASES: BlockCase<CookieConsentCaseProps>[] = [
  { name: "dialog", props: { ...COPY, variant: "dialog", title: "Your privacy" } },
  // Named by `regionLabel` instead of a heading.
  { name: "dialog, no title", props: { ...COPY, variant: "dialog" } },
  {
    name: "dialog, region label",
    props: { ...COPY, variant: "dialog", regionLabel: "Privacy" },
  },
  // Nothing optional: no save button, and the one switch on and disabled.
  {
    name: "dialog, required only",
    props: { ...COPY, variant: "dialog", title: "Your privacy", categories: [NECESSARY] },
  },
  {
    name: "dialog, no categories",
    props: { ...COPY, variant: "dialog", title: "Your privacy", categories: [] },
  },
  // A required category is on whatever `defaultConsent` says.
  {
    name: "dialog, defaultConsent",
    props: {
      ...COPY,
      variant: "dialog",
      title: "Your privacy",
      defaultConsent: { necessary: false, marketing: true },
    },
  },
  // Nothing at all, in either variant.
  { name: "closed", props: { ...COPY, defaultOpen: false } },
  { name: "dialog, closed", props: { ...COPY, variant: "dialog", defaultOpen: false } },
];
