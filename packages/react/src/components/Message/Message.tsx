import { useContext } from "react";
import { clsx } from "clsx";
import { MESSAGE_TEXT_CLASS, messageStyles } from "@ui-organized/core";
import { MessageAlignContext } from "./MessageContext.js";
import type { MessageProps } from "./Message.types.js";
import "@ui-organized/core/components/Message/Message.css";

/**
 * One turn in a conversation: an avatar beside a header, the content (usually
 * Bubbles) and a footer. `align="end"` is for your own messages.
 */
export function Message({
  align,
  avatar,
  header,
  footer,
  className,
  children,
  ...props
}: MessageProps) {
  const inherited = useContext(MessageAlignContext);
  const side = align ?? inherited ?? "start";
  return (
    <MessageAlignContext.Provider value={side}>
      <div className={clsx(messageStyles({ align: side }), className)} {...props}>
        {avatar != null && <div className="message__avatar">{avatar}</div>}
        <div className="message__body">
          {header != null && (
            <div className={clsx("message__header", MESSAGE_TEXT_CLASS.header)}>{header}</div>
          )}
          {children}
          {footer != null && (
            <div className={clsx("message__footer", MESSAGE_TEXT_CLASS.footer)}>{footer}</div>
          )}
        </div>
      </div>
    </MessageAlignContext.Provider>
  );
}
