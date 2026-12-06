import { createContext } from "react";
import type { MessageAlign } from "@ui-organized/core";

/** The side set by the nearest Message or MessageGroup, which Messages and Bubbles inside take. */
export const MessageAlignContext = /* @__PURE__ */ createContext<MessageAlign | null>(null);
