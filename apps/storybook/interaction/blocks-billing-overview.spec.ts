import { expect, test, type Page } from "@playwright/test";
import { WEBKIT_TAB_ORDER, storyTest } from "../shared/interaction";

/**
 * BillingOverview: what a static screenshot cannot show.
 *
 * - It is a section named by its title, each card under a heading one level
 *   down, each meter named by its label beside the same figure in words.
 * - It adds no vertical padding and no width limit of its own.
 * - The plan and usage sit beside the payment method and the next invoice
 *   from 45rem, on the start side in either direction, and over them narrower.
 * - A meter at or over its allowance is full and in the caution colour.
 * - With nothing for the second column there is one, whatever `columns` says.
 * - An inverse block takes the page's other mode.
 */

async function resize(page: Page, width: number) {
  await page.setViewportSize({ width, height: 900 });
  // A frame for the container queries to re-resolve.
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => r(null))));
}

const ID = "components-app-blocks-billingoverview";

storyTest(
  `${ID}--default`,
  "is a section named by its title, each card under a heading a level down",
  async (page) => {
    const section = page.getByRole("region", { name: "Billing" });
    await expect(section).toBeVisible();
    await expect(section.getByRole("heading", { level: 2, name: "Billing" })).toBeVisible();
    await expect(section.getByRole("heading", { level: 3 })).toHaveText([
      "Team",
      "Usage this month",
      "Payment method",
      "Next invoice",
      "Invoices",
    ]);
    // The check beside each feature is decoration.
    await expect(section.locator(".block-billing-overview__feature-icon svg")).toHaveCount(3);
    await expect(section.locator(".block-billing-overview__features li")).toHaveText([
      "10 seats",
      "50 GB of storage",
      "Priority support",
    ]);
  },
);

storyTest(
  `${ID}--default`,
  "names each meter by its label beside its figure in words, and draws none without an allowance",
  async (page) => {
    const meters = page.getByRole("meter");
    await expect(meters).toHaveCount(2);
    const seats = page.getByRole("meter", { name: "Seats" });
    await expect(seats).toHaveAttribute("aria-valuenow", "80");
    await expect(seats).toHaveAttribute("aria-valuemax", "100");
    await expect(page.getByRole("meter", { name: "Storage" })).toHaveAttribute(
      "aria-valuenow",
      "62",
    );
    await expect(page.locator(".block-billing-overview__meter-value")).toHaveText([
      "8 of 10 seats",
      "31 of 50 GB",
      "18,240 this month",
    ]);
    const fill = await seats.evaluate((meter) => {
      const track = meter.querySelector(".meter__track")!.getBoundingClientRect();
      const bar = meter.querySelector(".meter__indicator")!.getBoundingClientRect();
      return bar.width / track.width;
    });
    expect(fill).toBeCloseTo(0.8, 2);
  },
);

storyTest(
  `${ID}--default`,
  "adds no vertical padding and no width limit of its own",
  async (page) => {
    const box = await page.locator('[data-testid="billing-default"]').evaluate((root) => {
      const inner = root.querySelector(".block-section__inner")!;
      const style = getComputedStyle(inner);
      return {
        top: Number.parseFloat(style.paddingBlockStart),
        bottom: Number.parseFloat(style.paddingBlockEnd),
        gutter: Number.parseFloat(style.paddingInlineStart),
        width: inner.getBoundingClientRect().width,
        root: root.getBoundingClientRect().width,
      };
    });
    expect(box.top).toBe(0);
    expect(box.bottom).toBe(0);
    // Section's own gutter stays, as on every block.
    expect(box.gutter).toBe(32);
    expect(box.width).toBe(box.root);
  },
);

