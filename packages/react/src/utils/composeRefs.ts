import {
  useCallback,
  type MutableRefObject,
  type ReactElement,
  type Ref,
  type RefCallback,
} from "react";

/** One ref callback that hands the node to every ref given. */
export function composeRefs<T>(...refs: ReadonlyArray<Ref<T> | undefined>): RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (typeof ref === "function") ref(node);
      else if (ref != null) (ref as MutableRefObject<T | null>).current = node;
    }
  };
}

/**
 * `composeRefs`, kept stable while the refs are, so React does not detach and
 * reattach the node on every render. For a component that holds its own ref to
 * an element and also forwards the caller's to it.
 */
export function useComposedRefs<T>(...refs: ReadonlyArray<Ref<T> | undefined>): RefCallback<T> {
  // The refs are the dependencies; a ref object's identity is stable.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useCallback(composeRefs(...refs), refs);
}

/**
 * The ref an element was created with. React 18 keeps it on the element, React
 * 19 in its props, and reading `element.ref` in 19 warns, so props come first.
 */
export function elementRef<T>(element: ReactElement): Ref<T> | undefined {
  return (
    (element.props as { ref?: Ref<T> }).ref ??
    (element as unknown as { ref?: Ref<T> }).ref ??
    undefined
  );
}
