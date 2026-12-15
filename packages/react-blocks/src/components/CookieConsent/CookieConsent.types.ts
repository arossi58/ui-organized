import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type {
  BlockConsentCategoryData,
  BlockConsentData,
  BlockConsentSource,
  BlockCookieConsentVariant,
} from "@ui-organized/blocks-core";

/** One kind of cookie a visitor can allow or refuse. */
export type ConsentCategory = BlockConsentCategoryData;

/** A visitor's choices: each category's id, and whether it is allowed. */
export type Consent = BlockConsentData;

/** Which button saved a visitor's choices: `accept`, `reject` or `save`. */
export type ConsentSource = BlockConsentSource;

export interface CookieConsentProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /**
   * `banner` is a strip that doesn't block the page, with the switches behind
   * its customize button. It positions nothing itself: pinning it to the foot
   * of the window is the page's own CSS. `dialog` is a modal dialog with the
   * switches in it, which Escape and a click outside don't close: a visitor
   * has to choose. Defaults to `banner`.
   */
  variant?: BlockCookieConsentVariant;
  /** Whether it is showing (controlled). Closed, it renders nothing. */
  open?: boolean;
  /** Whether it starts out showing. Defaults to true. */
  defaultOpen?: boolean;
  /**
   * Runs when the block closes itself, which it does after any of its three
   * saves, always with `false`.
   */
  onOpenChange?: (open: boolean) => void;
  /** A few words over the message. The `dialog` variant's heading, and its name. */
  title?: ReactNode;
  /** What the cookies are for, in a sentence or two, usually with a link to the policy. */
  message: ReactNode;
  /**
   * The kinds of cookie, each with a switch. A `required` one is on and can't
   * be turned off; say why in its `description`.
   */
  categories: ConsentCategory[];
  /** The switches' state (controlled). A required category is on whatever this says. */
  consent?: Consent;
  /**
   * The switches' state to start from. Defaults to the required categories on
   * and the rest off.
   */
  defaultConsent?: Consent;
  /**
   * Runs when a switch is flipped, and when accept or reject changes what the
   * switches show, with every category's choice.
   */
  onConsentChange?: (consent: Consent) => void;
  /**
   * Runs when a visitor chooses: `accept` sends every category true, `reject`
   * every optional one false, and `save` the switches as they are set. Storing
   * the choice is yours, here. The block then closes itself.
   */
  onConsentSave?: (consent: Consent, source: ConsentSource) => void;
  /** The accept button's text, such as "Accept all". */
  acceptLabel: ReactNode;
  /**
   * The reject button's text, such as "Reject all". It is drawn exactly as the
   * accept button is, at the same size.
   */
  rejectLabel: ReactNode;
  /**
   * `banner` only: the text of the button that opens the switches, such as
   * "Customize". Required when a category is optional; without it the button
   * isn't drawn.
   */
  customizeLabel?: ReactNode;
  /**
   * The text of the button that saves the switches as set, such as "Save
   * choices". Required when a category is optional; without it the button
   * isn't drawn.
   */
  saveLabel?: ReactNode;
  /**
   * `banner` only: the heading of the dialog its customize button opens, and
   * that dialog's name. Required when a category is optional.
   */
  preferencesTitle?: ReactNode;
  /**
   * The name of the banner's region, unless `aria-label` or `aria-labelledby`
   * names it, and of a dialog with no heading. Defaults to "Cookie consent".
   */
  regionLabel?: string;
  /**
   * The element to render instead of the block's own `<div>`: the banner's
   * region, or the `dialog` variant's body. Its own children are replaced.
   */
  render?: ReactElement;
}
