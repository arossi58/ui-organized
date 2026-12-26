import { test, expect, type Page } from "@playwright/test";
import { FORM_SCENARIOS, type FormScenario } from "./scenarios/index.js";
import { mountScenario, renderedIn, type Framework } from "./mount.js";

/**
 * Each library's components inside a real form: what Submit sends, whether it
 * gets past validation, and what Reset brings back.
 *
 * The other browser specs look at a component on its own, and none of them
 * submits or resets anything, so a Select that shows one option and sends
 * another passed all of them. Here each scenario mounts in the harness's form
 * wrapper (`?form`, see `wrapInForm` in harness.ts), replays its steps, and
 * reads the form back through the browser's own APIs: `FormData`, each
 * control's `validity`, the submit count, and where focus ended up.
 *
 * Two checks, because one alone misses things:
 *  - **Against React,** as everywhere else in this package, so a library that
 *    differs is named on its own.
 *  - **Against the scenario's `expect`,** for each library separately, because
 *    some form bugs are shared by all four (a value sent as its display text),
 *    and comparing four wrong answers finds nothing.
 *
 * Rides the keyboard gate's config (`playwright.interaction.config.ts`) and so
 * its CI job: titles start `<Component> / `, which files each row under its
 * component as the interaction spec's rows are.
 */

interface FormSnapshot {
  /** `new FormData(form)`, a file as `file:<name>`. */
  entries: [string, string][];
  /** Each control failing validation, and whether the browser can show it its message. */
  invalid: { control: string; reportable: boolean }[];
  /** Submits that got past validation. */
  submitted: number;
  /** Where focus is, described the same way for all four libraries. */
  focus: string;
  /** For each of `expect.shows`, the match's `value` or text, or how many match, in order. */
  shows: (string | null)[];
}

async function snapshot(page: Page, scenario: FormScenario): Promise<FormSnapshot> {
  return page.evaluate((shows) => {
    const form = document.getElementById("parity-form") as HTMLFormElement | null;
    if (!form) throw new Error("parity harness: the form wrapper is missing");
    const mount = document.getElementById("mount")!;

    const describe = (el: Element | null): string => {
      if (!el || el === document.body) return "body";
      if (el.id === "parity-submit" || el.id === "parity-reset") return `#${el.id}`;
      if (!mount.contains(el)) return "outside the mount";
      const name = el.getAttribute("name");
      const part = el.getAttribute("data-part");
      const type = el instanceof HTMLInputElement ? el.type : null;
      return [
        el.tagName.toLowerCase(),
        type ? `[type=${type}]` : "",
        name ? `[name=${name}]` : "",
        part ? `[data-part=${part}]` : "",
      ].join("");
    };

    const entries: [string, string][] = [...new FormData(form)].map(([key, value]) => [
      key,
      typeof value === "string" ? value : `file:${value.name}`,
    ]);

    // A fieldset's validity is its descendants', so counting it would report
    // each invalid control twice.
    const invalid = [...form.elements]
      .filter(
        (el): el is HTMLInputElement =>
          "validity" in el &&
          !(el instanceof HTMLFieldSetElement) &&
          !(el as HTMLInputElement).validity.valid,
      )
      .map((el) => ({
        control: describe(el),
        reportable: el.type !== "hidden" && el.checkVisibility({ visibilityProperty: true }),
      }));

    const read = ({
      selector,
      value,
      count,
    }: {
      selector: string;
      value?: string;
      count?: number;
    }) => {
      if (count !== undefined) return String(mount.querySelectorAll(selector).length);
      const el = mount.querySelector(selector);
      if (!el) return null;
      if (value !== undefined) return (el as HTMLInputElement).value ?? null;
      return (el.textContent ?? "").replace(/\s+/g, " ").trim();
    };

    return {
      entries,
      invalid,
      submitted: (window as { __paritySubmits?: number }).__paritySubmits ?? 0,
      focus: describe(document.activeElement),
      shows: shows.map(read),
    };
  }, scenario.expect?.shows ?? []);
}

/** A reset or a change can land a frame late in any of the four; read after it has. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0))),
      ),
  );
}

/** What `expect` says each library's form must hold, as a list of what it doesn't. */
function unmet(scenario: FormScenario, got: FormSnapshot): string[] {
  const want = scenario.expect;
  if (!want) return [];
  const problems: string[] = [];
  const show = (value: unknown) => JSON.stringify(value);
  if (want.entries && show(got.entries) !== show(want.entries))
    problems.push(`sends ${show(got.entries)}, expected ${show(want.entries)}`);
  if (want.valid !== undefined && (got.invalid.length === 0) !== want.valid)
    problems.push(
      want.valid
        ? `is invalid: ${got.invalid.map((entry) => entry.control).join(", ")}`
        : "is valid, expected it to block the submit",
    );
  if (want.submitted !== undefined && got.submitted !== want.submitted)
    problems.push(`submitted ${got.submitted} time(s), expected ${want.submitted}`);
  if (want.reportable) {
    const silent = got.invalid.filter((entry) => !entry.reportable);
    if (silent.length)
      problems.push(
        `blocks the submit with no message: ${silent.map((entry) => entry.control).join(", ")} is invalid and not shown`,
      );
  }
  if (want.focus !== undefined && got.focus !== want.focus)
    problems.push(`leaves focus on ${got.focus}, expected ${want.focus}`);
  (want.shows ?? []).forEach((check, index) => {
    const expected = check.count !== undefined ? String(check.count) : (check.value ?? check.text);
    if (got.shows[index] !== expected)
      problems.push(
        `${check.selector} shows ${show(got.shows[index])}, expected ${show(expected)}`,
      );
  });
  return problems;
}

for (const scenario of FORM_SCENARIOS) {
  test(`${scenario.component} / form · ${scenario.name}`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(String(error)));

    const results = new Map<Framework, FormSnapshot>();
    const problems: string[] = [];

    for (const framework of renderedIn(scenario)) {
      errors.length = 0;
      await mountScenario(page, framework, scenario, { form: true });
      await settle(page);
      const got = await snapshot(page, scenario);
      results.set(framework, got);
      for (const problem of unmet(scenario, got)) problems.push(`${framework} ${problem}`);
      for (const error of errors) problems.push(`${framework} raised ${error}`);
    }

    const reference = results.get("react")!;
    for (const [framework, got] of results) {
      if (framework === "react") continue;
      if (JSON.stringify(got) !== JSON.stringify(reference))
        problems.push(
          `${framework} differs from react:\n      react   ${JSON.stringify(reference)}\n      ${framework.padEnd(7)} ${JSON.stringify(got)}`,
        );
    }

    await testInfo.attach("form", {
      contentType: "application/json",
      body: JSON.stringify({
        component: scenario.component,
        scenario: scenario.name,
        results: Object.fromEntries(results),
        problems,
      }),
    });

    expect(
      problems,
      problems.length
        ? `${scenario.component} / ${scenario.name}:\n${problems.map((p) => `  · ${p}`).join("\n")}`
        : "",
    ).toEqual([]);
  });
}
