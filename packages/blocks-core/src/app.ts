/**
 * Wave 5's account and admin blocks (AuthForm, SettingsSection,
 * BillingOverview, ProfileHeader, ResourcePage, DashboardPanel and
 * ServiceStatus): their variants, and the data their lists are made of, with
 * every text field a `string`.
 *
 * The same convention as the other contract files (`data.ts`, `showcase.ts`,
 * `forms.ts`, `content.ts`, `commerce.ts`): each adapter re-exports these
 * shapes and extends them with its own slot fields and its own way to render
 * a link (BLOCKS.md, "Ports").
 *
 * These are app blocks: they sit inside a product, not on a marketing page.
 * They hold no session, call no API and store nothing. Signing in, saving,
 * paying and deleting are the caller's, reported through callbacks. Amounts
 * and dates arrive as the text to show. A block that shows a chart or a table
 * takes it as a slot.
 */

import type { BlockLinkData, BlockTestimonialAuthorData } from "./data.js";
import type { BlockContactFieldData, BlockContactMessagesData } from "./forms.js";
import type { BlockSummaryRowData } from "./commerce.js";

// ── Shared ──────────────────────────────────────────────────────────────────

/**
 * A status and the colour it is drawn in. The words are the library Tag's
 * `variant`. The library Meter's word for the caution colour is `warning`,
 * which is what `usageMeterTone` returns: its result is for a Meter, not a Tag.
 */
export type BlockStatusTone = "neutral" | "info" | "success" | "caution" | "error";

/** A figure with its label, such as "Followers" and "1,284". */
export interface BlockStatItemData {
  label: string;
  /** Formatted, as it is shown. */
  value: string;
  /** Makes the figure a link. */
  href?: string;
}

/**
 * What a block's body shows: its content (`ready`), a skeleton or a slot while
 * it loads, an empty state, or an error.
 */
export type BlockContentState = "ready" | "loading" | "empty" | "error";

// ── AuthForm ────────────────────────────────────────────────────────────────

/**
 * Which form an AuthForm is: signing in, creating an account, asking for a
 * reset link, setting a new password, or entering a one-time code.
 */
export type BlockAuthMode = "sign-in" | "sign-up" | "forgot-password" | "reset-password" | "verify";

/** How an AuthForm sits on its page: a card in the middle (`centered`) or a form beside a media panel (`split`). */
export type BlockAuthLayout = "centered" | "split";

/** Where an AuthForm's request is. `error` shows the block's error message, `success` its success message. */
export type BlockAuthStatus = "idle" | "submitting" | "error" | "success";

/**
 * One field of an AuthForm. Contact's field shape, so one renderer and one
 * set of validators serve both; `type` adds `password` and `code`.
 */
export interface BlockAuthFieldData extends Omit<
  BlockContactFieldData,
  "type" | "options" | "width"
> {
  /** `password` draws a PasswordInput; `code` draws a PinInput of `length` boxes. */
  type?: "text" | "email" | "password" | "code";
  /** `code` only: how many characters. Defaults to 6. */
  length?: number;
  /** `password` only: shows a strength meter under the field, from the block's `passwordStrength`. */
  strength?: boolean;
  /** The fewest characters the field takes. Shorter, it shows the `minLength` message. */
  minLength?: number;
  /**
   * The name of the field this one must equal, such as `password` on a confirm
   * field. Differing, it shows the `mismatch` message. Without it, a field
   * named `confirm` must equal the form's first other `password` field.
   */
  matches?: string;
}

/**
 * The messages an AuthForm shows under a field it won't submit: Contact's two,
 * and one each for a value that is too short, a confirmation that differs and
 * a code with boxes left empty.
 */
export interface BlockAuthMessagesData extends BlockContactMessagesData {
  /** Under a field shorter than its `minLength`. `{count}` is that length. Defaults to "Use {count} or more characters." */
  minLength?: string;
  /** Under the confirm field when it differs from the password. Defaults to "The passwords do not match." */
  mismatch?: string;
  /** Under a `code` field with boxes left empty. Defaults to "Enter the whole code." */
  code?: string;
}

