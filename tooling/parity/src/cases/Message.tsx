import type { ComponentType } from "react";
import { Bubble as RBubble, Message as RMessage } from "@ui-organized/react";
import MessageFixture from "../fixtures/MessageFixture.svelte";
import VueMessageFixture from "../fixtures/vue/MessageFixture.vue";
import type { ParitySpec } from "./spec.js";

/**
 * Flags for what JSON props cannot carry, fixed in every library: `avatar` (a
 * span), `header` (a span), `footer` (a button) and `second`, a second Bubble.
 * The first Bubble takes `bubbleVariant` and no side, so it shows the side the
 * Message hands down.
 */
const spec: ParitySpec = {
  component: "Message",
  react: ({ avatar, header, footer, second, bubbleVariant, ...p }) => (
    <RMessage
      {...(p as any)}
      avatar={avatar ? <span className="parity-avatar">JL</span> : undefined}
      header={header ? <span>Jordan, 10:41</span> : undefined}
      footer={footer ? <button type="button">Copy</button> : undefined}
    >
      <RBubble variant={bubbleVariant}>Hi there.</RBubble>
      {second ? <RBubble variant={bubbleVariant}>How can I help?</RBubble> : null}
    </RMessage>
  ),
  svelte: MessageFixture as unknown as ComponentType<any>,
  vue: VueMessageFixture as unknown as ComponentType<any>,
  stylesheets: ["Message/Message.css"],
  cases: [
    { name: "start", props: {} },
    { name: "end", props: { align: "end", bubbleVariant: "brand" } },
    { name: "avatar and header", props: { avatar: true, header: true } },
    { name: "footer", props: { align: "end", footer: true, bubbleVariant: "brand" } },
    { name: "two bubbles", props: { avatar: true, second: true } },
  ],
};

export default spec;
