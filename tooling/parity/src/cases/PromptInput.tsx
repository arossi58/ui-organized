import type { ComponentType } from "react";
import { PromptInput as RPromptInput } from "@ui-organized/react";
import PromptInputFixture from "../fixtures/PromptInputFixture.svelte";
import VuePromptInputFixture from "../fixtures/vue/PromptInputFixture.vue";
import type { ParitySpec } from "./spec.js";

/**
 * Flags for what JSON props cannot carry, fixed in every library: `tools` (a
 * button) and `attachments` (a span). `value` is where the text starts: React's
 * and Vue's `defaultValue`, Svelte's unbound `value`, Angular's `[value]`.
 */
const spec: ParitySpec = {
  component: "PromptInput",
  react: ({ tools, attachments, value, ...p }) => (
    <RPromptInput
      {...(p as any)}
      defaultValue={value}
      tools={tools ? <button type="button">Attach</button> : undefined}
      attachments={attachments ? <span>report.pdf</span> : undefined}
    />
  ),
  svelte: PromptInputFixture as unknown as ComponentType<any>,
  vue: VuePromptInputFixture as unknown as ComponentType<any>,
  stylesheets: ["PromptInput/PromptInput.css"],
  cases: [
    { name: "default", props: {} },
    { name: "label and placeholder", props: { label: "Ask Jordan", placeholder: "Ask anything" } },
    { name: "with text", props: { value: "Where's my order?" } },
    { name: "submitted", props: { status: "submitted" } },
    { name: "streaming", props: { status: "streaming", stopLabel: "Stop reply" } },
    { name: "error", props: { status: "error", value: "Try again" } },
    { name: "disabled", props: { disabled: true, value: "Hi" } },
    { name: "max rows and name", props: { maxRows: 4, name: "message" } },
    {
      name: "tools and attachments",
      props: { tools: true, attachments: true, submitLabel: "Send message" },
    },
  ],
};

export default spec;
