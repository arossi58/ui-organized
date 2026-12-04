import type { ComponentType } from "react";
import { Bubble as RBubble } from "@ui-organized/react";
import BubbleFixture from "../fixtures/BubbleFixture.svelte";
import VueBubbleFixture from "../fixtures/vue/BubbleFixture.vue";
import type { ParitySpec } from "./spec.js";

/** `reactions` is a flag for one named emoji count, fixed in every library. */
const spec: ParitySpec = {
  component: "Bubble",
  react: ({ reactions, ...p }) => (
    <RBubble
      {...(p as any)}
      reactions={
        reactions ? (
          <span role="img" aria-label="2 thumbs up">
            👍 2
          </span>
        ) : undefined
      }
    >
      On its way.
    </RBubble>
  ),
  svelte: BubbleFixture as unknown as ComponentType<any>,
  vue: VueBubbleFixture as unknown as ComponentType<any>,
  stylesheets: ["Message/Message.css"],
  cases: [
    { name: "neutral", props: {} },
    { name: "brand", props: { variant: "brand" } },
    { name: "outline", props: { variant: "outline" } },
    { name: "ghost", props: { variant: "ghost" } },
    { name: "error", props: { variant: "error" } },
    { name: "end", props: { variant: "brand", align: "end" } },
    { name: "reactions", props: { reactions: true } },
  ],
};

export default spec;
