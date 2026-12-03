// The stylesheet, in cascade order. esbuild strips these imports from the JS
// bundle and concatenates them into `dist/index.css`, which is what makes
// `@ui-organized/blocks-core/styles` a single import, as in table-core.
import "./styles/section.css";
import "./styles/container.css";
import "./styles/grid.css";
import "./styles/heading.css";

export {
  BLOCK_BREAKPOINTS,
  BLOCK_WIDTHS,
  type BlockAlign,
  type BlockBreakpoint,
  type BlockGridColumns,
  type BlockGridGap,
  type BlockPadding,
  type BlockTone,
  type BlockWidth,
} from "./layout.js";

// Class joining for the adapters, so they need no class library of their own.
export { cx } from "class-variance-authority";

export {
  BLOCK_SECTION_INNER_CLASS,
  blockContainerStyles,
  blockGridStyles,
  blockSectionStyles,
  blockToneAttributes,
  type BlockContainerVariants,
  type BlockGridVariants,
  type BlockSectionVariants,
} from "./styles.js";
