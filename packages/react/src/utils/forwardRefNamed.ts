import {
  forwardRef,
  type ForwardRefExoticComponent,
  type ForwardRefRenderFunction,
  type PropsWithoutRef,
  type RefAttributes,
} from "react";

/**
 * `forwardRef`, with the component's export name as its `displayName`, set
 * inside one call rather than in a statement after it.
 *
 * `Button.displayName = "Button"` at the top of a module is a side effect, so a
 * bundler has to keep Button, and everything it imports, in every app that
 * imports anything from this package. One of them, DateFieldBase, brought the
 * whole Calendar along. Called with a `@__PURE__` annotation, as each component
 * does, an unused component is dropped again:
 *
 * ```ts
 * export const Button = /* @__PURE__ *\/ forwardRefNamed<HTMLButtonElement, ButtonProps>(
 *   "Button",
 *   function Button(props, ref) { … },
 * );
 * ```
 *
 * The name is load-bearing: a `forwardRef` object has no function name, and the
 * docs registry names a story's component by its `displayName`.
 */
export function forwardRefNamed<T, P = object>(
  displayName: string,
  render: ForwardRefRenderFunction<T, PropsWithoutRef<P>>,
): ForwardRefExoticComponent<PropsWithoutRef<P> & RefAttributes<T>> {
  const component = forwardRef<T, P>(render);
  component.displayName = displayName;
  return component;
}
