import { useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button, EmptyState } from "@ui-organized/react";
import {
  CommentThread,
  type CommentThreadComment,
  type CommentThreadProps,
} from "@ui-organized/react-blocks";

const vinny = { name: "Vinny Rossi" };
const bobby = { name: "Bobby Baccalieri" };
const artie = { name: "Artie Bucco" };
const you = { name: "Furio Giunta" };

const COMMENTS: CommentThreadComment[] = [
  {
    id: "c1",
    author: vinny,
    badge: "Author",
    body: "Thanks for reading. The second half covers watering in winter,\nso start there if your basil is struggling.",
    date: "2 days ago",
    dateTime: "2026-12-11T09:12",
    replies: [
      {
        id: "c1r1",
        author: bobby,
        body: "That section saved my plants. Less water than I thought!",
        date: "1 day ago",
        dateTime: "2026-12-12T10:30",
      },
      {
        id: "c1r2",
        author: you,
        body: "Same here.",
        date: "5 hours ago",
        dateTime: "2026-12-13T06:02",
        deletable: true,
      },
    ],
  },
  {
    id: "c2",
    author: artie,
    body: "Does this work for mint too?",
    date: "Yesterday",
    dateTime: "2026-12-12T18:40",
    edited: "Edited",
  },
];

const composer = {
  label: "Add a comment",
  placeholder: "Share what worked for you",
  submitLabel: "Post comment",
};
const replyComposer = { label: "Your reply", submitLabel: "Reply", cancelLabel: "Cancel" };

/** A page's own padding, and a reading width. */
const page = { padding: 32, maxInlineSize: 720 };

let next = 1;

/** The page's side: it adds a sent comment a moment later, as a server would, and removes a deleted one. */
function Live(props: Partial<CommentThreadProps> & { fail?: boolean }) {
  const { fail = false, ...rest } = props;
  const [comments, setComments] = useState(rest.comments ?? COMMENTS);
  const [status, setStatus] = useState<CommentThreadProps["status"]>("idle");
  const timer = useRef<number>();
  return (
    <CommentThread
      title="Comments"
      countLabel={`${comments.reduce((sum, c) => sum + 1 + (c.replies?.length ?? 0), 0)} comments`}
      composer={composer}
      replyComposer={replyComposer}
      replyLabel="Reply"
      deleteLabel="Delete"
      currentUser={you}
      maxLength={500}
      errorMessage="Couldn't post that. Try again."
      {...rest}
      comments={comments}
      status={status}
      onCommentSubmit={({ body, parentId }) => {
        setStatus("submitting");
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => {
          if (fail) {
            setStatus("error");
            return;
          }
          const comment: CommentThreadComment = {
            id: `new-${next++}`,
            author: you,
            body,
            date: "Just now",
            deletable: true,
          };
          setComments((all) =>
            parentId == null
              ? [...all, comment]
              : all.map((c) =>
                  c.id === parentId ? { ...c, replies: [...(c.replies ?? []), comment] } : c,
                ),
          );
          setStatus("idle");
        }, 400);
      }}
      onCommentDelete={(id) =>
        setComments((all) =>
          all
            .filter((c) => c.id !== id)
            .map((c) => ({ ...c, replies: c.replies?.filter((r) => r.id !== id) })),
        )
      }
    />
  );
}

const meta: Meta<typeof CommentThread> = {
  title: "Components/App Blocks/CommentThread",
  component: CommentThread,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: "Comments with one level of replies, and a composer.",
      },
    },
  },
  argTypes: {
    status: { control: "inline-radio", options: ["idle", "submitting", "error"] },
  },
};

export default meta;
type Story = StoryObj<typeof CommentThread>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    title: "Comments",
    countLabel: "3 comments",
    comments: COMMENTS,
    composer,
    replyComposer,
    replyLabel: "Reply",
    deleteLabel: "Delete",
    currentUser: you,
    status: "idle",
    maxLength: 500,
  },
  decorators: [(Story) => <div style={page}>{Story()}</div>],
};

/** A post's comments: reply under one, post a new one, delete your own. The page adds and removes them. */
export const Default: Story = {
  render: () => (
    <div style={page}>
      <Live data-testid="comments-default" />
    </div>
  ),
};

/** A send that fails: the text is kept, and the error shows under the composer. */
export const Failed: Story = {
  render: () => (
    <div style={page}>
      <Live data-testid="comments-failed" fail />
    </div>
  ),
};

/** No comments yet: the page's own EmptyState over the composer. */
export const Empty: Story = {
  render: () => (
    <div style={page}>
      <Live
        data-testid="comments-empty"
        comments={[]}
        empty={
          <EmptyState
            size="sm"
            headingLevel={3}
            title="No comments yet"
            description="Be the first to say something."
          />
        }
      />
    </div>
  ),
};

/** Signed out: the page's own prompt in place of the composer, and no reply buttons. */
export const SignedOut: Story = {
  render: () => (
    <div style={page}>
      <CommentThread
        data-testid="comments-signed-out"
        title="Comments"
        countLabel="3 comments"
        comments={COMMENTS}
        composer={composer}
        replyLabel="Reply"
        signedOut={
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <p className="text-default-body-medium" style={{ margin: 0 }}>
              Sign in to join the conversation.
            </p>
            <Button size="sm" intent="secondary" href="#sign-in">
              Sign in
            </Button>
          </div>
        }
      />
    </div>
  ),
};
