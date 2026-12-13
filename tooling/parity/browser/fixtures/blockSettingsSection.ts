/**
 * The cases SettingsSection is compared in, shared by the SSR spec
 * (`src/cases`) and the browser scenarios. Playwright loads the scenarios
 * without Vite, so this file imports types and nothing else: no `.svelte` or
 * `.vue` file, and no value from a package.
 *
 * Text is passed as strings: `title`, `description`, `saveLabel`,
 * `resetLabel` and the `statusMessages`. A swapped host (React's `render`) is
 * not in these cases, because this block's own `as` means something else: see
 * below. The ports' unit tests cover it.
 *
 * ── Slot content ────────────────────────────────────────────────────────────
 *
 * The convention is blockMarketing.ts's, unchanged:
 *
 *  - `props.slots` is a `Partial<Record<string, string>>` of slot name to text.
 *    A slot's name is the block's prop name in React. SettingsSection has
 *    three: `actions` (beside the heading), `children` (the controls, the
 *    default slot) and `footer` (the start of the footer).
 *  - A slot present in `slots` renders as exactly
 *    `<div class="parity-slot" data-slot="<name>">text</div>`: that element,
 *    that class, that attribute and the text, nothing else.
 *  - A slot absent from `slots`, or a case with no `slots` at all, passes
 *    nothing.
 *  - `slots` is the fixture's to read, never a prop the block is given.
 *
 * ── Two props that are the fixture's, not the block's ───────────────────────
 *
 *  - `respond` plays the caller. The fixture holds `status` in state, starting
 *    from the case's `status` (or `idle`). When the block calls
 *    `onSettingsSave` it sets it to `respond`, and when the block calls
 *    `onSettingsReset` it sets it to `idle`, each in the same tick. Without
 *    `respond` the fixture passes `status` straight through and ignores both.
 *  - `input` is a text field's name. The fixture passes, as the block's
 *    default slot, exactly `<input class="parity-input" aria-label="<input>">`:
 *    a plain element, not the library's Input, so a scenario has somewhere to
 *    press Enter. A case has `input` or `slots.children`, never both.
 *
 * ── `as` is the block's own prop here ──────────────────────────────────────
 *
 * In the other block cases `as` stands for React's `render`. Here it is
 * SettingsSection's own `as="form"`, which wraps the controls and the footer
 * in a form so that Enter saves. Every port passes it to the block as it is.
 *
 * ── What every port has to match ───────────────────────────────────────────
 *
 * The root is a `section` named by its title's id, unless the caller names it.
 * `card` and `danger` draw `div.block-settings-section__layout` as the
 * library's Card with `padding="none"`. The footer is there when the section
 * saves (blocks-core's `settingsHasSave`: a `saveLabel`, and not `danger`) or
 * has a `footer` slot. When it saves, its two status lines are always in the
 * document, empty or not (`settingsStatusLines`): a `p[role="status"]` and a
 * `p[role="alert"]`. The buttons are the library's Button: reset
 * (`intent="secondary"`, `type="button"`, disabled by `settingsResetDisabled`)
 * then save (`loading` by `settingsSaving`, disabled by
 * `settingsSaveDisabled`, and `type="submit"` in a form). A save is reported
 * only when `settingsCanSave` allows it, from the button or from the form.
 */
import type {
  BlockSettingsLayout,
  BlockSettingsStatus,
  BlockSettingsStatusMessagesData,
  BlockSettingsVariant,
} from "@ui-organized/blocks-core";
import type { BlockCase, ParitySlots } from "./blockMarketing.js";

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** Slots: `actions`, `children`, `footer`. `respond` and `input` are the fixture's: see above. */
export type SettingsSectionCaseProps = {
  title: string;
  description?: string;
  headingLevel?: HeadingLevel;
  variant?: BlockSettingsVariant;
  layout?: BlockSettingsLayout;
  status?: BlockSettingsStatus;
  saveLabel?: string;
  resetLabel?: string;
  statusMessages?: BlockSettingsStatusMessagesData;
  as?: "form";
  "aria-label"?: string;
  slots?: ParitySlots;
  respond?: "saving" | "saved" | "error";
  input?: string;
};

