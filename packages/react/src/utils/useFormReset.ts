import { useEffect, useRef, useState, type RefObject } from "react";
import { trackFormReset } from "@ui-organized/core/form-reset";
import { setNativeInputValue } from "../components/DateField/setNativeInputValue.js";

/**
 * Calls `onReset` after the form around `ref` is reset (see core's
 * `trackFormReset`). The latest `onReset` runs, so it can read current props.
 *
 * `ref` is the component's root, or the input it renders: its controls are kept
 * out of the browser's reset, and `onReset` restores them through state.
 */
export function useFormReset(ref: RefObject<Element | null>, onReset: () => void): void {
  const latest = useRef(onReset);
  latest.current = onReset;
  useEffect(() => trackFormReset(ref.current, () => latest.current()), [ref]);
}

/**
 * The value a component starts with: its `value` if controlled, else its
 * `defaultValue`, read once at mount. This is what a form reset brings back.
 */
export function useStartingValue<T>(
  value: T | undefined,
  defaultValue: T | undefined,
): T | undefined {
  const [start] = useState(() => (value !== undefined ? value : defaultValue));
  return start;
}

/**
 * A native input's reset, for a component that renders one: write the starting
 * value back through the native setter and dispatch `input`, so React's own
 * `onChange` reports it, controlled or not, as for an edit. (The browser's
 * reset leaves the component's inputs alone; see `trackFormReset`.) React's
 * value tracking drops the event when nothing changed.
 */
export function useNativeInputReset(
  ref: RefObject<HTMLInputElement | HTMLTextAreaElement | null>,
  start: string | undefined,
): void {
  useFormReset(ref, () => {
    const input = ref.current;
    if (input instanceof HTMLInputElement) setNativeInputValue(input, start ?? "");
    else if (input) {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(
        input,
        start ?? "",
      );
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
}

/**
 * A form reset for a component whose zag machine does not track one itself
 * (zag 1.49.2: angle slider, combobox, date picker, editable, file upload, pin
 * input, signature pad). Rendered inside the Ark `Root`, so `useApi`, that
 * machine's context hook, reaches its API; `root` is the Root's element, which
 * finds the form. `onReset` puts the value back through the API, so the
 * machine reports it to `onValueChange` whether or not the value is controlled.
 */
export function MachineReset<Api>({
  useApi,
  root,
  onReset,
}: {
  useApi: () => Api;
  root: RefObject<Element | null>;
  onReset: (api: Api) => void;
}): null {
  const api = useApi();
  useFormReset(root, () => onReset(api));
  return null;
}
