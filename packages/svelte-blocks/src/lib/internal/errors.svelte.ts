import { mergeContactErrors } from "@ui-organized/blocks-core";

/** The caller's errors as a value, so a new object with the same errors is not news. */
const errorsKey = (errors: Record<string, string> | undefined) =>
  JSON.stringify(Object.entries(errors ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** The errors a form built from data shows, and the two ways they change. */
export interface FieldErrors {
  /** Every error to show, by field name: the form's own, with the caller's over them. */
  readonly shown: Record<string, string>;
  /** Replace the form's own errors, as a submit does with what it found. */
  setOwn: (errors: Record<string, string>) => void;
  /** The reader changed `name`: its own error goes, and the caller's is answered. */
  answer: (name: string) => void;
}

/**
 * The errors Contact and Checkout show under their fields: the block's own,
 * from its last submit, with the caller's (a server's, say) over them. Either
 * leaves its field when the field changes, and the caller's come back only
 * when the caller sends different ones. `read` is the block's `errors` prop.
 * React's `useFieldErrors` is the same.
 */
export function fieldErrors(read: () => Record<string, string> | undefined): FieldErrors {
  let ownErrors = $state.raw<Record<string, string>>({});
  const callerKey = $derived(errorsKey(read()));
  let dismissed = $state.raw<{ key: string; names: string[] }>({
    key: errorsKey(read()),
    names: [],
  });
  const shown = $derived(
    mergeContactErrors(ownErrors, read(), dismissed.key === callerKey ? dismissed.names : []),
  );

  return {
    get shown() {
      return shown;
    },
    setOwn(errors) {
      ownErrors = errors;
    },
    answer(name) {
      if (name in ownErrors) {
        const { [name]: _cleared, ...others } = ownErrors;
        ownErrors = others;
      }
      const names = dismissed.key === callerKey ? dismissed.names : [];
      if (!(names.includes(name) && dismissed.key === callerKey)) {
        dismissed = { key: callerKey, names: [...names, name] };
      }
    },
  };
}
