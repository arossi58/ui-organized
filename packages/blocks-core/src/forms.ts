/**
 * Wave 2's forms and pages (Contact, Locations, Wizard, CookieConsent,
 * StatusPage and Reviews): their variants, and the data their lists are made
 * of, with every text field a `string`.
 *
 * The same convention as `data.ts` and `showcase.ts`: each adapter re-exports
 * these shapes and extends them with its own slot fields and its own way to
 * render a link (BLOCKS.md, "Ports"). Anything that holds markup stays out of
 * here.
 */

import type { BlockActionData, BlockLinkData, BlockTestimonialAuthorData } from "./data.js";

// ── Contact ─────────────────────────────────────────────────────────────────

/**
 * How a Contact block arranges itself: the heading and the ways to get in
 * touch beside the form (`split`), everything in one centred column
 * (`stacked`), or the ways to get in touch as a row of cards over the form
 * (`cards`).
 */
export type BlockContactLayout = "split" | "stacked" | "cards";

/** The control a Contact field is drawn with. */
export type BlockContactFieldType = "text" | "email" | "tel" | "url" | "textarea" | "select";

/** One choice in a Contact `select` field, or one of its topics. */
export interface BlockContactOptionData {
  /** What the form submits. */
  value: string;
  /** The visible text. */
  label: string;
}

/** One field of a Contact form. The block holds its value and validates it. */
export interface BlockContactFieldData {
  /** The key its value is submitted under, and the control's `name`. */
  name: string;
  /** The field's label. */
  label: string;
  /** Defaults to `text`. An `email` field is also checked for an address's shape. */
  type?: BlockContactFieldType;
  /** Whether it must be filled in before the form submits. */
  required?: boolean;
  placeholder?: string;
  /** Help under the control. */
  description?: string;
  /** The browser's autofill hint, such as `name`, `email` or `organization`. */
  autoComplete?: string;
  /** A `select` field's choices. */
  options?: BlockContactOptionData[];
  /** Half the form's width where there is room, so two sit side by side. Defaults to `full`. */
  width?: "full" | "half";
  /** The value it starts with, and returns to when the form resets. */
  defaultValue?: string;
}

/**
 * The question above a Contact form's fields that sorts the message, such as
 * "What is this about?", answered with a SegmentedControl.
 */
export interface BlockContactTopicsData {
  /** The key the chosen topic is submitted under. Defaults to `topic`. */
  name?: string;
  /** The group's accessible name, which is not drawn. */
  label: string;
  options: BlockContactOptionData[];
}

/** A way to get in touch beside or above the form: an address, a number, an office. */
export interface BlockContactMethodData {
  /** A stable key. Defaults to the title. */
  id?: string;
  /** A registered icon's name. */
  icon?: string;
  /** What it is, such as "Email" or "Sales". */
  title: string;
  /** A line under the title, such as its hours. */
  description?: string;
  /** The address or number itself, as a link (`mailto:`, `tel:`). */
  action?: BlockLinkData;
}

/** Where a Contact form is in sending. The caller sets it; the block only shows it. */
export type BlockContactStatus = "idle" | "submitting" | "success" | "error";

/**
 * The messages a Contact form shows under a field it won't submit. They have
 * English defaults, as screen-reader strings do, because a form that validates
 * has to be able to say why.
 */
export interface BlockContactMessagesData {
  /** Under a required field left empty. Defaults to "This field is required." */
  required?: string;
  /** Under an `email` field that isn't an address. Defaults to "Enter a valid email address." */
  email?: string;
}

/** What a Contact form hands its caller when it submits. */
export interface BlockContactSubmission {
  /** Each field's trimmed value by name, plus the topic under its own name. */
  values: Record<string, string>;
  /** Whether the hidden honeypot field was filled in, which a person never does. */
  trapped: boolean;
  /** Milliseconds from the form mounting to this submission. Very small means a script. */
  elapsedMs: number;
}

// ── Locations ───────────────────────────────────────────────────────────────

/**
 * How a Locations block arranges itself: the list beside the map (`split`) or
 * the map above the list (`stacked`).
 */
export type BlockLocationsLayout = "split" | "stacked";

/** One line of a location's details: its hours, its phone number. */
export interface BlockLocationDetailData {
  /** What the line is, such as "Hours". */
  label: string;
  /** The value as it is shown. */
  value: string;
  /** Makes the value a link, such as `tel:` or `mailto:`. */
  href?: string;
}