const BASE = {
  title: "Profile",
  description: "How you appear to the team.",
  slots: { children: "Name and email fields" },
} satisfies SettingsSectionCaseProps;

export const SETTINGS_MESSAGES = {
  dirty: "You have unsaved changes.",
  saved: "Your changes are saved.",
  error: "We could not save your changes.",
};

const SAVES = {
  ...BASE,
  saveLabel: "Save changes",
  resetLabel: "Cancel",
  statusMessages: SETTINGS_MESSAGES,
} satisfies SettingsSectionCaseProps;

const STATUSES: BlockSettingsStatus[] = ["idle", "dirty", "saving", "saved", "error"];

export const SETTINGS_SECTION_CASES: BlockCase<SettingsSectionCaseProps>[] = [
  { name: "default", props: BASE },
  { name: "title alone", props: { title: "Profile" } },
  { name: "actions", props: { ...BASE, slots: { ...BASE.slots, actions: "On" } } },
  { name: "headingLevel/3", props: { ...BASE, headingLevel: 3 } },
  { name: "aria-label", props: { ...BASE, "aria-label": "Your profile" } },
  { name: "variant/card", props: { ...SAVES, variant: "card", status: "dirty" } },
  { name: "layout/stacked", props: { ...SAVES, layout: "stacked", status: "dirty" } },
  {
    name: "variant/card, layout/stacked",
    props: { ...BASE, variant: "card", layout: "stacked", slots: { ...BASE.slots, actions: "On" } },
  },
  ...STATUSES.map((status) => ({ name: `status/${status}`, props: { ...SAVES, status } })),
  // No words for a status: its line is there and empty.
  {
    name: "status/dirty, no messages",
    props: { ...SAVES, statusMessages: undefined, status: "dirty" },
  },
  { name: "status/error, no messages", props: { ...SAVES, statusMessages: {}, status: "error" } },
  { name: "save alone", props: { ...SAVES, resetLabel: undefined, status: "dirty" } },
  // A reset is the save footer's: without a save there is no footer.
  { name: "reset alone", props: { ...BASE, resetLabel: "Cancel", status: "dirty" } },
  // A status without a save draws nothing.
  {
    name: "status, no save",
    props: { ...BASE, status: "error", statusMessages: SETTINGS_MESSAGES },
  },
  { name: "as/form", props: { ...SAVES, as: "form", status: "dirty" } },
  // A form with nothing to save is still a form.
  { name: "as/form, no save", props: { ...BASE, as: "form" } },
  {
    name: "footer",
    props: {
      ...SAVES,
      status: "dirty",
      slots: { ...BASE.slots, footer: "Changes apply to everyone." },
    },
  },
  // A footer alone: no buttons and no status lines.
  { name: "footer alone", props: { ...BASE, slots: { ...BASE.slots, footer: "Compare plans" } } },
  {
    name: "variant/danger",
    props: {
      title: "Delete this workspace",
      description: "Its pages and its members are removed for good.",
      variant: "danger",
      slots: { footer: "Delete workspace" },
    },
  },
  // A danger section never saves, whatever it is given.
  {
    name: "variant/danger, save ignored",
    props: { ...SAVES, variant: "danger", status: "dirty", slots: { footer: "Delete workspace" } },
  },
  { name: "no children", props: { ...SAVES, slots: undefined, status: "dirty" } },
];

const FIELD = { ...SAVES, slots: undefined, input: "Full name" } satisfies SettingsSectionCaseProps;

/** Props for the scenarios that save and reset, which only a browser can. */
export const SETTINGS_SECTION_SENDS = {
  saving: { ...FIELD, status: "dirty", respond: "saving" },
  saved: { ...FIELD, status: "dirty", respond: "saved" },
  /** From `saved`, so the failure shows in the buttons: reset comes back. */
  error: { ...FIELD, status: "saved", respond: "error" },
  form: { ...FIELD, as: "form", status: "dirty", respond: "saved" },
  /** Nothing to save: a press and an Enter report nothing. */
  idle: { ...FIELD, as: "form", status: "idle", respond: "saved" },
  /** After a failure the same button tries again. */
  retry: { ...FIELD, status: "error", respond: "saved" },
} satisfies Record<string, SettingsSectionCaseProps>;
