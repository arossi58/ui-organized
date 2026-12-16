import { staticScenarios, type BrowserScenario, type Step } from "./scenario.js";
import { CHAT_PANEL_CASES } from "../fixtures/blockChatPanel.js";
import { propsOf } from "../fixtures/blockMarketing.js";

/**
 * Every case static, then the states a panel reaches inside itself, with no
 * page behind it: another conversation opened (it holds which is open unless
 * the page does), the narrow step's turn to the thread with focus on its
 * heading and Back with focus on the conversation, a draft typed (Send comes
 * on), and focus on a suggestion.
 *
 * Sending needs the page to answer (`messages`, `status`), so the ports' unit
 * tests cover that turn; its states are the static `status/*` cases.
 *
 * The thread is the library MessageScroller, compared after mount as in
 * MessageScroller.ts, so its jump button's state is each engine's own.
 */
const SPLIT = propsOf(CHAT_PANEL_CASES, "default");
const NARROW = propsOf(CHAT_PANEL_CASES, "narrow");
const SUGGESTIONS = propsOf(CHAT_PANEL_CASES, "suggestions");

const button = (id: string) =>
  `[data-conversation-id="${id}"] .block-chat-panel__conversation-button`;
const heading = ".block-chat-panel__thread-title";
const prompt = ".block-chat-panel__prompt textarea";

/** Conversation `id` opened from the keyboard. */
const choose = (id: string): Step[] => [
  { do: "focus", target: button(id) },
  { do: "awaitFocus", target: button(id) },
  { do: "press", key: "Enter" },
  { do: "wait", target: `${button(id)}[aria-current="true"]` },
];

const scenarios: BrowserScenario[] = [
  ...staticScenarios("ChatPanel", CHAT_PANEL_CASES),
  ...staticScenarios("ChatPanel", [
    { name: "rtl: default", props: SPLIT },
    { name: "rtl: layout/single", props: propsOf(CHAT_PANEL_CASES, "layout/single") },
    { name: "rtl: narrow", props: NARROW },
    { name: "rtl: aside", props: propsOf(CHAT_PANEL_CASES, "aside") },
  ]).map((scenario) => ({ ...scenario, dir: "rtl" as const })),
  {
    /** The wide step: the thread changes and focus stays in the list. */
    component: "ChatPanel",
    name: "another conversation opened",
    props: SPLIT,
    steps: [...choose("bobby"), { do: "awaitFocus", target: button("bobby") }],
    regions: ["#mount"],
  },
  {
    component: "ChatPanel",
    name: "narrow: a conversation shows the thread, focus on its heading",
    props: NARROW,
    steps: [
      ...choose("bobby"),
      { do: "wait", target: '.block-chat-panel[data-view="thread"]' },
      { do: "awaitFocus", target: heading },
    ],
    regions: ["#mount"],
    visibilityMatches: [".block-chat-panel__list", ".block-chat-panel__back"],
  },
  {
    component: "ChatPanel",
    name: "narrow: Back shows the list, focus on the conversation",
    props: NARROW,
    steps: [
      ...choose("bobby"),
      { do: "awaitFocus", target: heading },
      { do: "click", target: ".block-chat-panel__back" },
      { do: "wait", target: '.block-chat-panel[data-view="list"]' },
      { do: "awaitFocus", target: button("bobby") },
    ],
    regions: ["#mount"],
    visibilityMatches: [".block-chat-panel__thread"],
  },
  {
    component: "ChatPanel",
    name: "a draft typed turns Send on",
    props: SPLIT,
    steps: [
      { do: "focus", target: prompt },
      { do: "awaitFocus", target: prompt },
      { do: "press", key: "O" },
      { do: "press", key: "k" },
      { do: "wait", target: ".prompt-input__submit:not([disabled]):not([aria-disabled='true'])" },
    ],
    regions: ["#mount"],
  },
  {
    component: "ChatPanel",
    name: "a suggestion focused",
    props: SUGGESTIONS,
    steps: [
      { do: "focus", target: ".block-chat-panel__suggestion:last-child" },
      { do: "awaitFocus", target: ".block-chat-panel__suggestion:last-child" },
    ],
    regions: ["#mount"],
  },
  {
    component: "ChatPanel",
    name: "rtl: narrow: a conversation shows the thread",
    dir: "rtl",
    props: NARROW,
    steps: [
      ...choose("team"),
      { do: "wait", target: '.block-chat-panel[data-view="thread"]' },
      { do: "awaitFocus", target: heading },
    ],
    regions: ["#mount"],
    visibilityMatches: [".block-chat-panel__list", ".block-chat-panel__back"],
  },
];

export default scenarios;
