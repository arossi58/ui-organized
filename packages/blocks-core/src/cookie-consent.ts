/**
 * CookieConsent: its class recipe, and the arithmetic of a visitor's choices.
 *
 * Nothing here stores a choice or reads one back: every function takes the
 * categories and a record of choices and returns a new record.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type {
  BlockConsentCategoryData,
  BlockConsentData,
  BlockCookieConsentVariant,
} from "./forms.js";

/**
 * A CookieConsent's root: the strip (`banner`) or the body of its modal
 * dialog (`dialog`).
 *
 * Not a section, so it carries no section classes.
 */
export const blockCookieConsentStyles = cva("block-cookie-consent", {
  variants: {
    variant: {
      banner: "block-cookie-consent--banner",
      dialog: "block-cookie-consent--dialog",
    } satisfies Record<BlockCookieConsentVariant, string>,
  },
  defaultVariants: { variant: "banner" },
});

export type BlockCookieConsentVariants = VariantProps<typeof blockCookieConsentStyles>;

/**
 * Every category's choice, from the choices given: a required category is
 * always allowed, whatever `consent` says, and one `consent` leaves out is
 * refused. An id no category has is dropped.
 *
 * With no `consent`, this is where a visitor starts: the required categories
 * on and the rest off.
 */
export function consentDefaults(
  categories: readonly BlockConsentCategoryData[],
  consent?: BlockConsentData | null,
): BlockConsentData {
  const next: BlockConsentData = {};
  for (const category of categories) {
    next[category.id] = category.required === true || consent?.[category.id] === true;
  }
  return next;
}

/**
 * Every optional category set to `allowed`, and every required one on: what
 * "accept all" (`true`) and "reject all" (`false`) save.
 */
export function consentAll(
  categories: readonly BlockConsentCategoryData[],
  allowed: boolean,
): BlockConsentData {
  const next: BlockConsentData = {};
  for (const category of categories) {
    next[category.id] = category.required === true || allowed;
  }
  return next;
}

/**
 * `consent` with one category set to `allowed`, as a new record. A required
 * category, or an id no category has, changes nothing but still returns every
 * category's choice.
 */
export function consentToggle(
  categories: readonly BlockConsentCategoryData[],
  consent: BlockConsentData | null | undefined,
  id: string,
  allowed: boolean,
): BlockConsentData {
  const next = consentDefaults(categories, consent);
  const category = categories.find((entry) => entry.id === id);
  if (category && category.required !== true) next[id] = allowed;
  return next;
}

/**
 * Whether there is anything to choose: at least one category that isn't
 * required. Without one, a CookieConsent has no switches worth showing, so no
 * "customize" or "save" button.
 */
export function hasOptionalConsent(categories: readonly BlockConsentCategoryData[]): boolean {
  return categories.some((category) => category.required !== true);
}

/** Whether two records make the same choice for every category. */
export function consentEquals(
  categories: readonly BlockConsentCategoryData[],
  a: BlockConsentData | null | undefined,
  b: BlockConsentData | null | undefined,
): boolean {
  const left = consentDefaults(categories, a);
  const right = consentDefaults(categories, b);
  return categories.every((category) => left[category.id] === right[category.id]);
}