/** One place in a Locations block. */
export interface BlockLocationData {
  /** A stable key, and the value the block's `selected` names. Defaults to the name. */
  id?: string;
  /** The place's name, such as "Lisbon studio". */
  name: string;
  /** The postal address, one string per line. */
  address?: string[];
  /** Lines under the address, drawn as a DescriptionList. */
  details?: BlockLocationDetailData[];
  /** A link under the details, such as "Get directions". */
  action?: BlockLinkData;
}

// ── Wizard ──────────────────────────────────────────────────────────────────

/**
 * How a Wizard block arranges itself: the step indicator across the top
 * (`stacked`) or down the side from the `md` breakpoint (`sidebar`).
 */
export type BlockWizardLayout = "stacked" | "sidebar";

/** One step of a Wizard. Each adapter adds the step's content as a slot. */
export interface BlockWizardStepData {
  /** A stable key, and the value the block's `step` names. */
  id: string;
  /** The step's name in the indicator, and the heading over its content. */
  title: string;
  /** A line under the heading. */
  description?: string;
  /** Marks the step as skippable in the indicator, with the block's `optionalLabel`. */
  optional?: boolean;
}

/**
 * Which way a Wizard is moving when it asks whether it may leave a step. Going
 * `back` never asks today; the value is reserved.
 */
export type BlockWizardDirection = "next" | "back" | "complete";

// ── CookieConsent ───────────────────────────────────────────────────────────

/**
 * How a CookieConsent block asks: a strip that doesn't block the page, with
 * its choices behind a "customize" button (`banner`), or a modal dialog with
 * the choices in it (`dialog`).
 */
export type BlockCookieConsentVariant = "banner" | "dialog";

/** One kind of cookie a visitor can allow or refuse. */
export interface BlockConsentCategoryData {
  /** The key its choice is saved under. */
  id: string;
  /** The category's name, such as "Analytics". */
  label: string;
  /** What it is used for. */
  description?: string;
  /** Always on, and its switch can't be turned off: the cookies a site can't work without. */
  required?: boolean;
}

/** A visitor's choices: each category's id, and whether it is allowed. */
export type BlockConsentData = Record<string, boolean>;

/** Which button saved a visitor's choices. */
export type BlockConsentSource = "accept" | "reject" | "save";

// ── StatusPage ──────────────────────────────────────────────────────────────

/**
 * What a StatusPage block is reporting. It sets the icon, its colour and how
 * the page is announced, and nothing about the copy: a page that wasn't found
 * (`not-found`), something that failed (`error`), something that worked
 * (`success`), or a planned outage (`maintenance`).
 */
export type BlockStatusPageStatus = "not-found" | "error" | "success" | "maintenance";

/**
 * How a StatusPage block arranges itself: one centred column (`centered`) or
 * the text beside its media (`split`).
 */
export type BlockStatusPageLayout = "centered" | "split";

/** A button under a StatusPage's text, such as "Back to home". */
export type BlockStatusPageActionData = BlockActionData;

// ── Reviews ─────────────────────────────────────────────────────────────────

/**
 * How a Reviews block arranges itself: the summary above the list (`stacked`)
 * or beside it from the `md` breakpoint (`split`).
 */
export type BlockReviewsLayout = "stacked" | "split";

/** The ratings behind a Reviews block's summary. The block does no fetching or averaging. */
export interface BlockReviewSummaryData {
  /** The mean rating, such as 4.6. */
  average: number;
  /** How many ratings it is the mean of. */
  count: number;
  /**
   * How many ratings each score got, from the highest score to the lowest
   * (five stars first). Without it, the summary shows no distribution.
   */
  distribution?: number[];
}

/** One review. */
export interface BlockReviewItemData {
  /** A stable key. Defaults to the author's name and the date. */
  id?: string;
  author: BlockTestimonialAuthorData;
  /** The score it gave, out of the block's `max`. */
  rating: number;
  /** A headline over the review. */
  title?: string;
  /** The review itself. */
  body: string;
  /** When it was written, as it is shown, such as "3 March 2026". */
  date?: string;
  /** The same date for machines, as an ISO string, for the `<time>` element. */
  dateTime?: string;
  /** A short label beside the author, such as "Verified purchase". */
  badge?: string;
}
