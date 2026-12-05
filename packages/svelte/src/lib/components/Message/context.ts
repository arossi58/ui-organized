import type { MessageAlign } from "@ui-organized/core";

/** Set by Message and MessageGroup: a getter for the side the Messages and Bubbles inside take. */
export const MESSAGE_ALIGN_KEY = Symbol("message-align");

export type MessageAlignGetter = () => MessageAlign;
