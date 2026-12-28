import { type Page } from "@playwright/test";
import type { ParityWindow } from "./harness.js";
import {
  ANGULAR_COMPONENTS,
  SCENARIOS,
  type BrowserScenario,
  type FormStep,
} from "./scenarios/index.js";

/** What deciding which libraries take part reads from a scenario of either kind. */
type Participation = Pick<BrowserScenario, "component" | "skip">;

/** What mounting reads: a `BrowserScenario`, or a `FormScenario` with its extra steps. */
interface Mountable extends Participation {
  props?: Record<string, unknown>;
  steps: FormStep[];
  dir?: "rtl";
}

/**
 * Mounting a scenario, shared by every gate that drives one.
 *
 * The parity gate captures the DOM afterwards; the a11y gate runs axe against
 * the live page. What happens *before* that — navigate the right page, wait for
 * the mount, replay the steps, name the framework in every failure — is the same
 * work, and it was the expensive half to get right.
 *
 * Kept here rather than exported from `parity.browser.spec.ts` because a spec
 * file that another spec imports runs its own tests twice.
 */

export const FRAMEWORKS = ["react", "svelte", "vue", "angular"] as const;
export type Framework = (typeof FRAMEWORKS)[number];

/**
 * React is the reference; every other library is compared against it rather
 * than against each other, so a divergence names one culprit instead of two.
 * Angular joins only for what it has implemented — a scenario it cannot render
 * yet is compared across the other three rather than skipped.
 */
export function comparedIn(scenario: Participation): Framework[] {
  const others: Framework[] = ["svelte", "vue"];
  if (ANGULAR_COMPONENTS.has(scenario.component)) others.push("angular");
  const skipped = new Set((scenario.skip ?? []).map((entry) => entry.framework));
  return others.filter((framework) => !skipped.has(framework));
}

/** Every library that can render this scenario at all, React included. */
export function renderedIn(scenario: Participation): Framework[] {
  return ["react", ...comparedIn(scenario)];
}

/**
 * React spells the class prop `className`; every other library spells it
 * `class`.
 *
 * Scenarios are written in React's spelling because React is the reference, so
 * the rename happens here rather than in the pages — the same rename the SSR
 * gate does, and for the same reason: each side should receive only its own
 * spelling, so none of them gets a stray unknown prop.
 */
export function inDialect(
  props: Record<string, unknown>,
  framework: Framework,
): Record<string, unknown> {
  if (framework === "react" || !("className" in props)) return props;
  const { className, ...rest } = props;
  return { ...rest, class: className };
}

/**
 * Navigate to one framework's page, mount the scenario, and replay its steps.
 *
 * Every failure names the framework. Without it, a step that only one library
 * fails to reach reports as an anonymous timeout and finding out which of the
 * four it was means running them by hand.
 */
/**
 * A `copyProps` step: hand the page's fixture its props again as deep copies
 * (see registerCopyProps in harness.ts), let it render, and say what that
 * replaced. Every control on the page before (links, buttons, form fields,
 * anything with a tabindex) should still be in the document, and focus should
 * still be where it was. `null` when both hold.
 *
 * Exported for the interaction gate's sweep of the blocks.
 */
export async function copyProps(page: Page): Promise<string | null> {
  return page.evaluate(async () => {
    const parity = window as ParityWindow;
    if (!parity.__parityCopyProps) return "the page has no way to hand its fixture new props";
    const describe = (el: Element | null) => {
      if (!el) return "(nothing)";
      const cls = typeof (el as HTMLElement).className === "string" ? (el as HTMLElement).className : "";
      return `<${el.tagName.toLowerCase()}${cls ? ` class="${cls}"` : ""}>`;
    };
    const CONTROLS = "a[href], button, input, select, textarea, [tabindex]";
    const before = [...document.querySelectorAll(CONTROLS)];
    const focused = document.activeElement;
    await parity.__parityCopyProps();
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    await parity.__paritySettle?.();
    const problems: string[] = [];
    const replaced = before.filter((el) => !el.isConnected);
    if (replaced.length > 0) {
      const named = [...new Set(replaced.map(describe))].slice(0, 5).join(", ");
      problems.push(`${replaced.length} of ${before.length} controls were replaced (${named})`);
    }
    if (document.activeElement !== focused) {
      problems.push(`focus moved from ${describe(focused)} to ${describe(document.activeElement)}`);
    }
    return problems.length ? problems.join("; ") : null;
  });
}

/** A `drag` step's moves, and its hold before letting go. See the step's comment in scenario.ts. */
const DRAG_STEPS = 12;
const DRAG_HOLD_MS = 120;

/**
 * The target's box once it has stopped moving. Playwright's click waits for an
 * element to be stable; a raw mouse press does not, and a drawer's grabber is
 * still sliding up when the panel reports itself open, so the press would land
 * where the grabber was, on the backdrop below it.
 */
async function stableBox(page: Page, selector: string) {
  const locator = page.locator(selector).first();
  let last = await locator.boundingBox({ timeout: 5_000 });
  for (let tries = 0; tries < 40; tries++) {
    await page.waitForTimeout(50);
    const box = await locator.boundingBox({ timeout: 5_000 });
    if (box && last && box.x === last.x && box.y === last.y && box.height === last.height)
      return box;
    last = box;
  }
  throw new Error(`${selector} never stopped moving`);
}

/**
 * `form` mounts inside the harness's form wrapper (`?form`, see `wrapInForm`),
 * which the form steps need; the forms spec passes it, and nothing else does.
 */
