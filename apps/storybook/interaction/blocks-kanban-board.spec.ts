import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { storyTest } from "../shared/interaction";

/**
 * KanbanBoard: what a screenshot of it can't show. The columns scrolling
 * inside the board and never the page, the Move menu that is the keyboard's
 * way to move a card, where focus is and what is announced once the caller
 * has moved it, and a mouse drag.
 */

async function resize(page: Page, width: number, height = 900) {
  await page.setViewportSize({ width, height });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const box = async (locator: Locator) => (await locator.boundingBox())!;
const pageFits = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
const column = (scope: Page | Locator, id: string) => scope.locator(`[data-column-id="${id}"]`);
const cardIds = (scope: Page | Locator, id: string) =>
  column(scope, id)
    .locator("[data-kanban-card]")
    .evaluateAll((cards) => cards.map((card) => (card as HTMLElement).dataset.kanbanCard));
const moveButton = (scope: Page | Locator, id: string) =>
  scope.locator(`[data-kanban-move="${id}"]`);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    "components-app-blocks-kanbanboard--default",
    `${dir}: the columns share a row, and scroll sideways inside the board when narrow`,
    async (page) => {
      await resize(page, 1280);
      const board = page.locator(".block-kanban-board__columns");
      const lanes = page.locator(".block-kanban-board__lane");
      await expect(lanes).toHaveCount(4);
      const first = await box(lanes.nth(0));
      const second = await box(lanes.nth(1));
      expect(Math.abs(first.y - second.y)).toBeLessThan(1);
      if (dir === "rtl") expect(second.x + second.width).toBeLessThanOrEqual(first.x);
      else expect(first.x + first.width).toBeLessThanOrEqual(second.x);
      expect(await pageFits(page)).toBe(true);

      for (const width of [700, 390, 340]) {
        await resize(page, width);
        expect(await pageFits(page), String(width)).toBe(true);
        const scrolls = await board.evaluate((el) => el.scrollWidth > el.clientWidth);
        expect(scrolls, String(width)).toBe(true);
        const lane = await box(lanes.nth(0));
        const all = await box(board);
        expect(lane.width, String(width)).toBeLessThan(all.width);
        // From 30rem a column keeps its 16rem; below, it is most of the board.
        if (width === 700) expect(Math.round(lane.width)).toBe(256);
        else expect(lane.width, String(width)).toBeGreaterThan(all.width * 0.6);
      }
    },
    { dir },
  );
}

storyTest(
  "components-app-blocks-kanbanboard--default",
  "names each column by its title and count, and each card's Move button by the card",
  async (page) => {
    const board = page.getByRole("region", { name: "Launch", exact: true });
    await expect(board.getByRole("heading", { level: 2, name: "Launch" })).toBeVisible();
    const doing = board.getByRole("region", { name: "In progress Cards: 2 of 2" });
    await expect(doing).toBeVisible();
    await expect(doing.getByRole("heading", { level: 3, name: "In progress" })).toBeVisible();
    await expect(doing.locator("[data-kanban-card]")).toHaveCount(2);
    await expect(
      doing.getByRole("heading", { level: 4, name: "Build the board block" }),
    ).toBeVisible();
    const move = board.getByRole("button", { name: "Move Build the board block" });
    await expect(move).toHaveAttribute("aria-haspopup", "menu");
    await expect(move).toHaveAccessibleDescription("Or drag the card to another column.");
    await expect(board.getByRole("region", { name: "Done Cards: 0" })).toContainText(
      "No cards yet",
    );

    const results = await new AxeBuilder({ page }).include(".block-kanban-board").analyze();
    expect(results.violations.map((v) => v.id)).toEqual([]);
  },
);

