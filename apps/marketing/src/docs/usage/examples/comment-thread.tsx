import { Button } from "@ui-organized/react";
import { CommentThread, type CommentThreadComment } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each thread's title is an h3.
// The wrapper is the page's own padding around one thread.

const page = { padding: 16 };

const comments: CommentThreadComment[] = [
  {
    id: "1",
    author: { name: "Bobby Baccalieri" },
    body: "Less water than I thought!",
    date: "1 day ago",
  },
];

const composer = { label: "Add a comment", submitLabel: "Post comment" };

export const commentThreadExamples: UsageExampleSet = {
  "signed-out": {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <CommentThread
          title="Comments"
          headingLevel={3}
          comments={comments}
          composer={composer}
          signedOut={
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <p className="text-default-body-medium" style={{ margin: 0 }}>
                Sign in to comment.
              </p>
              <Button size="sm" intent="secondary">
                Sign in
              </Button>
            </div>
          }
        />
      </div>
    ),
    // A composer for a reader who can't post: it fails only once they have written.
    Dont: () => (
      <div style={page}>
        <CommentThread title="Comments" headingLevel={3} comments={comments} composer={composer} />
      </div>
    ),
  },

  label: {
    layout: "fullscreen",
    Do: () => (
      <div style={page}>
        <CommentThread
          title="Comments"
          headingLevel={3}
          comments={comments}
          composer={{ ...composer, placeholder: "Share what worked for you" }}
        />
      </div>
    ),
    // The placeholder is the only label, and the button says nothing of what it does.
    Dont: () => (
      <div style={page}>
        <CommentThread
          title="Comments"
          headingLevel={3}
          comments={comments}
          composer={{ label: "", placeholder: "Add a comment", submitLabel: "OK" }}
        />
      </div>
    ),
  },
};
