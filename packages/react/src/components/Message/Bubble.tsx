import { useContext } from "react";
import { clsx } from "clsx";
import { MESSAGE_TEXT_CLASS, bubbleStyles } from "@ui-organized/core";
import { MessageAlignContext } from "./MessageContext.js";
import type { BubbleProps } from "./Message.types.js";
import "@ui-organized/core/components/Message/Message.css";

/** A message's text in a filled shape that points at its sender. */
export function Bubble({
  variant = "neutral",
  align,
  reactions,
  className,
  children,
  ...props
}: BubbleProps) {
  const inherited = useContext(MessageAlignContext);
  const side = align ?? inherited ?? "start";
  return (
    <div className={clsx(bubbleStyles({ variant, align: side }), className)} {...props}>
      <div className={clsx("bubble__content", MESSAGE_TEXT_CLASS.bubble)}>{children}</div>
      {reactions != null && <div className="bubble__reactions">{reactions}</div>}
    </div>
  );
}
