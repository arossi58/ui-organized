import type { HTMLAttributes, ReactElement, ReactNode } from "react";
import type {
  BlockSettingsLayout,
  BlockSettingsStatus,
  BlockSettingsStatusMessagesData,
  BlockSettingsVariant,
} from "@ui-organized/blocks-core";

export interface SettingsSectionProps extends Omit<HTMLAttributes<HTMLElement>, "title"> {
  /** The group's title, and the section's accessible name. */
  title: ReactNode;
  /** A sentence under the title, saying what the settings change. */
  description?: ReactNode;
  /** The title's heading level. Defaults to 2. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** Beside the heading: a status tag, or one small action. */
  actions?: ReactNode;
  /**
   * `default` draws the group on the page. `card` draws it in a Card.
   * `danger` is a Card in the destructive colours, for an action that can't be
   * undone; it has no save footer, and its action goes in `footer`. Defaults
   * to `default`.
   */
  variant?: BlockSettingsVariant;
  /**
   * `side` sets the heading beside the controls once the section is 45rem
   * wide, and above them narrower. `stacked` always sets it above. Defaults to
   * `side`.
   */
  layout?: BlockSettingsLayout;
  /** The controls. The block draws no fields of its own. */
  children?: ReactNode;
  /**
   * Where the save is, which the caller sets: nothing to save (`idle`),
   * unsaved changes (`dirty`), a save running (`saving`), `saved`, or failed
   * (`error`). The save button is disabled when `idle` and busy when `saving`;
   * the reset button is disabled unless there is something to put back.
   * Defaults to `idle`.
   */
  status?: BlockSettingsStatus;
  /** The save button's text. The save footer shows only when this is given. */
  saveLabel?: ReactNode;
  /** Runs when the save button is pressed, or the section's form is submitted. Saving is the caller's. */
  onSettingsSave?: () => void;
  /** The reset button's text, such as "Cancel". The button shows only when this is given. */
  resetLabel?: ReactNode;
  /** Runs when the reset button is pressed. Putting the values back is the caller's. */
  onSettingsReset?: () => void;
  /**
   * The footer's line for `dirty`, `saved` and `error`, such as "Unsaved
   * changes". There are no defaults: a status without a message says nothing.
   * Each is announced when it arrives, an `error` at once.
   */
  statusMessages?: BlockSettingsStatusMessagesData;
  /**
   * Wraps the controls and the footer in a `<form>`, so Enter in a field
   * saves. The submit is prevented, and reported through `onSettingsSave`.
   * Defaults to false.
   */
  form?: boolean;
  /**
   * At the start of the footer: a note such as "Changes apply to everyone".
   * In a `danger` section, the action itself: the caller's Button, which opens
   * their own confirmation.
   */
  footer?: ReactNode;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
