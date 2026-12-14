import { computed, ref, type ComputedRef } from "vue";
import { mergeContactErrors } from "@ui-organized/blocks-core";

/** The caller's errors as a value, so a new object with the same errors is not news. */
const errorsKey = (errors: Record<string, string> | undefined) =>
  JSON.stringify(Object.entries(errors ?? {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)));

/** The errors a form built from data shows, and the two ways they change. */
export interface FieldErrors {
  /** Every error to show, by field name: the form's own, with the caller's over them. */
  shown: ComputedRef<Record<string, string>>;
  /** Replace the form's own errors, as a submit does with what it found. */
  setOwn: (errors: Record<string, string>) => void;
  /** The reader changed `name`: its own error goes, and the caller's is answered. */
  answer: (name: string) => void;
}

/**
 * The errors Contact and Checkout show under their fields: the block's own,
 * from its last submit, with the caller's (a server's, say) over them. Either
 * leaves its field when the field changes, and the caller's come back only
 * when the caller sends different ones. React's blocks share the same piece
 * (internal/errors.ts).
 */
export function useFieldErrors(errors: () => Record<string, string> | undefined): FieldErrors {
  const ownErrors = ref<Record<string, string>>({});
  const callerKey = computed(() => errorsKey(errors()));
  const dismissed = ref<{ key: string; names: string[] }>({ key: callerKey.value, names: [] });
  const shown = computed(() =>
    mergeContactErrors(
      ownErrors.value,
      errors(),
      dismissed.value.key === callerKey.value ? dismissed.value.names : [],
    ),
  );

  function answer(name: string) {
    if (name in ownErrors.value) {
      const { [name]: _cleared, ...rest } = ownErrors.value;
      ownErrors.value = rest;
    }
    const names = dismissed.value.key === callerKey.value ? dismissed.value.names : [];
    if (!(names.includes(name) && dismissed.value.key === callerKey.value)) {
      dismissed.value = { key: callerKey.value, names: [...names, name] };
    }
  }

  return {
    shown,
    setOwn: (found) => {
      ownErrors.value = found;
    },
    answer,
  };
}