for (const dir of ["ltr", "rtl"] as const) {
  storyTest(
    `${ID}--default`,
    `sets the plan beside the payment method from 45rem, and over it narrower (${dir})`,
    async (page) => {
      const measure = () =>
        page.locator('[data-testid="billing-default"]').evaluate((root) => {
          const rect = (selector: string) => root.querySelector(selector)!.getBoundingClientRect();
          const plan = rect(".block-billing-overview__plan");
          const usage = rect(".block-billing-overview__usage");
          const payment = rect(".block-billing-overview__payment");
          const upcoming = rect(".block-billing-overview__upcoming");
          return {
            level: Math.abs(plan.top - payment.top) < 1,
            paymentAfter: payment.left >= plan.right,
            paymentBefore: payment.right <= plan.left,
            stacked: usage.top >= plan.bottom && upcoming.top >= payment.bottom,
            under: payment.top >= usage.bottom,
            sameWidth: Math.abs(plan.width - payment.width) < 1,
            wider: plan.width > payment.width,
          };
        });
      const wide = await measure();
      expect(wide.level).toBe(true);
      expect(wide.stacked).toBe(true);
      expect(wide.wider).toBe(true);
      expect(dir === "ltr" ? wide.paymentAfter : wide.paymentBefore).toBe(true);

      await resize(page, 700);
      const narrow = await measure();
      expect(narrow.under).toBe(true);
      expect(narrow.sameWidth).toBe(true);
    },
    { dir },
  );
}

storyTest(
  `${ID}--default`,
  "fits a narrow window without the page scrolling sideways",
  async (page) => {
    await resize(page, 360);
    const fits = await page.locator('[data-testid="billing-default"]').evaluate((root) => {
      const strip = root.getBoundingClientRect();
      return {
        pageOverflow: document.documentElement.scrollWidth > window.innerWidth,
        inside: [...root.querySelectorAll(".card, h2, h3, p, dl, [role='meter'], button")].every(
          (el) => {
            const r = el.getBoundingClientRect();
            return r.left >= strip.left - 0.5 && r.right <= strip.right + 0.5;
          },
        ),
      };
    });
    expect(fits).toEqual({ pageOverflow: false, inside: true });
  },
);

storyTest(
  `${ID}--default`,
  "reaches the page's buttons from the keyboard, in order",
  async (page) => {
    test.skip(page.context().browser()?.browserType().name() === "webkit", WEBKIT_TAB_ORDER);
    for (const name of ["Change plan", "Cancel plan", "Update card"]) {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("button", { name })).toBeFocused();
    }
  },
);

storyTest(
  `${ID}--needs-attention`,
  "puts the notice first, and draws a meter at or over its allowance full, in the caution colour",
  async (page) => {
    const section = page.locator('[data-testid="billing-attention"]');
    const order = await section.evaluate((root) => {
      const notice = root.querySelector(".block-billing-overview__notice")!.getBoundingClientRect();
      const grid = root.querySelector(".block-billing-overview__grid")!.getBoundingClientRect();
      const title = root.querySelector(".section-header")!.getBoundingClientRect();
      return title.bottom <= notice.top && notice.bottom <= grid.top;
    });
    expect(order).toBe(true);
    await expect(section.getByRole("alert")).toContainText("Your last payment failed");

    for (const name of ["Seats", "Storage"]) {
      const meter = section.getByRole("meter", { name });
      await expect(meter).toHaveAttribute("aria-valuenow", "100");
      await expect(meter).toHaveClass(/meter--warning/);
      const fill = await meter.evaluate((el) => {
        const track = el.querySelector(".meter__track")!.getBoundingClientRect();
        const bar = el.querySelector(".meter__indicator")!.getBoundingClientRect();
        return bar.width / track.width;
      });
      expect(fill).toBe(1);
    }
    // The words still say by how much.
    await expect(section.locator(".block-billing-overview__meter-value").first()).toHaveText(
      "12 of 10 seats",
    );
  },
);