/** A link beside an AuthForm's fields or under its button, such as "Forgot password?". */
export type BlockAuthLinkData = BlockLinkData;

/** How strong a password is, as the caller's own check judges it. */
export interface BlockPasswordStrengthData {
  /** From 0 (none) to 4 (strong). */
  score: 0 | 1 | 2 | 3 | 4;
  /** The words for it, such as "Fair". Read with the meter. */
  label: string;
}

/** What an AuthForm hands the caller on submit: its mode and the values by field name. */
export interface BlockAuthSubmission {
  mode: BlockAuthMode;
  /** Trimmed, except a password or a code, which is handed over exactly as typed. */
  values: Record<string, string>;
  /** The "remember me" box, when the form has one. */
  remember?: boolean;
}

// ── SettingsSection ─────────────────────────────────────────────────────────

/**
 * How a SettingsSection is drawn: a heading beside its controls (`default`),
 * the same inside a card (`card`), or a card marked as destructive (`danger`).
 */
export type BlockSettingsVariant = "default" | "card" | "danger";

/** Where a SettingsSection's save is: nothing to save, unsaved changes, saving, saved, or failed. */
export type BlockSettingsStatus = "idle" | "dirty" | "saving" | "saved" | "error";

/** How a SettingsSection arranges itself: the heading beside its controls where there is room (`side`), or always above them (`stacked`). */
export type BlockSettingsLayout = "side" | "stacked";

/**
 * A SettingsSection footer's line for each status that has one. `idle` and
 * `saving` say nothing. There are no defaults: a status without a message says
 * nothing.
 */
export interface BlockSettingsStatusMessagesData {
  dirty?: string;
  saved?: string;
  error?: string;
}

// ── BillingOverview ─────────────────────────────────────────────────────────

/** The plan an account is on. */
export interface BlockBillingPlanData {
  name: string;
  /** Formatted, such as "£24". */
  price?: string;
  /** After the price, such as "per month". */
  period?: string;
  /** A sentence under the name, such as "Renews on 1 May 2026". */
  description?: string;
  /** A short label beside the name, such as "Trial". */
  badge?: string;
  badgeTone?: BlockStatusTone;
  /** What the plan includes, as short lines. */
  features?: string[];
}

/** One metered allowance, such as seats or storage. */
export interface BlockUsageMeterData {
  /** A stable key. Defaults to the label. */
  id?: string;
  label: string;
  /** How much is used, as a number, for the meter. */
  value: number;
  /** The allowance, as a number. Without it the meter is not drawn, only the text. */
  max?: number;
  /** The same as text, such as "8 of 10 seats". Always shown, with or without the meter. */
  valueLabel: string;
  /** A line under the meter, such as "Resets on 1 May". */
  description?: string;
}

/** The saved way of paying, as a summary. Never a card number in full, and never a field. */
export interface BlockPaymentMethodData {
  /** Such as "Visa ending 4242". */
  label: string;
  /** Such as "Expires 08/27". */
  detail?: string;
  /** A registered icon's name. */
  icon?: string;
  /** A short label, such as "Expiring soon". */
  badge?: string;
  badgeTone?: BlockStatusTone;
}

/** An amount due or coming, as rows. The order summary's row shape. */
export type BlockBillingRowData = BlockSummaryRowData;

/** The next invoice: its rows, its total and a line under them. */
export interface BlockBillingUpcomingData {
  /** The card's title, such as "Next invoice". */
  title: string;
  /** What makes the total up, in the order it is read. */
  rows?: BlockBillingRowData[];
  /** The last row, drawn heavier. */
  total: BlockBillingRowData;
  /** A line under the total, such as "Charged on 1 May to the card on file". */
  note?: string;
}

// ── ProfileHeader ───────────────────────────────────────────────────────────

