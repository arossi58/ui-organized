import { useCallback, useRef, useState } from "react";

/**
 * A value that is either controlled by the parent or held here, the usual
 * `value` / `defaultValue` / `onChange` triple. Whether it is controlled is
 * decided once, on first render, so a parent cannot switch modes mid-life.
 */
export function useControlled<T>(
  controlled: T | undefined,
  defaultValue: T,
  onChange?: (value: T) => void,
): [T, (next: T) => void] {
  const isControlled = useRef(controlled !== undefined).current;
  const [own, setOwn] = useState(defaultValue);
  const value = isControlled ? (controlled as T) : own;
  const set = useCallback(
    (next: T) => {
      if (!isControlled) setOwn(next);
      onChange?.(next);
    },
    [isControlled, onChange],
  );
  return [value, set];
}
