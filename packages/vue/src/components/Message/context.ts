import type { ComputedRef, InjectionKey } from "vue";
import type { MessageAlign } from "@ui-organized/core";

/** Provided by Message and MessageGroup: the side the Messages and Bubbles inside take. */
export const MESSAGE_ALIGN_KEY: InjectionKey<ComputedRef<MessageAlign>> = Symbol("message-align");
