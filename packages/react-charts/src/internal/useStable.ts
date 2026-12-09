import { useRef } from "react";

/**
 * `value`, or the object from the last render when it holds the same values.
 *
 * A chart's model input is a fresh object literal on every render; this keeps
 * its identity until one of its fields really changes, so the model is built
 * again only then.
 */
export function useStable<T extends object>(value: T): T {
  const ref = useRef(value);
  if (!sameFields(ref.current, value)) ref.current = value;
  return ref.current;
}

function sameFields(a: object, b: object): boolean {
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((key) =>
    Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]),
  );
}
