import { useState } from "react";
import { mergeContactErrors } from "@ui-organized/blocks-core";

/** The caller's errors as a value, so a new object with the same errors is not news. */
const errorsKey = (errors: Record<string, string> | undefined) =>
  JSON.stringify(Object.entries(errors ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** The errors a form built from data shows, and the two ways they change. */
export interface FieldErrors {
  /** Every error to show, by field name: the form's own, with the caller's over them. */
  shown: Record<string, string>;
  /** Replace the form's own errors, as a submit does with what it found. */
  setOwn: (errors: Record<string, string>) => void;
  /** The reader changed `name`: its own error goes, and the caller's is answered. */
  answer: (name: string) => void;
}

/**
 * The errors Contact and Checkout show under their fields: the block's own,
 * from its last submit, with the caller's (a server's, say) over them. Either
 * leaves its field when the field changes, and the caller's come back only
 * when the caller sends different ones.
 */
export function useFieldErrors(errors: Record<string, string> | undefined): FieldErrors {
  const [ownErrors, setOwnErrors] = useState<Record<string, string>>({});
  const callerKey = errorsKey(errors);
  const [dismissed, setDismissed] = useState<{ key: string; names: string[] }>({
    key: callerKey,
    names: [],
  });
  const shown = mergeContactErrors(
    ownErrors,
    errors,
    dismissed.key === callerKey ? dismissed.names : [],
  );

  const answer = (name: string) => {
    setOwnErrors((current) => {
      if (!(name in current)) return current;
      const { [name]: _cleared, ...rest } = current;
      return rest;
    });
    setDismissed((current) => {
      const names = current.key === callerKey ? current.names : [];
      return names.includes(name) && current.key === callerKey
        ? current
        : { key: callerKey, names: [...names, name] };
    });
  };

  return { shown, setOwn: setOwnErrors, answer };
}