storyTest(
  `${ID}--needs-attention`,
  "colours a full meter apart from one with room left",
  async (page) => {
    const colours = await page
      .locator(".meter__indicator")
      .first()
      .evaluate((bar) => {
        // A Meter in its default colour, drawn beside the story's to compare with.
        const probe = document.createElement("div");
        probe.className = "meter";
        probe.innerHTML = '<div class="meter__track"><div class="meter__indicator"></div></div>';
        bar.closest(".block-billing-overview__meter")!.appendChild(probe);
        const plain = getComputedStyle(probe.querySelector(".meter__indicator")!).backgroundColor;
        probe.remove();
        return { full: getComputedStyle(bar).backgroundColor, plain };
      });
    expect(colours.full).not.toBe(colours.plain);
    expect(colours.full).not.toBe("rgba(0, 0, 0, 0)");
  },
);

storyTest(
  `${ID}--one-column`,
  "keeps one column when told to, the payment method under the plan",
  async (page) => {
    const section = page.getByRole("region", { name: "Billing" });
    await expect(section).toHaveClass(/block-billing-overview--cols-1/);
    // Named by aria-label, with no title: the plan's name takes the block's level.
    await expect(section.getByRole("heading", { level: 2 })).toHaveText(["Team", "Payment method"]);
    const under = await section.evaluate((root) => {
      const plan = root.querySelector(".block-billing-overview__plan")!.getBoundingClientRect();
      const pay = root.querySelector(".block-billing-overview__payment")!.getBoundingClientRect();
      return pay.top >= plan.bottom && Math.abs(pay.width - plan.width) < 1;
    });
    expect(under).toBe(true);
  },
);

storyTest(
  `${ID}--plan-only`,
  "is one full-width column with nothing for the second",
  async (page) => {
    const section = page.locator('[data-testid="billing-plan"]');
    await expect(section).toHaveClass(/block-billing-overview--cols-1/);
    await expect(section.locator(".block-billing-overview__column")).toHaveCount(1);
    const widths = await section.evaluate((root) => {
      const grid = root.querySelector(".block-billing-overview__grid")!.getBoundingClientRect();
      const plan = root.querySelector(".block-billing-overview__plan")!.getBoundingClientRect();
      return Math.abs(grid.width - plan.width);
    });
    expect(widths).toBeLessThan(1);
    await expect(section.locator(".block-billing-overview__price")).toHaveCount(0);
    await expect(section.getByRole("button", { name: "Upgrade" })).toBeVisible();
  },
);

storyTest(
  `${ID}--inverse`,
  "takes the page's other mode, with a Section's padding and width when asked",
  async (page) => {
    const section = page.locator('[data-testid="billing-inverse"]');
    const tone = await section.evaluate((el) => {
      const luminance = (colour: string) => {
        const [r, g, b] = colour.match(/[\d.]+/g)!.map(Number);
        return (0.2126 * r! + 0.7152 * g! + 0.0722 * b!) / 255;
      };
      const inner = el.querySelector(".block-section__inner")!;
      return {
        tone: el.getAttribute("data-tone"),
        scheme: getComputedStyle(el).colorScheme,
        surface: luminance(getComputedStyle(el).backgroundColor),
        title: luminance(getComputedStyle(el.querySelector(".section-header__title")!).color),
        name: luminance(
          getComputedStyle(el.querySelector(".block-billing-overview__plan-name")!).color,
        ),
        padding: Number.parseFloat(getComputedStyle(inner).paddingBlockStart),
        // The column's content box: its width less the gutter on each side.
        width:
          inner.getBoundingClientRect().width -
          Number.parseFloat(getComputedStyle(inner).paddingInlineStart) * 2,
      };
    });
    expect(tone.tone).toBe("inverse");
    expect(tone.scheme).toBe("dark");
    expect(tone.surface).toBeLessThan(0.3);
    expect(tone.title).toBeGreaterThan(0.7);
    expect(tone.name).toBeGreaterThan(0.7);
    expect(tone.padding).toBe(64);
    expect(tone.width).toBe(1160);
  },
);
