import type { ComponentType } from "react";
import { Prose as RProse } from "@ui-organized/react-blocks";
import ProseFixture from "../fixtures/ProseFixture.svelte";
import VueProseFixture from "../fixtures/vue/ProseFixture.vue";
import { PROSE_ARTICLE, PROSE_CASES } from "../../browser/fixtures/blockMarketing.js";
import { hostElement } from "../fixtures/blockSlots.js";
import type { ParitySpec } from "./spec.js";

const A = PROSE_ARTICLE;

/** Type for rich text. Its children are PROSE_ARTICLE, written out: see blockMarketing.ts. */
const spec: ParitySpec = {
  component: "Prose",
  react: ({ as, ...p }) => (
    <RProse {...p} render={hostElement(as)}>
      <h2>{A.heading}</h2>
      <p>
        {A.body} <a href={A.link.href}>{A.link.label}</a>
      </p>
      <ul>
        {A.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <blockquote>
        <p>{A.quote}</p>
      </blockquote>
    </RProse>
  ),
  svelte: ProseFixture as unknown as ComponentType<any>,
  vue: VueProseFixture as unknown as ComponentType<any>,
  cases: PROSE_CASES,
};

export default spec;
