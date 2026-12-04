// `@ui-organized/core/chat`: the DOM behaviour the chat components share.
//
// MessageScroller's stick-to-bottom scrolling lives here rather than in
// "./index", which stays free of the DOM, and each library calls it on mount.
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
