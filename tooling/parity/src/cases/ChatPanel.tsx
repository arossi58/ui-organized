import type { ComponentType } from "react";
import { ChatPanel as RChatPanel } from "@ui-organized/react-blocks";
import ChatPanelFixture from "../fixtures/ChatPanelFixture.svelte";
import VueChatPanelFixture from "../fixtures/vue/ChatPanelFixture.vue";
import { CHAT_PANEL_CASES, type ParityChatMessage } from "../../browser/fixtures/blockChatPanel.js";
import { paritySlot, slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/**
 * Conversations beside a thread. `slots`, each message's `content` and
 * `actions` as the `item-content` and `item-actions` slots (React's
 * `messageContent` and `messageActions`), and `frame`: see blockChatPanel.ts.
 */
const spec: ParitySpec = {
  component: "ChatPanel",
  react: ({ slots, frame, messages, ...p }) => {
    const list = messages as ParityChatMessage[];
    const content = new Map(list.map((message) => [message.id, message.content]));
    const actions = new Map(list.map((message) => [message.id, message.actions]));
    const panel = (
      <RChatPanel
        {...(p as any)}
        {...slotProps(slots)}
        messages={list}
        messageContent={(message) => {
          const text = content.get(message.id);
          return text === undefined ? undefined : paritySlot("item-content", text);
        }}
        messageActions={(message) => {
          const text = actions.get(message.id);
          return text === undefined ? undefined : paritySlot("item-actions", text);
        }}
      />
    );
    return frame === "narrow" ? (
      <div className="parity-frame" style={{ maxInlineSize: "30rem" }}>
        {panel}
      </div>
    ) : (
      panel
    );
  },
  svelte: ChatPanelFixture as unknown as ComponentType<any>,
  vue: VueChatPanelFixture as unknown as ComponentType<any>,
  cases: CHAT_PANEL_CASES,
};

export default spec;
