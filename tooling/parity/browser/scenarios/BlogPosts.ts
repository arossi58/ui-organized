import { staticScenarios, type BrowserScenario } from "./scenario.js";
import { BLOG_POSTS_CASES } from "../fixtures/blockBlogPosts.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/** A post's link: its title, stretched over the card. */
const LINK = ".block-entry__link";

const scenarios: BrowserScenario[] = [
  ...staticScenarios("BlogPosts", BLOG_POSTS_CASES),
  // rtl changes no markup but the avatars' `dir`: start and end are logical.
  ...staticScenarios("BlogPosts", [
    { name: "rtl: default", props: propsOf(BLOG_POSTS_CASES, "default") },
    { name: "rtl: variant/list", props: propsOf(BLOG_POSTS_CASES, "variant/list") },
    { name: "rtl: variant/featured", props: propsOf(BLOG_POSTS_CASES, "variant/featured") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    /** The block has no state of its own: focus on a card's one link is all that moves. */
    component: "BlogPosts",
    name: "first post focused",
    props: propsOf(BLOG_POSTS_CASES, "default"),
    steps: [
      { do: "focus", target: LINK },
      { do: "awaitFocus", target: LINK },
    ],
    regions: ["#mount"],
  },
];

export default scenarios;