/** How a ProfileHeader is drawn: an avatar over a cover image (`cover`) or on its own (`plain`). */
export type BlockProfileHeaderLayout = "cover" | "plain";

/** Who a ProfileHeader shows. The testimonial author's shape, with what a profile adds. */
export interface BlockProfileData extends BlockTestimonialAuthorData {
  /** A handle or email under the name, such as "@rowan". */
  handle?: string;
  /** A sentence or two about them. */
  bio?: string;
  /** A short label beside the name, such as "Admin". */
  badge?: string;
  badgeTone?: BlockStatusTone;
  /** Short facts in a row, such as a place or a joined date. Each may carry an icon's name. */
  details?: { label: string; icon?: string; href?: string }[];
}

// ── ResourcePage ────────────────────────────────────────────────────────────

/** What a ResourcePage's table region shows: the table, or a slot in its place. */
export type BlockResourcePageState = BlockContentState;

/** Which panel of a ResourcePage is open over the list. */
export type BlockResourcePanel = "none" | "edit" | "delete";

/** A saved view of a ResourcePage's list, drawn as a tab, such as "All" or "Unpaid". */
export interface BlockResourceViewData {
  id: string;
  label: string;
  /** How many records it holds, shown after the label. */
  count?: number;
}

// ── DashboardPanel ──────────────────────────────────────────────────────────

/** What a DashboardPanel's body shows: its content, a skeleton, an empty state, or an error. */
export type BlockDashboardPanelState = BlockContentState;

/** One choice of a DashboardPanel's range control, such as "7 days". */
export interface BlockRangeOptionData {
  value: string;
  label: string;
}

/** A DashboardPanel's range control: its choices, and its accessible name. */
export interface BlockDashboardRangeData {
  /** The choices, such as "7 days", "30 days" and "12 months". */
  options: BlockRangeOptionData[];
  /** The control's accessible name, such as "Period". Not drawn. */
  label: string;
}

/** A headline figure in a DashboardPanel's header. */
export interface BlockPanelStatData {
  label: string;
  /** Formatted. */
  value: string;
  /** How it moved, formatted, such as "+12%". */
  change?: string;
  /** The direction it moved, for the change's icon and its hidden word. */
  trend?: "up" | "down" | "flat";
  /** Whether that movement is good news, for the change's colour. Defaults to `up` being good. */
  sentiment?: "positive" | "negative" | "neutral";
}

// ── ServiceStatus ───────────────────────────────────────────────────────────

/** How a service, or everything together, is doing. */
export type BlockServiceState =
  | "operational"
  | "degraded"
  | "partial-outage"
  | "major-outage"
  | "maintenance";

/** One day (or other slice) of a service's history, drawn as a tick. */
export interface BlockUptimeTickData {
  state: BlockServiceState | "no-data";
  /** What the tick stands for, read in its tooltip, such as "3 March: 14 minutes degraded". */
  label: string;
}

/** One service on a status page. */
export interface BlockServiceData {
  id: string;
  name: string;
  description?: string;
  state: BlockServiceState;
  /** Its uptime as text, such as "99.98% over 90 days". */
  uptime?: string;
  /** Its history, oldest first. */
  ticks?: BlockUptimeTickData[];
}

/** One update in an incident's story. */
export interface BlockIncidentUpdateData {
  /** The stage, such as "Investigating" or "Resolved". */
  status: string;
  /** What happened. */
  text: string;
  /** When, as it is shown. */
  date: string;
  /** The same moment for machines, as an ISO string. */
  dateTime?: string;
}

/** An incident or a planned maintenance window. */
export interface BlockIncidentData {
  id: string;
  title: string;
  /** How bad it is or was. */
  state: BlockServiceState;
  /** A short label for where it stands, such as "Resolved". */
  status?: string;
  /** The names of the services it touched. */
  services?: string[];
  /** Newest first. */
  updates: BlockIncidentUpdateData[];
}