storyTest(
  "components-app-blocks-kanbanboard--default",
  "moves a card from its Move menu by keyboard, says where it went, and keeps focus on its button",
  async (page) => {
    const board = page.locator('[data-testid="kanban-default"]');
    const status = board.locator('.block-kanban-board__status[role="status"]');
    await expect(status).toHaveText("");

    await moveButton(board, "icons").focus();
    await page.keyboard.press("Enter");
    const menu = page.getByRole("menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem")).toHaveText([
      "Move up",
      "Move to In progress",
      "Move to In review",
      "Move to Done",
    ]);
    await expect(menu).toBeFocused();
    // The first item is highlighted as the menu opens; Done is three down.
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    await expect(menu.getByRole("menuitem", { name: "Move to Done" })).toHaveAttribute(
      "data-highlighted",
    );
    await page.keyboard.press("Enter");
    await expect(menu).toHaveCount(0);
    await expect.poll(() => cardIds(page, "done")).toEqual(["icons"]);
    await expect.poll(() => cardIds(page, "backlog")).toEqual(["tokens"]);
    await expect(status).toHaveText("Pick a glyph for Move moved to Done, position 1 of 1");
    await expect(moveButton(board, "icons")).toBeFocused();

    // Within a column: up, from the same button, still focused.
    await moveButton(board, "docs").click();
    await page.getByRole("menuitem", { name: "Move up" }).click();
    await expect.poll(() => cardIds(page, "doing")).toEqual(["docs", "board"]);
    await expect(status).toHaveText("Write the usage guide moved to In progress, position 1 of 2");
    await expect(moveButton(board, "docs")).toBeFocused();

    // Past its limit, a column's count is a warning, and the words say so too.
    await moveButton(board, "parity").click();
    await page.getByRole("menuitem", { name: "Move to In progress" }).click();
    const doing = column(board, "doing").locator("section");
    await expect(doing).toHaveAttribute("data-over-limit");
    await expect(doing.locator(".block-kanban-board__count")).toHaveText("3 of 2");
    await expect(page.getByRole("region", { name: "In progress Cards: 3 of 2" })).toBeVisible();
    await expect(moveButton(board, "parity")).toBeFocused();
  },
);

storyTest(
  "components-app-blocks-kanbanboard--default",
  "Escape closes the Move menu and hands focus back, moving nothing",
  async (page) => {
    const board = page.locator('[data-testid="kanban-default"]');
    await moveButton(board, "board").click();
    await expect(page.getByRole("menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(moveButton(board, "board")).toBeFocused();
    await expect.poll(() => cardIds(page, "doing")).toEqual(["board", "docs"]);
  },
);

storyTest(
  "components-app-blocks-kanbanboard--default",
  "a mouse drags a card between columns, with a line where it will land",
  async (page) => {
    const engine = page.context().browser()?.browserType().name();
    test.skip(
      engine !== "chromium",
      "Playwright drives HTML drag and drop reliably in Chromium only; the Move menu is the path tested everywhere",
    );
    const board = page.locator('[data-testid="kanban-default"]');
    const card = board.locator('[data-kanban-card="tokens"]');
    const target = board.locator('[data-kanban-card="parity"]');
    const to = await box(target);
    await card.hover();
    await page.mouse.down();
    // Moved in steps, so the browser starts a drag and fires dragover on the way.
    await page.mouse.move(to.x + to.width / 2, to.y + 4, { steps: 12 });
    await page.mouse.move(to.x + to.width / 2, to.y + 6, { steps: 2 });
    await expect(column(board, "review").locator("section")).toHaveAttribute("data-drop-target");
    await expect(target).toHaveAttribute("data-drop-before");
    await page.mouse.up();
    await expect.poll(() => cardIds(page, "review")).toEqual(["tokens", "parity"]);
    await expect(board.locator(".block-kanban-board__status")).toHaveText(
      "Audit the spacing tokens moved to In review, position 1 of 2",
    );
    await expect(board.locator("[data-drop-target], [data-dragging]")).toHaveCount(0);
  },
);

storyTest(
  "components-app-blocks-kanbanboard--read-only",
  "read-only, nothing moves: no Move buttons, nothing draggable, and the titles are links",
  async (page) => {
    const board = page.locator('[data-testid="kanban-read-only"]');
    await expect(board).toHaveClass(/block-kanban-board--read-only/);
    await expect(board.locator("[data-kanban-move], [draggable]")).toHaveCount(0);
    await expect(board.getByRole("link", { name: "Build the board block" })).toHaveAttribute(
      "href",
      "#board",
    );
  },
);

storyTest(
  "components-app-blocks-kanbanboard--inverse",
  "takes the inverse band's colours",
  async (page) => {
    const color = (selector: string) =>
      page
        .locator(selector)
        .first()
        .evaluate((el) => getComputedStyle(el).color);
    const band = await page
      .locator(".block-section")
      .first()
      .evaluate((el) => getComputedStyle(el).backgroundColor);
    const light = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(band).not.toBe(light);
    expect(await color(".block-kanban-board__title")).toBe(await color(".block-section"));
  },
);
