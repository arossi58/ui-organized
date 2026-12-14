import AxeBuilder from "@axe-core/playwright";
import { expect, type Locator, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * TodoList: what a screenshot of it can't show. Adding from the keyboard and
 * where focus stays, ticking, filtering, and where focus goes when a task
 * leaves the view (removed, cleared, or ticked under a filter that hides it).
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const box = async (locator: Locator) => (await locator.boundingBox())!;
const pageFits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const labels = (scope: Locator) => scope.locator(".block-todo-list__item .checkbox__label");

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-app-blocks-todolist--default",
    `${dir}: the filter takes the whole width when narrow, and its own width from 30rem`,
    async (page) => {
      const list = page.locator('[data-testid="todo-default"]');
      const filter = list.locator(".block-todo-list__filter .segmented");
      await resize(page, 1280);
      const wide = await box(filter);
      const root = await box(list);
      expect(wide.width).toBeLessThan(root.width - 1);
      // The remove button sits at the end of its row, the label at the start.
      const row = await box(list.locator(".block-todo-list__item").first());
      const remove = await box(list.locator(".block-todo-list__remove").first());
      if (dir === "rtl") expect(remove.x - row.x).toBeLessThan(4);
      else expect(row.x + row.width - (remove.x + remove.width)).toBeLessThan(4);

      await resize(page, 360);
      const narrow = await box(filter);
      const narrowRoot = await box(list);
      expect(Math.abs(narrow.width - narrowRoot.width)).toBeLessThan(1);
      expect(await pageFits(page)).toBe(true);
    },
    { dir },
  );
}

storyTest(
  "components-app-blocks-todolist--default",
  "labels each checkbox by its task, strikes the done ones through, and adds from the keyboard",
  async (page) => {
    const list = page.getByRole("region", { name: "Team meeting" });
    const status = list.getByRole("status");
    await expect(status).toHaveText("");
    await expect(list.getByRole("checkbox", { name: "Draft the agenda" })).toBeChecked();
    await expect(list.getByRole("checkbox", { name: "Book the room" })).not.toBeChecked();
    const done = list.locator('[data-todo-id="agenda"] .checkbox__label');
    await expect(done).toHaveCSS("text-decoration-line", "line-through");
    await expect(list.locator(".block-todo-list__remaining")).toHaveText("Tasks left: 3");

    const field = list.getByRole("textbox", { name: "New task" });
    await field.fill("   ");
    await field.press("Enter");
    await expect(list.locator(".block-todo-list__item")).toHaveCount(5);
    await field.fill("  Print the badges ");
    await field.press("Enter");
    await expect(labels(list).last()).toHaveText("Print the badges");
    await expect(field).toHaveValue("");
    await expect(field).toBeFocused();
    await expect(status).toHaveText("Print the badges added");
    await expect(list.locator(".block-todo-list__remaining")).toHaveText("Tasks left: 4");

    // Ticked by the keyboard.
    const invites = list.getByRole("checkbox", { name: "Send the invites" });
    await invites.focus();
    await page.keyboard.press("Space");
    await expect(invites).toBeChecked();
    await expect(list.locator(".block-todo-list__remaining")).toHaveText("Tasks left: 3");

    const results = await new AxeBuilder({ page }).include(".block-todo-list").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  },
);

storyTest(
  "components-app-blocks-todolist--default",
  "after a removal focus moves to the next task's remove button, then the one before",
  async (page) => {
    const list = page.getByRole("region", { name: "Team meeting" });
    await list.getByRole("button", { name: "Remove Book the room" }).click();
    await expect(list.locator('[data-todo-id="room"]')).toHaveCount(0);
    await expect(list.getByRole("button", { name: "Remove Send the invites" })).toBeFocused();
    await expect(list.getByRole("status")).toHaveText("Book the room removed");

    await list.getByRole("button", { name: "Remove Order lunch" }).click();
    await expect(
      list.getByRole("button", { name: "Remove Share last week's notes" }),
    ).toBeFocused();
  },
);

storyTest(
  "components-app-blocks-todolist--default",
  "filters the view, moves focus on when a tick hides a task, and clears the done ones",
  async (page) => {
    const list = page.getByRole("region", { name: "Team meeting" });
    const filter = list.getByRole("radiogroup", { name: "Show" });
    await filter.getByText("Active").click();
    await expect(labels(list)).toHaveText(["Book the room", "Send the invites", "Order lunch"]);

    await list.getByRole("checkbox", { name: "Book the room" }).focus();
    await page.keyboard.press("Space");
    await expect(labels(list)).toHaveText(["Send the invites", "Order lunch"]);
    await expect(list.getByRole("button", { name: "Remove Send the invites" })).toBeFocused();

    await filter.getByText("Done").click();
    await expect(labels(list)).toHaveText([
      "Draft the agenda",
      "Book the room",
      "Share last week's notes",
    ]);
    await list.getByRole("button", { name: "Clear completed" }).click();
    await expect(list.locator(".block-todo-list__items")).toHaveCount(0);
    await expect(list.locator(".block-todo-list__empty")).toHaveText("No tasks here.");
    await expect(list.locator(".block-todo-list__empty")).toBeFocused();
    await expect(list.getByRole("button", { name: "Clear completed" })).toHaveCount(0);

    await filter.getByText("All").click();
    await expect(labels(list)).toHaveText(["Send the invites", "Order lunch"]);
  },
);

storyTest(
  "components-app-blocks-todolist--empty",
  "with no tasks shows the caller's empty state, and the first task replaces it",
  async (page) => {
    const list = page.locator('[data-testid="todo-empty"]');
    await expect(list.getByRole("heading", { name: "Nothing to do" })).toBeVisible();
    await expect(list.locator(".block-todo-list__remaining")).toHaveText("Tasks left: 0");
    const field = list.getByRole("textbox", { name: "New task" });
    await field.fill("Book the room");
    await list.getByRole("button", { name: "Add", exact: true }).click();
    await expect(labels(list)).toHaveText(["Book the room"]);
    await expect(field).toBeFocused();
  },
);
