import type { UsageGuide } from "../types.js";

export const commentThreadUsage: UsageGuide = {
  slug: "comment-thread",
  codeName: "CommentThread",
  summary:
    "Comments on a page, each with its author, when it was written and its replies one level under it, and a box to add your own. Your page sends, stores and deletes them; the thread shows where each send is.",
  useWhen: [
    "Readers discuss an article, a design or a task under it.",
    "Feedback on one item needs replies kept with the comment they answer.",
    "People should be able to remove what they wrote.",
  ],
  avoid: [
    {
      text: "A live back-and-forth between two people or with an assistant.",
      instead: ["chat-panel"],
    },
    {
      text: "Rated opinions of a product, with stars and a summary.",
      instead: ["reviews"],
    },
    {
      text: "A record of what happened, with nothing to reply to.",
      instead: ["activity-feed"],
    },
  ],
  guidance: [
    {
      do: "Set `status` to `submitting` while a comment sends and back to `idle` once it is stored, so the box clears only then.",
      dont: "Clear the box the moment Post is pressed, so a failed send loses what the reader wrote.",
    },
    {
      do: "Label the composer with what it does, such as Add a comment, and the button with the action.",
      dont: "Rely on placeholder text alone, which disappears as the reader types.",
      example: "label",
    },
    {
      do: "Show `signedOut` with a way to sign in when the reader can't comment.",
      dont: "Show a composer that fails only after the reader has written something.",
      example: "signed-out",
    },
    {
      do: "Set `deletable` only on comments the reader may remove, and ask your page to confirm when removal can't be undone.",
      dont: "Show Delete on every comment and refuse it afterwards.",
    },
  ],
  accessibility: [
    "The thread is a section named by its title. Comments are a list, and each comment's replies are a list named for whom they answer.",
    "Reply opens a composer under its comment with focus in it, and Escape or Cancel returns focus to Reply.",
    "Delete is named for the comment's author, such as Delete comment by Vinny Rossi. Afterwards focus moves to the next comment, else the one before.",
    "Ctrl or Cmd with Enter sends. Near `maxLength`, a status says how many characters are left, and says nothing before that.",
  ],
  content: [
    "Keep `countLabel` in step with the comments shown, replies included.",
    "Write `errorMessage` as what went wrong and what to do, such as Couldn't post that. Try again.",
  ],
  related: [
    { slug: "chat-panel", when: "the conversation happens in real time." },
    { slug: "text-area", when: "you need a multi-line field on its own." },
    { slug: "activity-feed", when: "people see what happened rather than discuss it." },
  ],
};
