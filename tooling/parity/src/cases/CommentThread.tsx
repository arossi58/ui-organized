import type { ComponentType } from "react";
import { CommentThread as RCommentThread } from "@ui-organized/react-blocks";
import CommentThreadFixture from "../fixtures/CommentThreadFixture.svelte";
import VueCommentThreadFixture from "../fixtures/vue/CommentThreadFixture.vue";
import { COMMENT_THREAD_CASES } from "../../browser/fixtures/blockCommentThread.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** Comments, replies and composers. `slots` are `empty` and `signedOut`: see blockCommentThread.ts. */
const spec: ParitySpec = {
  component: "CommentThread",
  react: ({ slots, ...p }) => <RCommentThread {...(p as any)} {...slotProps(slots)} />,
  svelte: CommentThreadFixture as unknown as ComponentType<any>,
  vue: VueCommentThreadFixture as unknown as ComponentType<any>,
  cases: COMMENT_THREAD_CASES,
};

export default spec;
