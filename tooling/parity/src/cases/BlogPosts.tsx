import type { ComponentType } from "react";
import { BlogPosts as RBlogPosts } from "@ui-organized/react-blocks";
import BlogPostsFixture from "../fixtures/BlogPostsFixture.svelte";
import VueBlogPostsFixture from "../fixtures/vue/BlogPostsFixture.vue";
import { BLOG_POSTS_CASES } from "../../browser/fixtures/blockBlogPosts.js";
import { slotProps } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

/** Posts as cards, rows, or with the first one large. `slots`: see blockBlogPosts.ts. */
const spec: ParitySpec = {
  component: "BlogPosts",
  react: ({ slots, ...p }) => <RBlogPosts {...(p as any)} {...slotProps(slots)} />,
  svelte: BlogPostsFixture as unknown as ComponentType<any>,
  vue: VueBlogPostsFixture as unknown as ComponentType<any>,
  cases: BLOG_POSTS_CASES,
};

export default spec;
