import { expect, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * OnboardingChecklist: what a static screenshot cannot show.
 *
 * - It is a section named by its title, with the progress in words over the
 *   bar and the steps in an ordered list.
 * - The header is the toggle: it folds the steps away and back, by pointer
 *   and by keyboard, while the progress stays in view.
 * - Only the first unfinished step shows its action. Finishing it (the
 *   page's state) moves the progress on and opens the next; a title opens its
 *   own step and closes the other.
 * - A checkable step is a real checkbox named by its title.
 * - Dismissing is reported: the page stops rendering it.
 * - A step's action sits beside its description from 30rem, and under it
 *   narrower.
 */

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const ID = "components-app-blocks-onboardingchecklist";

storyTest(
  `${ID}--default`,
  "is a section named by its title, with progress in words",
  async (page) => {
    const checklist = page.getByRole("region", { name: "Get started" });
    await expect(checklist).toBeVisible();
    await expect(checklist.locator(".progress__label")).toHaveText("2 of 5 done");
    await expect(checklist.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "40");
    await expect(checklist.locator("ol > li")).toHaveCount(5);
    await expect(checklist.getByRole("heading", { level: 4 })).toHaveCount(5);
    // Done or not is said in words, not only drawn.
    await expect(checklist.locator("ol > li").first()).toContainText("Completed");
    await expect(checklist.locator("ol > li").nth(2)).toContainText("Not completed");
  },
);

storyTest(
  `${ID}--default`,
  "folds the steps away from its header and back, by keyboard too",
  async (page) => {
    const checklist = page.getByRole("region", { name: "Get started" });
    const toggle = checklist.getByRole("button", { name: "Get started Show steps" });
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(checklist.locator("ol")).toBeHidden();
    await expect(checklist.locator(".progress__label")).toBeVisible();
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(checklist.locator("ol")).toBeVisible();
  },
);

storyTest(
  `${ID}--default`,
  "opens the next step when one is finished, and one at a time",
  async (page) => {
    const checklist = page.getByRole("region", { name: "Get started" });
    const project = checklist.getByRole("button", { name: "Create your first project" });
    const connect = checklist.getByRole("button", { name: "Connect your calendar" });
    await expect(project).toHaveAttribute("aria-expanded", "true");
    await expect(connect).toHaveAttribute("aria-expanded", "false");
    await expect(checklist.getByRole("button", { name: "Connect", exact: true })).toBeHidden();

    await checklist.getByRole("button", { name: "New project" }).click();
    await expect(checklist.locator(".progress__label")).toHaveText("3 of 5 done");
    await expect(connect).toHaveAttribute("aria-expanded", "true");
    await expect(project).toHaveAttribute("aria-expanded", "false");
    await expect(checklist.getByRole("button", { name: "Connect", exact: true })).toBeVisible();

    // A title opens its own step and closes the other.
    const photo = checklist.getByRole("button", { name: "Add your photo" });
    await photo.click();
    await expect(photo).toHaveAttribute("aria-expanded", "true");
    await expect(connect).toHaveAttribute("aria-expanded", "false");
    await expect(checklist.getByRole("link", { name: "Edit profile" })).toBeVisible();
  },
);

storyTest(`${ID}--default`, "ticks a checkable step from its checkbox", async (page) => {
  const checklist = page.getByRole("region", { name: "Get started" });
  const box = checklist.getByRole("checkbox", { name: "Read the getting started guide" });
  await expect(box).not.toBeChecked();
  // The drawn box sits over the input, as a label's control does: press that.
  await checklist.locator(".block-onboarding-checklist__checkbox").click();
  await expect(box).toBeChecked();
  await expect(checklist.locator(".progress__label")).toHaveText("3 of 5 done");
});

storyTest(`${ID}--default`, "reports a dismiss, and the page stops rendering it", async (page) => {
  const checklist = page.getByRole("region", { name: "Get started" });
  await checklist.getByRole("button", { name: "Dismiss getting started" }).click();
  await expect(page.getByRole("region", { name: "Get started" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Show the checklist again" })).toBeVisible();
});

storyTest(`${ID}--collapsed`, "starts folded, the progress still in view", async (page) => {
  const checklist = page.getByRole("region", { name: "Get started" });
  await expect(checklist.getByRole("button", { name: "Get started Show steps" })).toHaveAttribute(
    "aria-expanded",
    "false",
  );
  await expect(checklist.locator("ol")).toBeHidden();
  await expect(checklist.locator(".progress__label")).toHaveText("2 of 5 done");
});

storyTest(
  `${ID}--complete`,
  "shows the page's message in place of the steps once all are done",
  async (page) => {
    const checklist = page.getByRole("region", { name: "Get started" });
    await expect(checklist).toHaveClass(/block-onboarding-checklist--complete/);
    await expect(checklist.locator("ol")).toHaveCount(0);
    await expect(checklist).toContainText("You are all set.");
    await expect(checklist.locator(".progress__label")).toHaveText("5 of 5 done");
  },
);

storyTest(
  `${ID}--all-steps`,
  "sets a step's action beside its description from 30rem, and under it narrower",
  async (page) => {
    const measure = () =>
      page.getByTestId("checklist-all").evaluate((root) => {
        const body = root.querySelectorAll(".block-onboarding-checklist__task-body")[2]!;
        const text = body
          .querySelector(".block-onboarding-checklist__task-description")!
          .getBoundingClientRect();
        const action = body
          .querySelector(".block-onboarding-checklist__task-action")!
          .getBoundingClientRect();
        return {
          width: root.getBoundingClientRect().width,
          beside: action.left >= text.right - 0.5,
          under: action.top >= text.bottom - 0.5,
          pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        };
      });
    const wide = await measure();
    expect(wide.width).toBe(560);
    expect(wide.beside).toBe(true);
    await resize(page, 380);
    const narrow = await measure();
    expect(narrow.width).toBeLessThan(480);
    expect(narrow.under).toBe(true);
    expect(narrow.pageOverflow).toBe(false);
  },
);
