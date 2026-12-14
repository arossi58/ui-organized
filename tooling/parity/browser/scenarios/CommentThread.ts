import { staticScenarios, type BrowserScenario, type Step } from "./scenario.js";
import { COMMENT_THREAD_CASES } from "../fixtures/blockCommentThread.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Every case static, then the states a thread reaches inside itself, with no
 * page behind it: a reply composer open with focus in its field, text typed
 * into it (Post comes on), Escape and Cancel closing it with focus back on
 * Reply, the characters-left status near the limit, and a second Reply
 * moving the one open composer.
 *
 * Sending and deleting need the page to answer (`status`, `comments`), so
 * the ports' unit tests cover those turns; their end states are the static
 * `status/*` and `empty` cases.
 */
const ACTIONS = propsOf(COMMENT_THREAD_CASES, "actions");
const MAX = propsOf(COMMENT_THREAD_CASES, "maxLength");

const reply = (id: string) =>
  `[data-comment-id="${id}"] > .block-comment-thread__item .block-comment-thread__reply`;
const replyField = ".block-comment-thread__composer--reply textarea";
const rootField =
  ".block-comment-thread__composer:not(.block-comment-thread__composer--reply) textarea";

/** Reply on comment `id`, and focus in the composer it opens. */
const open = (id: string): Step[] => [
  { do: "click", target: reply(id) },
  { do: "wait", target: `${reply(id)}[aria-expanded="true"]` },
  { do: "awaitFocus", target: replyField },
];

/** Characters typed one key at a time. */
const type = (text: string): Step[] => [...text].map((key) => ({ do: "press", key }) as Step);

const scenarios: BrowserScenario[] = [
  ...staticScenarios("CommentThread", COMMENT_THREAD_CASES),
  ...staticScenarios("CommentThread", [
    { name: "rtl: actions", props: ACTIONS },
    { name: "rtl: currentUser", props: propsOf(COMMENT_THREAD_CASES, "currentUser") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    component: "CommentThread",
    name: "Reply opens a composer under the comment, focus in it",
    props: ACTIONS,
    steps: open("first"),
    regions: ["#mount"],
  },
  {
    component: "CommentThread",
    name: "text in a reply turns its submit on",
    props: ACTIONS,
    steps: [
      ...open("first"),
      ...type("Yes"),
      {
        do: "wait",
        target: ".block-comment-thread__composer--reply button[type=submit]:not([disabled])",
      },
    ],
    regions: ["#mount"],
  },
  {
    component: "CommentThread",
    name: "Escape closes a reply, focus back on Reply",
    props: ACTIONS,
    steps: [
      ...open("second"),
      ...type("No"),
      { do: "press", key: "Escape" },
      { do: "awaitHidden", target: replyField },
      { do: "awaitFocus", target: reply("second") },
    ],
    regions: ["#mount"],
  },
  {
    component: "CommentThread",
    name: "Cancel closes a reply, focus back on Reply",
    props: ACTIONS,
    steps: [
      ...open("first"),
      { do: "click", target: ".block-comment-thread__cancel" },
      { do: "awaitHidden", target: replyField },
      { do: "awaitFocus", target: reply("first") },
    ],
    regions: ["#mount"],
  },
  {
    /** One reply composer at a time: Reply on another comment moves it there. */
    component: "CommentThread",
    name: "a second Reply moves the composer",
    props: ACTIONS,
    steps: [
      ...open("first"),
      { do: "click", target: reply("second") },
      { do: "wait", target: `${reply("second")}[aria-expanded="true"]` },
      { do: "wait", target: `${reply("first")}[aria-expanded="false"]` },
      { do: "awaitFocus", target: replyField },
    ],
    regions: ["#mount"],
  },
  {
    /** maxLength 500 speaks from 50 left; 3 characters say nothing yet. */
    component: "CommentThread",
    name: "text far from the limit leaves the status empty",
    props: MAX,
    steps: [
      { do: "focus", target: rootField },
      { do: "awaitFocus", target: rootField },
      ...type("abc"),
      { do: "wait", target: ".block-comment-thread__composer button[type=submit]:not([disabled])" },
    ],
    regions: ["#mount"],
  },
  {
    component: "CommentThread",
    name: "near the limit the status says how many are left",
    props: { ...MAX, maxLength: 4 },
    steps: [
      { do: "focus", target: rootField },
      { do: "awaitFocus", target: rootField },
      ...type("ab"),
      { do: "wait", target: ".block-comment-thread__remaining:not(:empty)" },
    ],
    regions: ["#mount"],
  },
  {
    component: "CommentThread",
    name: "rtl: Reply opens a composer",
    dir: "rtl",
    props: ACTIONS,
    steps: open("second"),
    regions: ["#mount"],
  },
];

export default scenarios;
