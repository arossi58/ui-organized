import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * EventCalendar: what a static screenshot cannot show.
 *
 * - It is a section named by its title; the month is a table captioned by
 *   the range, with today marked as the current date.
 * - Previous, Next and Today move the range, which a polite live region
 *   says after the move (never on load).
 * - The view switch is a named radio group, driven by pointer and keys.
 * - A day's "more" opens that day in the day view and moves focus to the
 *   range heading, since the button pressed is gone.
 * - Events and hours are buttons that report themselves.
 * - The week places overlapping events in lanes (offset towards the end in
 *   either direction), draws the now line at its time, and clips an event
 *   that starts before the first hour to the top.
 * - Narrow, the page never scrolls sideways: the week scrolls inside itself.
 */

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const ID = "components-app-blocks-eventcalendar";

storyTest(
  `${ID}--month`,
  "is a section named by its title, its month a captioned table",
  async (page) => {
    const calendar = page.getByRole("region", { name: "Team calendar" });
    await expect(calendar).toBeVisible();
    await expect(calendar.getByRole("heading", { level: 2 })).toHaveText("Team calendar");
    await expect(calendar.locator(".block-event-calendar__range")).toHaveText("December 2026");
    const table = calendar.getByRole("table", { name: "December 2026" });
    await expect(table).toBeVisible();
    await expect(table.getByRole("columnheader")).toHaveCount(7);
    await expect(table.getByRole("columnheader").first()).toHaveAccessibleName("Monday");
    await expect(table.locator("tbody tr")).toHaveCount(5);
    const today = calendar.locator("[aria-current='date']");
    await expect(today).toHaveCount(1);
    await expect(today).toHaveText(/Wednesday 2 December/);
    // The live region says nothing on load.
    await expect(calendar.getByRole("status")).toHaveText("");
  },
);

storyTest(`${ID}--month`, "moves by a month, says so, and comes back to today", async (page) => {
  const calendar = page.getByRole("region", { name: "Team calendar" });
  const range = calendar.locator(".block-event-calendar__range");
  await calendar.getByRole("button", { name: "Next" }).click();
  await expect(range).toHaveText("January 2027");
  await expect(calendar.getByRole("status")).toHaveText("January 2027");
  await expect(calendar.getByRole("table", { name: "January 2027" })).toBeVisible();
  await calendar.getByRole("button", { name: "Previous" }).click();
  await calendar.getByRole("button", { name: "Previous" }).click();
  await expect(range).toHaveText("November 2026");
  await calendar.getByRole("button", { name: "Today" }).click();
  await expect(range).toHaveText("December 2026");
});

storyTest(`${ID}--month`, "names each event in full and reports the one pressed", async (page) => {
  const calendar = page.getByRole("region", { name: "Team calendar" });
  const standup = calendar.getByRole("button", { name: "Standup, 9 am to 9:15 am" });
  await expect(standup).toBeVisible();
  await standup.click();
  await expect(page.getByTestId("opened")).toHaveText("Opened: Standup");
  // An all-day event over two days says so on each, and that it continues on the second.
  await expect(
    calendar.getByRole("button", {
      name: "Team offsite, Thursday 3 December to Friday 4 December, All day, Continued",
      exact: true,
    }),
  ).toHaveCount(1);
});

storyTest(
  `${ID}--month`,
  "opens a busy day's more in the day view, with focus on its heading",
  async (page) => {
    const calendar = page.getByRole("region", { name: "Team calendar" });
    const more = calendar.getByRole("button", { name: /^2 more\s*, Wednesday 2 December$/ });
    await more.focus();
    await page.keyboard.press("Enter");
    const range = calendar.locator(".block-event-calendar__range");
    await expect(range).toHaveText("Wednesday 2 December 2026");
    await expect(range).toBeFocused();
    await expect(calendar).toHaveClass(/block-event-calendar--day/);
    await expect(calendar.getByRole("radio", { name: "Day" })).toBeChecked();
    await expect(calendar.getByRole("group", { name: "Wednesday 2 December" })).toBeVisible();
  },
);

