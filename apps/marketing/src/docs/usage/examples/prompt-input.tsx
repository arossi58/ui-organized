import { Button, PromptInput } from "@ui-organized/react";
import type { UsageExampleSet } from "./types";

const FRAME = { maxWidth: 340 } as const;

export const promptInputExamples: UsageExampleSet = {
  status: {
    layout: "padded",
    Do: () => (
      <div style={FRAME}>
        <PromptInput label="Ask Jordan" status="streaming" defaultValue="And the light?" />
      </div>
    ),
    // Disabled while the reply streams: no next message, and no way to stop it.
    Dont: () => (
      <div style={FRAME}>
        <PromptInput label="Ask Jordan" placeholder="Wait for the reply" disabled />
      </div>
    ),
  },

  tools: {
    layout: "padded",
    Do: () => (
      <div style={FRAME}>
        <PromptInput
          label="Ask Jordan"
          placeholder="Ask anything"
          tools={
            <>
              <Button intent="ghost" size="sm" icon="plus" aria-label="Add a file" />
              <Button intent="ghost" size="sm" icon="search" aria-label="Search the help centre" />
            </>
          }
        />
      </div>
    ),
    // Labelled buttons crowd the row and wrap beside the send button.
    Dont: () => (
      <div style={FRAME}>
        <PromptInput
          label="Ask Jordan"
          placeholder="Ask anything"
          tools={
            <>
              <Button intent="secondary" size="sm" icon="plus">
                Add a file
              </Button>
              <Button intent="secondary" size="sm" icon="search">
                Search help
              </Button>
              <Button intent="secondary" size="sm">
                Settings
              </Button>
            </>
          }
        />
      </div>
    ),
  },
};