export async function mountScenario(
  page: Page,
  framework: Framework,
  scenario: Mountable,
  { form = false }: { form?: boolean } = {},
): Promise<void> {
  const props = encodeURIComponent(JSON.stringify(inDialect(scenario.props ?? {}, framework)));
  const dir = scenario.dir === "rtl" ? "&dir=rtl" : "";
  const wrap = form ? "&form" : "";
  await page.goto(`/${framework}.html?component=${scenario.component}&props=${props}${dir}${wrap}`);
  try {
    await page.waitForSelector("html[data-parity-ready]", { state: "attached", timeout: 10_000 });
  } catch (cause) {
    // Without the framework in the message this reads as "the harness is
    // broken" when it means "one of four pages did not mount".
    throw new Error(`${framework}: ${scenario.component} never finished mounting`, { cause });
  }

  for (const step of scenario.steps) {
    let broke: string | null = null;
    try {
      if (step.do === "copyProps") broke = await copyProps(page);
      else if (step.do === "setProps")
        await page.evaluate(
          async (patch) => {
            const parity = window as ParityWindow;
            if (!parity.__paritySetProps)
              throw new Error("the page has no way to hand its fixture props");
            await parity.__paritySetProps(patch);
            await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
            await parity.__paritySettle?.();
          },
          inDialect(step.props, framework),
        );
      else if (step.do === "click")
        await page.locator(step.target).first().click({ timeout: 5_000, force: step.force });
      else if (step.do === "focus")
        await page.locator(step.target).first().focus({ timeout: 5_000 });
      else if (step.do === "hover")
        await page.locator(step.target).first().hover({ timeout: 5_000 });
      else if (step.do === "press") await page.keyboard.press(step.key);
      else if (step.do === "type") await page.keyboard.type(step.text);
      else if (step.do === "fill")
        await page.locator(step.target).first().fill(step.text, { timeout: 5_000 });
      else if (step.do === "submit" || step.do === "reset")
        await page.locator(`#parity-${step.do}`).click({ timeout: 5_000 });
      else if (step.do === "upload")
        await page
          .locator(step.target)
          .first()
          .setInputFiles(
            step.files.map((file) => ({
              name: file.name,
              mimeType: file.type ?? "text/plain",
              buffer: Buffer.from(file.content ?? file.name),
            })),
            { timeout: 5_000 },
          );
      else if (step.do === "awaitFocus")
        await page.waitForFunction(
          (selector) => {
            const active = document.activeElement;
            return !!active && (active.matches(selector) || !!active.closest(selector));
          },
          step.target,
          { timeout: 5_000 },
        );
      else if (step.do === "awaitHidden")
        await page.locator(step.target).first().waitFor({ state: "hidden", timeout: 5_000 });
      else if (step.do === "scroll") {
        await page
          .locator(step.target)
          .first()
          .evaluate((element, top) => {
            element.scrollTop = top;
          }, step.top);
        // The scroll event is dispatched on the next frame, and the library
        // renders from it on the one after.
        await page.evaluate(
          () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
        );
      } else if (step.do === "drag") {
        const box = await stableBox(page, step.target);
        const x = box.x + box.width / 2;
        const y = box.y + box.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        for (let i = 1; i <= DRAG_STEPS; i++) {
          await page.mouse.move(x, y + (step.dy * i) / DRAG_STEPS);
          await page.waitForTimeout(16);
        }
        // See the step's own comment: no fling, so the distance alone decides.
        await page.waitForTimeout(DRAG_HOLD_MS);
        await page.mouse.up();
      } else if (step.do === "clipboard")
        await page.evaluate((succeed) => {
          const writeText = () =>
            succeed
              ? Promise.resolve()
              : Promise.reject(new DOMException("Write permission denied.", "NotAllowedError"));
          Object.defineProperty(navigator, "clipboard", {
            configurable: true,
            value: { writeText },
          });
        }, step.writes === "succeed");
      // Short, so a state that never arrives reports as itself rather than as
      // the whole test running out of time 25 seconds later.
      else await page.locator(step.target).first().waitFor({ state: "attached", timeout: 5_000 });
    } catch (cause) {
      throw new Error(`${framework}: step ${JSON.stringify(step)} did not complete`, { cause });
    }
    // Outside the catch, so the message says what was lost rather than that a
    // step "did not complete".
    if (broke)
      throw new Error(`${framework}: ${scenario.component} handed equal props in new objects: ${broke}`);
  }

  // The last step's render, before anything reads the page. See registerSettle
  // in harness.ts for why only Angular has one to wait for.
  try {
    await page.evaluate(async (ms) => {
      const settle = (window as ParityWindow).__paritySettle;
      if (!settle) return;
      let timer: number | undefined;
      const late = new Promise((_, reject) => {
        timer = window.setTimeout(() => reject(new Error(`not stable after ${ms}ms`)), ms);
      });
      try {
        await Promise.race([settle(), late]);
      } finally {
        window.clearTimeout(timer);
      }
    }, 5_000);
  } catch (cause) {
    throw new Error(`${framework}: the page never settled after the last step`, { cause });
  }
}

/**
 * Two scenarios per component: the plain mount, and the richest end state.
 *
 * Ties go to the earlier scenario, so the choice is stable as scenarios are
 * added — a subset that silently reshuffles when someone appends a scenario is
 * one whose results stop being comparable run to run.
 */
export function audited(): BrowserScenario[] {
  const byComponent = new Map<string, BrowserScenario[]>();
  for (const scenario of SCENARIOS) {
    const list = byComponent.get(scenario.component) ?? [];
    list.push(scenario);
    byComponent.set(scenario.component, list);
  }

  const picked: BrowserScenario[] = [];
  for (const list of byComponent.values()) {
    const first = list[0]!;
    let richest = first;
    for (const scenario of list) {
      if ((scenario.steps?.length ?? 0) > (richest.steps?.length ?? 0)) richest = scenario;
    }
    picked.push(first);
    if (richest !== first) picked.push(richest);
  }
  return picked;
}
