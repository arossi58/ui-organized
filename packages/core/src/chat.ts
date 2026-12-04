// `@ui-organized/core/chat`: the DOM behaviour the chat components share.
//
// MessageScroller's stick-to-bottom scrolling and PromptInput's auto-grow live
// here rather than in "./index", which stays free of the DOM, and each library
// calls them on mount.
// Like "./focus-modality", it is typed structurally, since core compiles
// without the DOM lib.

export {
  createStickToBottom,
  type StickToBottom,
  type StickToBottomOptions,
  type StickToBottomState,
  type StickToBottomViewport,
  type ResizeObserverConstructor,
} from "./chat/stickToBottom.js";
export {
  autosize,
  type Autosize,
  type AutosizeOptions,
  type AutosizeTextarea,
} from "./chat/autosize.js";
