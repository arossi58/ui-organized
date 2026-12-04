import type { ComponentType } from "react";
import { MessageScroller as RMessageScroller } from "@ui-organized/react";
import MessageScrollerFixture from "../fixtures/MessageScrollerFixture.svelte";
import VueMessageScrollerFixture from "../fixtures/vue/MessageScrollerFixture.vue";
import type { ParitySpec } from "./spec.js";

/**
 * `tall` stands for a log that overflows: a dozen messages in a 120px box (the
 * `parity-tall` class in browser/harness.css), so the jump button can show.
 */
const spec: ParitySpec = {
  component: "MessageScroller",
  react: ({ tall, ...p }) => (
    <RMessageScroller {...(p as any)} className={tall ? "parity-tall" : undefined}>
      {Array.from({ length: tall ? 12 : 2 }, (_, i) => (
        <p key={i}>Message {i + 1}</p>
      ))}
    </RMessageScroller>
  ),
  svelte: MessageScrollerFixture as unknown as ComponentType<any>,
  vue: VueMessageScrollerFixture as unknown as ComponentType<any>,
  stylesheets: ["MessageScroller/MessageScroller.css"],
  cases: [
    { name: "default", props: {} },
    { name: "label", props: { label: "Conversation with Jordan" } },
    { name: "streaming", props: { streaming: true } },
    { name: "jump label", props: { jumpLabel: "Newest messages" } },
    { name: "opens at the start", props: { defaultPosition: "start", tall: true } },
    { name: "no auto-scroll", props: { autoScroll: false } },
  ],
};

export default spec;
