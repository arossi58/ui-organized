import { useEffect, useRef, useState } from "react";
import type { SettingsSectionProps } from "@ui-organized/react-blocks";

type Status = NonNullable<SettingsSectionProps["status"]>;

/** How long a pretend save takes. Long enough to see the button busy. */
export const SAVE_MS = 700;

interface Options {
  /** Whether the section's values differ from what was last saved. */
  dirty: boolean;
  /**
   * Changes whenever a value does, such as the values as JSON. An edit after
   * a save or a failure puts the section back to plain "unsaved changes".
   */
  changeKey: string;
  /** Checks the fields before anything is sent. Return false to stop the save. */
  validate?: () => boolean;
  /**
   * The server's answer, asked once the request "returns". Return false for a
   * failure. Defaults to success.
   */
  respond?: () => boolean;
  /** Fails the first save, and only the first, so the error state can be seen. */
  failFirst?: boolean;
  /** Takes the values as saved. Runs only on success. */
  commit: () => void;
}

/**
 * The save behind one SettingsSection: the block shows `status`, and this
 * holds it. Nothing is sent anywhere; a timer stands in for the request.
 *
 * `save` closes over the values of the render it was called from, so what is
 * committed is what was on screen when the button was pressed, whatever is
 * typed while the request is out.
 */
export function useSettingsSave({
  dirty,
  changeKey,
  validate,
  respond,
  failFirst,
  commit,
}: Options) {
  const [phase, setPhase] = useState<"saving" | "saved" | "error" | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const failed = useRef(false);
  // Set as a save commits: a commit that changes the values itself (the
  // password form empties its fields) is not an edit, and keeps "saved".
  const committed = useRef(false);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // An edit clears the last result. A save in flight carries on.
  useEffect(() => {
    if (committed.current) return;
    setPhase((p) => (p === "saving" ? p : null));
  }, [changeKey]);
  // After the render a commit caused, edits count again.
  useEffect(() => {
    committed.current = false;
  });

  const status: Status =
    phase === "saving"
      ? "saving"
      : phase === "error"
        ? "error"
        : dirty
          ? "dirty"
          : phase === "saved"
            ? "saved"
            : "idle";

  const save = () => {
    if (phase === "saving") return;
    if (validate && !validate()) return;
    setPhase("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      const refused = failFirst && !failed.current;
      failed.current = true;
      if (refused || (respond && !respond())) {
        setPhase("error");
        return;
      }
      committed.current = true;
      commit();
      setPhase("saved");
    }, SAVE_MS);
  };

  /** After the page has put its values back: forget the last result. */
  const reset = () => setPhase((p) => (p === "saving" ? p : null));

  return { status, save, reset };
}
