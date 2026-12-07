import type { ComponentType } from "react";
import {
  Bubble as RBubble,
  Message as RMessage,
  MessageGroup as RMessageGroup,
} from "@ui-organized/react";
import MessageGroupFixture from "../fixtures/MessageGroupFixture.svelte";
import VueMessageGroupFixture from "../fixtures/vue/MessageGroupFixture.vue";
import type { ParitySpec } from "./spec.js";

/**
 * Two fixed Messages with no side of their own, so both take the group's.
 * `avatar` and `header` are flags for a span each, as in cases/Message.tsx.
 */
const spec: ParitySpec = {
  component: "MessageGroup",
  react: ({ avatar, header, ...p }) => (
    <RMessageGroup
      {...(p as any)}
      avatar={avatar ? <span className="parity-avatar">JL</span> : undefined}
      header={header ? <span>Jordan, 10:41</span> : undefined}
    >
      <RMessage>
        <RBubble>Hi there.</RBubble>
      </RMessage>
      <RMessage>
        <RBubble>How can I help?</RBubble>
      </RMessage>
    </RMessageGroup>
  ),
  svelte: MessageGroupFixture as unknown as ComponentType<any>,
  vue: VueMessageGroupFixture as unknown as ComponentType<any>,
  stylesheets: ["Message/Message.css"],
  cases: [
    { name: "start", props: {} },
    { name: "end", props: { align: "end" } },
    { name: "avatar and header", props: { avatar: true, header: true } },
  ],
};

export default spec;
