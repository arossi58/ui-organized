import { expect, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * Blocks look the same whichever stylesheet loads last, and stay inside their
 * own edges.
 *
 * - Import order. A Svelte or Vue component imports its own CSS from its JS,
 *   so a bundler can put the components' CSS after the blocks' stylesheet,
 *   where React's app puts it before. A block rule that overrides a component
 *   at the component's own weight wins in one order and loses in the other:
 *   SettingsSection's card stacked its heading, and CategoryFilters indented
 *   its groups. Every blocks-core selector starts with a `.block-` class
 *   (blocks-core's layout test holds that), so the page's rules split into the
 *   blocks' and everything else. Each test loads the two halves both ways
 *   round and compares the computed style of every element in the story.
 * - Edges. Nothing in a block is drawn past its sides, where it would widen
 *   the page wherever the block meets the edge of the screen. A visually
 *   hidden 1px line is allowed its -1px margin.
 */

const PROPS = [
  "display",
  "position",
  "padding-top",
  "padding-right",
  "padding-bottom",
  "padding-left",
  "margin-top",
  "margin-right",
  "margin-bottom",
  "margin-left",
  "row-gap",
  "column-gap",
  "grid-template-columns",
  "flex-direction",
  "flex-wrap",
  "flex-grow",
  "flex-shrink",
  "align-items",
  "justify-content",
  "width",
  "height",
  "min-width",
  "max-width",
  "min-height",
  "overflow-x",
  "overflow-y",
  "border-top-width",
  "border-left-width",
  "border-top-color",
  "border-top-left-radius",
  "color",
  "background-color",
  "font-size",
  "font-weight",
  "line-height",
  "text-align",
  "box-sizing",
  "white-space",
  "text-decoration-line",
  "cursor",
];

/** What differs, element by element, between the two orders. */
function orderDifferences(page: Page): Promise<string[]> {
  return page.evaluate((props) => {
    const isBlocks = (rule: CSSRule): boolean => {
      if (rule instanceof CSSStyleRule) {
        return rule.selectorText.split(/,(?![^(]*\))/).every((s) => s.trim().startsWith(".block-"));
      }
      if (
        rule instanceof CSSMediaRule ||
        rule instanceof CSSContainerRule ||
        rule instanceof CSSSupportsRule
      ) {
        const inner = [...rule.cssRules];
        return inner.length > 0 && inner.every(isBlocks);
      }
      return false;
    };
    const blocks: string[] = [];
    const rest: string[] = [];
    for (const node of [
      ...document.querySelectorAll<HTMLStyleElement | HTMLLinkElement>(
        "style, link[rel=stylesheet]",
      ),
    ]) {
      let rules: CSSRule[];
      try {
        rules = [...(node.sheet?.cssRules ?? [])];
      } catch {
        continue;
      }
      for (const rule of rules) {
        // The library's stylesheets are each one `@layer ui-organized` block
        // (#225), so a layer is split into its rules, each kept in its layer.
        if (rule instanceof CSSLayerBlockRule) {
          for (const inner of rule.cssRules) {
            (isBlocks(inner) ? blocks : rest).push(`@layer ${rule.name} { ${inner.cssText} }`);
          }
        } else {
          (isBlocks(rule) ? blocks : rest).push(rule.cssText);
        }
      }
      node.remove();
    }
    const sheet = document.createElement("style");
    document.head.append(sheet);
    const elements = [...document.querySelectorAll("#storybook-root *")];
    const snap = (css: string[]) => {
      sheet.textContent = css.join("\n");
      return elements.map((el) => {
        const style = getComputedStyle(el);
        return props.map((p) => style.getPropertyValue(p));
      });
    };
    const after = snap([...rest, ...blocks]);
    const before = snap([...blocks, ...rest]);
    const found = new Set<string>();
    elements.forEach((el, i) =>
      props.forEach((p, j) => {
        if (after[i]![j] !== before[i]![j]) {
          found.add(
            `${el.getAttribute("class") ?? el.tagName} | ${p}: ${after[i]![j]} / ${before[i]![j]}`,
          );
        }
      }),
    );
    return [...found];
  }, PROPS);
}

/**
 * Anything drawn past the block's sides, with how far. What scrolls inside a
 * scroller of the block's own, as a board's columns do, is clipped by it, so
 * only the scroller is measured.
 */
function pastTheEdges(page: Page, root: string): Promise<string[]> {
  return page.evaluate((selector) => {
    const block = document.querySelector(selector)!;
    const edge = block.getBoundingClientRect();
    const clipped = (el: Element) => {
      for (let up = el.parentElement; up && up !== block; up = up.parentElement) {
        if (getComputedStyle(up).overflowX !== "visible") return true;
      }
      return false;
    };
    return [...block.querySelectorAll("*")].flatMap((el) => {
      if (clipped(el)) return [];
      const box = el.getBoundingClientRect();
      if (box.width <= 1) return [];
      const out = Math.max(edge.left - box.left, box.right - edge.right);
      return out > 0.5 ? [`${el.getAttribute("class") ?? el.tagName}: ${out}px`] : [];
    });
  }, root);
}

for (const story of [
  "components-app-blocks-settingssection--in-card",
  "components-app-blocks-settingssection--danger",
  "components-blocks-categoryfilters--default",
  "components-blocks-awards--linked",
  "components-blocks-blogposts--default",
  "components-blocks-careers--default",
  "components-blocks-events--default",
  "components-blocks-productcard--default",
  "components-blocks-productheader--default",
  "components-blocks-reviews--default",
  "components-blocks-comparisontable--default",
  "components-blocks-cart--default",
  "components-blocks-checkout--default",
  "components-blocks-integrations--default",
  "components-blocks-changelog--default",
  "components-app-blocks-activityfeed--default",
  "components-app-blocks-onboardingchecklist--default",
]) {
  storyTest(story, "looks the same whichever stylesheet loads last", async (page) => {
    expect(await orderDifferences(page)).toEqual([]);
  });
}

for (const [story, root] of [
  ["components-app-blocks-commentthread--default", ".block-comment-thread"],
  ["components-app-blocks-activityfeed--default", ".block-activity-feed"],
  ["components-app-blocks-kanbanboard--default", ".block-kanban-board"],
  ["components-app-blocks-kanbanboard--narrow", ".block-kanban-board"],
] as const) {
  storyTest(story, "draws nothing past its sides", async (page) => {
    expect(await pastTheEdges(page, root)).toEqual([]);
  });
}
