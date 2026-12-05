import { clsx } from "clsx";
import { MESSAGE_TEXT_CLASS, messageGroupStyles } from "@ui-organized/core";
import { MessageAlignContext } from "./MessageContext.js";
import type { MessageGroupProps } from "./Message.types.js";
import "@ui-organized/core/components/Message/Message.css";

/**
 * Consecutive messages from one sender. The avatar is drawn once, beside the
 * last, and the header once, above the first; the Messages inside take the
 * group's side.
 */
export function MessageGroup({
  align = "start",
  avatar,
  header,
  className,
  children,
  ...props
}: MessageGroupProps) {
  return (
    <MessageAlignContext.Provider value={align}>
      <div className={clsx(messageGroupStyles({ align }), className)} {...props}>
        {avatar != null && <div className="message__avatar">{avatar}</div>}
        <div className="message-group__body">
          {header != null && (
            <div className={clsx("message__header", MESSAGE_TEXT_CLASS.header)}>{header}</div>
          )}
          {children}
        </div>
      </div>
    </MessageAlignContext.Provider>
  );
}
