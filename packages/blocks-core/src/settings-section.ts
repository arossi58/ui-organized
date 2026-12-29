/**
 * SettingsSection: one titled group of settings, its heading beside or above
 * its controls, with a footer that knows whether there are unsaved changes.
 *
 * The recipe for the block's root and the footer's pure logic, shared by every
 * adapter, so a status disables the same buttons and says the same line in all
 * four frameworks. The markup each adapter renders is written out at the top
 * of `styles/settings-section.css`.
 *
 * The block draws no fields and saves nothing: its controls are the caller's,
 * and saving is reported through `onSettingsSave`. The caller sets `status` as
 * its request goes.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type {
  BlockSettingsLayout,
  BlockSettingsStatus,
  BlockSettingsStatusMessagesData,
  BlockSettingsVariant,
} from "./app.js";
import { blockFirstFocusable, blockFocusableBeside, type BlockFocusElement } from "./focus.js";

/** The statuses a SettingsSection's footer has a line for. `idle` and `saving` say nothing. */
export type BlockSettingsMessageKey = keyof BlockSettingsStatusMessagesData;

/** A SettingsSection's root: plain, in a card, or a card in the destructive colours; and where its heading sits. */
export const blockSettingsSectionStyles = cva("block-settings-section", {
  variants: {
    variant: {
      default: "block-settings-section--default",
      card: "block-settings-section--card",
      danger: "block-settings-section--danger",
    } satisfies Record<BlockSettingsVariant, string>,
    layout: {
      side: "block-settings-section--side",
      stacked: "block-settings-section--stacked",
    } satisfies Record<BlockSettingsLayout, string>,
  },
  defaultVariants: { variant: "default", layout: "side" },
});

export type BlockSettingsSectionVariants = VariantProps<typeof blockSettingsSectionStyles>;

/** Whether a SettingsSection is drawn in a Card: `card` and `danger` are. */
export function settingsInCard(variant: BlockSettingsVariant | undefined): boolean {
  return variant === "card" || variant === "danger";
}

/**
 * Whether the section has its save footer: when it has a save label, and is
 * not a `danger` section, whose one action is the caller's own.
 */
export function settingsHasSave(
  variant: BlockSettingsVariant | undefined,
  hasSaveLabel: boolean,
): boolean {
  return hasSaveLabel && variant !== "danger";
}

/**
 * Whether the save button is disabled: only while there is nothing to save
 * (`idle`). While `saving` it is busy instead, which keeps its focus, and
 * after `saved` or `error` it stays pressable, so focus is never dropped from
 * a button the reader has just pressed.
 */
export function settingsSaveDisabled(status: BlockSettingsStatus | undefined): boolean {
  return (status ?? "idle") === "idle";
}

/** Whether the save button shows its request running: while `saving`. */
export function settingsSaving(status: BlockSettingsStatus | undefined): boolean {
  return status === "saving";
}

/**
 * Whether the reset button is disabled: when there is nothing to put back
 * (`idle`, `saved`), and while a save is running.
 */
export function settingsResetDisabled(status: BlockSettingsStatus | undefined): boolean {
  const now = status ?? "idle";
  return now === "idle" || now === "saved" || now === "saving";
}

/**
 * Whether a press of save, or Enter in the section's form, is reported: not
 * while there is nothing to save, and not while a save is running.
 */
export function settingsCanSave(status: BlockSettingsStatus | undefined): boolean {
  const now = status ?? "idle";
  return now !== "idle" && now !== "saving";
}

/**
 * What the footer's two live regions hold for a status: the polite one says
 * the `dirty` or `saved` line, the assertive one the `error` line, and each is
 * empty otherwise, so a line is announced when it arrives.
 */
export function settingsStatusLines(
  status: BlockSettingsStatus | undefined,
  messages?: BlockSettingsStatusMessagesData | null,
): { polite: string; assertive: string } {
  const now = status ?? "idle";
  return {
    polite: now === "dirty" || now === "saved" ? (messages?.[now] ?? "") : "",
    assertive: now === "error" ? (messages?.error ?? "") : "",
  };
}

/**
 * Where focus goes when one of the footer's buttons is disabled under it
 * (`blockFocusFallback`): the section's first control, else the nearest
 * thing Tab can reach. Reset disables itself once the caller has put the
 * values back and set `status` to `idle`, with focus still on it, and the
 * controls are what the reader came to change. `null` for anything outside
 * the footer's buttons.
 */
export function settingsFocusFallback(lost: BlockFocusElement): BlockFocusElement | null {
  if (lost.closest(".block-settings-section__buttons") == null) return null;
  const section = lost.closest(".block-settings-section") as BlockFocusElement | null;
  const controls = section?.querySelectorAll(".block-settings-section__controls")[0] as
    | BlockFocusElement
    | undefined;
  return blockFirstFocusable(controls) ?? blockFocusableBeside(lost);
}