storyTest(
  `${ID}--month`,
  "switches the view from a named radio group, by pointer and by keys",
  async (page) => {
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    const calendar = page.getByRole("region", { name: "Team calendar" });
    const group = calendar.getByRole("radiogroup", { name: "View" });
    await expect(group.getByRole("radio")).toHaveCount(4);
    await group.getByText("Week").click();
    await expect(calendar).toHaveClass(/block-event-calendar--week/);
    await expect(calendar.locator(".block-event-calendar__range")).toHaveText(
      "30 November to 6 December 2026",
    );
    await expect(group.getByRole("radio", { name: "Week" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(group.getByRole("radio", { name: "Day" })).toBeChecked();
    await expect(calendar).toHaveClass(/block-event-calendar--day/);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    `${ID}--week`,
    `places overlapping events in lanes, the later one offset towards the end (${dir})`,
    async (page) => {
      const calendar = page.getByRole("region", { name: "Team calendar" });
      const wed = calendar.getByRole("group", { name: "Wednesday 2 December" });
      await expect(wed.getByRole("listitem")).toHaveCount(5);
      const boxes = await wed.evaluate((column) => {
        const box = (title: string) => {
          const item = [...column.querySelectorAll(".block-event-calendar__timed-item")].find(
            (li) => li.querySelector(".block-event-calendar__event-title")?.textContent === title,
          )!;
          return item.getBoundingClientRect();
        };
        const col = column.getBoundingClientRect();
        const hour = Number.parseFloat(getComputedStyle(column).backgroundSize) || 0;
        return {
          col,
          review: box("Design review"),
          pairing: box("Pairing"),
          standup: box("Standup"),
          hour,
        };
      });
      // Pairing starts while the review runs: the same column, half an hour lower, in the next lane.
      expect(Math.round(boxes.pairing.top - boxes.review.top)).toBe(24);
      if (dir === "ltr") {
        expect(boxes.pairing.left).toBeGreaterThan(boxes.review.left + 10);
        expect(Math.round(boxes.pairing.right)).toBe(Math.round(boxes.review.right));
      } else {
        expect(boxes.pairing.right).toBeLessThan(boxes.review.right - 10);
        expect(Math.round(boxes.pairing.left)).toBe(Math.round(boxes.review.left));
      }
      // A quarter-hour standup is drawn half an hour tall, so it can be pressed.
      expect(Math.round(boxes.standup.height)).toBe(22);
    },
    { dir },
  );
}

storyTest(
  `${ID}--week`,
  "draws the now line on today, and clips an early event to the top",
  async (page) => {
    const calendar = page.getByRole("region", { name: "Team calendar" });
    const wed = calendar.getByRole("group", { name: "Wednesday 2 December" });
    await expect(wed).toHaveAttribute("aria-current", "date");
    const now = await wed.evaluate((column) => {
      const line = column.querySelector(".block-event-calendar__now")!.getBoundingClientRect();
      return Math.round(line.top - column.getBoundingClientRect().top);
    });
    // 10:30 is three and a half hours of 48px under 07:00.
    expect(now).toBe(168);
    await expect(calendar.locator(".block-event-calendar__now")).toHaveCount(1);

    const thu = calendar.getByRole("group", { name: "Thursday 3 December" });
    const clipped = await thu.evaluate((column) => {
      const item = column.querySelector(".block-event-calendar__timed-item")!;
      return {
        top: Math.round(item.getBoundingClientRect().top - column.getBoundingClientRect().top),
        clipped: item.hasAttribute("data-clipped-start"),
      };
    });
    expect(clipped).toEqual({ top: 1, clipped: true });
    await expect(thu.getByRole("listitem")).toContainText("Call with Lisbon, 6:30 am to 7:30 am");
    // The offsite sits in the all-day row above, not in the hours.
    await expect(
      calendar.locator(".block-event-calendar__all-day").getByText("Team offsite").first(),
    ).toBeVisible();
  },
);

storyTest(
  `${ID}--day`,
  "reports the hour pressed, and an event over it still opens",
  async (page) => {
    const calendar = page.getByRole("region", { name: "Team calendar" });
    const slot = calendar.getByRole("button", { name: "Wednesday 2 December, 8 am", exact: true });
    await slot.click();
    await expect(page.getByTestId("slot")).toHaveText("New event at 2026-12-02T08:00");
    await expect(calendar.getByRole("button", { name: /^Team lunch/ })).toBeVisible();
  },
);

storyTest(
  `${ID}--agenda`,
  "lists the month's days that have events, each under its date",
  async (page) => {
    const calendar = page.getByRole("region", { name: "Team calendar" });
    const headings = calendar.getByRole("heading", { level: 3 });
    // The agenda is the month: 30 November is in the month grid, not here.
    await expect(headings.first()).toHaveText("Tuesday 1 December");
    await expect(headings.nth(1)).toHaveText("Wednesday 2 December");
    await expect(calendar.locator("h3[aria-current='date']")).toHaveText("Wednesday 2 December");
    await calendar
      .getByRole("button", { name: /^Late deploy/ })
      .first()
      .click();
    await expect(page.getByTestId("opened")).toHaveText("Opened: Late deploy");
  },
);

storyTest(
  `${ID}--narrow`,
  "fits a narrow column without the page scrolling sideways",
  async (page) => {
    await resize(page, 390);
    const calendar = page.getByTestId("calendar-narrow");
    const month = await calendar.evaluate((root) => ({
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
      tableFits:
        root.querySelector("table")!.getBoundingClientRect().right <=
        root.getBoundingClientRect().right + 0.5,
      bar: (() => {
        const event = root.querySelector(
          ".block-event-calendar__cell .block-event-calendar__event",
        )!;
        return Math.round(event.getBoundingClientRect().height);
      })(),
      stacked:
        root.querySelector(".block-event-calendar__toolbar")!.getBoundingClientRect().top >=
        root.querySelector(".block-event-calendar__heading")!.getBoundingClientRect().bottom,
    }));
    expect(month).toEqual({ pageOverflow: false, tableFits: true, bar: 8, stacked: true });

    await calendar.getByRole("radiogroup", { name: "View" }).getByText("Week").click();
    const week = await calendar.evaluate((root) => {
      const scroller = root.querySelector(".block-event-calendar__scroller")!;
      return {
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        scrolls: scroller.scrollWidth > scroller.clientWidth,
      };
    });
    expect(week).toEqual({ pageOverflow: false, scrolls: true });
  },
);
