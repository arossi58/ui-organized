import { useState, type ComponentType } from "react";
import { Button as RButton } from "@ui-organized/react";
import { Cart as RCart } from "@ui-organized/react-blocks";
import CartFixture from "../fixtures/CartFixture.svelte";
import VueCartFixture from "../fixtures/vue/CartFixture.vue";
// The remove button's glyph resolves through the stub icon set.
import "../fixtures/reactIcons.js";
import { CART_CASES, type CartCaseProps } from "../../browser/fixtures/blockCart.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * React's fixture. `trigger` is the drawer trigger's text, and `held` plays
 * the caller: see blockCart.ts.
 */
function CartCase({ slots, trigger, held, lines, statusLabel, ...p }: CartCaseProps) {
  const [state, setState] = useState({ lines, statusLabel });
  const shown = held ? state : { lines, statusLabel };
  return (
    <RCart
      {...(p as any)}
      // `empty` is required in React; an absent slot is nothing inside its region.
      empty={null}
      {...slotProps(slots)}
      lines={shown.lines}
      statusLabel={shown.statusLabel}
      trigger={trigger != null ? <RButton intent="secondary">{trigger}</RButton> : undefined}
      onLineQuantityChange={
        held
          ? (id, quantity) =>
              setState((now) => ({
                lines: now.lines.map((line) => (line.id === id ? { ...line, quantity } : line)),
                statusLabel: `${id}: ${quantity}`,
              }))
          : undefined
      }
      onLineRemove={
        held
          ? (id) =>
              setState((now) => ({
                lines: now.lines.filter((line) => line.id !== id),
                statusLabel: `${id} removed`,
              }))
          : undefined
      }
    />
  );
}

/** Cart, as a page and as a drawer. `slots`, `trigger`, `held`: see blockCart.ts. */
const spec: ParitySpec = {
  component: "Cart",
  react: (props) => <CartCase {...(props as CartCaseProps)} />,
  svelte: CartFixture as unknown as ComponentType<any>,
  vue: VueCartFixture as unknown as ComponentType<any>,
  cases: CART_CASES,
};

export default spec;
