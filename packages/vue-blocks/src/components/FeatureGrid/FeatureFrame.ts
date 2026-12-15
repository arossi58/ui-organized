import { h, type FunctionalComponent } from "vue";
import { Card } from "@ui-organized/vue";

/**
 * A feature's frame: a Card in the `cards` and `bento` variants, nothing in
 * `plain`, where the feature sits on the section.
 */
export const FeatureFrame: FunctionalComponent<{ card: boolean }> = (props, { slots }) =>
  props.card
    ? h(Card, { padding: "none", class: "block-feature__card" }, { default: slots.default })
    : slots.default?.();
FeatureFrame.props = { card: { type: Boolean, required: true } };
FeatureFrame.displayName = "FeatureFrame";
