import { defineComponent, h, type PropType, type VNode } from "vue";
import { Bubble, Marker, Message } from "@ui-organized/vue";
import { chatBubbleVariant, chatMessageSide } from "@ui-organized/blocks-core";
import PersonAvatar from "../../internal/PersonAvatar.vue";
import { drawsSomething } from "../../internal/slots.js";
import type { ChatPanelMessage as ChatMessageData } from "../../types.js";

/** The caller's per-message slot. */
type MessageSlot = (scope: { message: ChatMessageData }) => unknown;

/**
 * One message: a note across the thread, or a Message with a bubble (or the
 * caller's `message-content`), its time and its `message-actions`. A render
 * function, because whether the caller's slot drew anything for this message
 * decides what wraps it, as React's `messageContent` returning nothing does.
 */
export default defineComponent({
  name: "ChatPanelMessage",
  props: {
    message: { type: Object as PropType<ChatMessageData>, required: true },
    content: { type: Function as PropType<MessageSlot>, default: undefined },
    actions: { type: Function as PropType<MessageSlot>, default: undefined },
  },
  setup(props) {
    return () => {
      const message = props.message;
      const side = chatMessageSide(message);
      if (side === "note") {
        return h(
          Marker,
          { class: "block-chat-panel__system", "data-message-id": message.id },
          () => message.text,
        );
      }
      const content = props.content?.({ message }) as VNode[] | undefined;
      const actions = props.actions?.({ message }) as VNode[] | undefined;
      const hasContent = drawsSomething(content);
      const hasActions = drawsSomething(actions);
      const author = side === "start" ? message.author : undefined;
      const slots: Record<string, () => unknown> = {
        default: () => [
          hasContent
            ? content
            : h(Bubble, { variant: chatBubbleVariant(message) }, () => message.text),
          message.error != null
            ? h(
                "p",
                { class: "block-chat-panel__message-error text-default-body-small" },
                message.error,
              )
            : null,
        ],
      };
      if (author != null) {
        slots.avatar = () => h(PersonAvatar, { person: author });
        slots.header = () => author.name;
      }
      if (message.date != null || hasActions) {
        slots.footer = () => [
          message.date != null
            ? h(
                "time",
                { class: "block-chat-panel__message-date", datetime: message.dateTime },
                message.date,
              )
            : null,
          hasActions ? h("div", { class: "block-chat-panel__message-actions" }, actions) : null,
        ];
      }
      return h(
        Message,
        { align: side, class: "block-chat-panel__message", "data-message-id": message.id },
        slots,
      );
    };
  },
});
