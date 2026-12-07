import type * as React from "react";
import type { BubbleVariant, MessageAlign } from "@ui-organized/core";

export interface MessageProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * `start` for the other party, `end` for your own messages. Inside a
   * MessageGroup it defaults to the group's. Defaults to 'start'.
   */
  align?: MessageAlign;
  /** The sender's Avatar, drawn beside the last line. */
  avatar?: React.ReactNode;
  /** Above the content: the author's name and the time. */
  header?: React.ReactNode;
  /** Below the content: actions such as copy and retry, or a delivery status. */
  footer?: React.ReactNode;
  /** The message itself, usually one or more Bubbles. */
  children?: React.ReactNode;
}

export interface MessageGroupProps extends React.HTMLAttributes<HTMLDivElement> {
  /** The side every Message in the group sits on. Defaults to 'start'. */
  align?: MessageAlign;
  /** The sender's Avatar, drawn once, beside the last message. */
  avatar?: React.ReactNode;
  /** Drawn once, above the first message: the author's name and the time. */
  header?: React.ReactNode;
  /** The Messages, from one sender. */
  children?: React.ReactNode;
}

export interface BubbleProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * `neutral` for the other party, `brand` for your own, `outline`, `ghost`
   * (unfilled, full width, for an assistant's long replies) or `error` for a
   * message that failed. Defaults to 'neutral'.
   */
  variant?: BubbleVariant;
  /** Which way the bubble points. Defaults to the Message's side, or 'start'. */
  align?: MessageAlign;
  /**
   * Under the bubble, such as a row of emoji counts. Name anything that is
   * only an emoji, since a screen reader reads the character's own name.
   */
  reactions?: React.ReactNode;
  children?: React.ReactNode;
}
