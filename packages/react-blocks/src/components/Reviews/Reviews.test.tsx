// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { Reviews, type Review, type ReviewSummary } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The stars are a zag rating group, which finds its parts by escaped id;
// jsdom has no CSS.
(globalThis as { CSS?: { escape(value: string): string } }).CSS ??= {
  escape: (value) => value.replace(/[^\w-]/g, (c) => `\\${c}`),
};
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
} as unknown as typeof ResizeObserver;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
});

async function render(ui: React.ReactElement): Promise<HTMLElement> {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return host;
}

const summary: ReviewSummary = { average: 4.6, count: 128, distribution: [86, 28, 9, 3, 2] };

const reviews: Review[] = [
  {
    id: "r1",
    author: { name: "Rowan Hale", description: "Design lead" },
    rating: 5,
    title: "Fits our theme without a fight",
    body: "We swapped the tokens and every block followed.",
    date: "3 March 2026",
    dateTime: "2026-03-03",
    badge: "Verified",
  },
  {
    author: { name: "Iris Okafor" },
    rating: 3.5,
    body: (
      <>
        <p>Good, with gaps.</p>
        <p>The table needs work.</p>
      </>
    ),
    date: "Last week",
  },
  { author: { name: "Sam Whitby" }, rating: 4, body: "Does what it says." },
];

const items = (el: Element) => [...el.querySelectorAll(".block-reviews__list > li")];
/** A rating's stars as zag draws them: how many are lit, and whether the last is a half. */
const stars = (rating: Element) => {
  const all = [...rating.querySelectorAll(".rating-group__item")];
  return {
    count: all.length,
    lit: all.filter((s) => s.hasAttribute("data-highlighted")).length,
    half: all.some((s) => s.hasAttribute("data-half")),
  };
};

describe("Reviews", () => {
  it("centres a title over a summary: the average, its stars, and the count line", async () => {
    const el = await render(
      <Reviews
        eyebrow="Reviews"
        title="What customers say"
        summary={summary}
        summaryLabel="Based on 128 reviews"
        reviews={reviews}
      />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-reviews block-reviews--stacked block-reviews--align-center",
    );
    const header = section.querySelector(".block-reviews__layout > .section-header")!;
    expect(header.className).toContain("section-header--center");
    expect(section.getAttribute("aria-labelledby")).toBe(header.querySelector("h2 span")!.id);

    const body = section.querySelector(".block-reviews__body")!;
    expect([...body.children].map((c) => c.className)).toEqual([
      "block-reviews__summary",
      "block-reviews__main",
    ]);
    const score = body.querySelector(".block-reviews__summary > .block-reviews__score")!;
    expect([...score.children].map((c) => c.className.split(" ")[0])).toEqual([
      "block-reviews__average",
      "block-reviews__rating",
      "block-reviews__count",
    ]);

    // The figure is for the eye; the words under the stars say it once.
    const average = score.querySelector(".block-reviews__average")!;
    expect(average.textContent).toBe("4.6");
    expect(average.getAttribute("aria-hidden")).toBe("true");
    const rating = score.querySelector(".block-reviews__rating")!;
    expect(rating.querySelector(".block-reviews__sr")!.textContent).toBe("4.6 out of 5 stars");
    expect(score.querySelector(".block-reviews__count")!.textContent).toBe("Based on 128 reviews");

    // 4.6 fills four and a half, in a large read-only RatingGroup that is
    // hidden and can't be reached.
    const shown = rating.querySelector(".block-reviews__stars")!;
    expect(shown.getAttribute("aria-hidden")).toBe("true");
    expect(shown.hasAttribute("inert")).toBe(true);
    const group = shown.querySelector(".rating-group")!;
    expect(group.className).toContain("rating-group--lg");
    expect(group.querySelector('[data-part="control"]')!.hasAttribute("data-readonly")).toBe(true);
    expect(stars(rating)).toEqual({ count: 5, lit: 5, half: true });
    expect(group.querySelector("input")!.value).toBe("4.5");
  });

  it("spreads the scores over a row each: a label, a meter named by it, and the count", async () => {
    const el = await render(<Reviews aria-label="Reviews" summary={summary} reviews={reviews} />);
    const rows = [...el.querySelectorAll(".block-reviews__distribution > li.block-reviews__row")];
    expect(rows).toHaveLength(5);
    expect(rows.map((row) => [...row.children].map((c) => c.className.split(" ")[0]))).toEqual(
      Array.from({ length: 5 }, () => [
        "block-reviews__row-label",
        "meter",
        "block-reviews__row-count",
      ]),
    );
    const labels = rows.map((row) => row.querySelector(".block-reviews__row-label")!);
    expect(labels.map((l) => l.textContent)).toEqual([
      "5 stars",
      "4 stars",
      "3 stars",
      "2 stars",
      "1 stars",
    ]);
    // The meter says the label, so the visible one is hidden from a screen reader.
    expect(labels.every((l) => l.getAttribute("aria-hidden") === "true")).toBe(true);
    const meters = rows.map((row) => row.querySelector('[role="meter"]')!);
    expect(meters.map((m) => m.getAttribute("aria-label"))).toEqual(
      labels.map((l) => l.textContent),
    );
    expect(meters.every((m) => m.classList.contains("block-reviews__bar"))).toBe(true);
    expect(meters[0]!.className).toContain("meter--sm");
    // Each bar is its score's share of the 128, as a whole percentage.
    expect(meters.map((m) => m.getAttribute("aria-valuenow"))).toEqual(["67", "22", "7", "2", "2"]);
    expect(meters.every((m) => m.getAttribute("aria-valuemax") === "100")).toBe(true);
    expect(rows.map((row) => row.querySelector(".block-reviews__row-count")!.textContent)).toEqual([
      "86",
      "28",
      "9",
      "3",
      "2",
    ]);
  });

  it("shows no distribution without one, no count line without a label, no summary without one", async () => {
    const bare = await render(
      <Reviews aria-label="Reviews" summary={{ average: 4, count: 2 }} reviews={reviews} />,
    );
    expect(bare.querySelector(".block-reviews__average")!.textContent).toBe("4.0");
    expect(bare.querySelector(".block-reviews__sr")!.textContent).toBe("4.0 out of 5 stars");
    expect(
      bare.querySelector(
        ".block-reviews__distribution, .block-reviews__count, .block-reviews__action",
      ),
    ).toBeNull();

    const none = await render(<Reviews aria-label="Reviews" reviews={reviews} />);
    expect(none.querySelector(".block-reviews__summary")).toBeNull();
    expect(items(none)).toHaveLength(3);
  });

  it("lists each review as an article: who, the badge, the rating, when, a heading and the body", async () => {
    const el = await render(<Reviews title="Reviews" reviews={reviews} />);
    const list = el.querySelector(".block-reviews__main > ul.block-reviews__list")!;
    const [rowan, iris, sam] = items(el);
    expect(list.children).toHaveLength(3);
    expect(rowan!.className).toBe("block-review");

    const article = rowan!.querySelector(":scope > article.block-review__article")!;
    expect([...article.children].map((c) => c.className.split(" ")[0])).toEqual([
      "block-review__header",
      "block-review__meta",
      "block-review__title",
      "block-review__body",
    ]);
    const author = article.querySelector(".block-review__header > .avatar-label")!;
    expect(author.classList.contains("block-review__author")).toBe(true);
    expect(author.className).toContain("avatar-label--md");
    expect(author.querySelector(".avatar-label__name")!.textContent).toBe("Rowan Hale");
    expect(author.querySelector(".avatar-label__description")!.textContent).toBe("Design lead");
    const badge = article.querySelector(".block-review__header > .tag")!;
    expect(badge.className).toContain("tag--neutral");
    expect(badge.className).toContain("tag--sm");
    expect(badge.classList.contains("block-review__badge")).toBe(true);
    expect(badge.textContent).toBe("Verified");

    const meta = article.querySelector(".block-review__meta")!;
    expect(meta.querySelector(".block-reviews__sr")!.textContent).toBe("5 out of 5 stars");
    expect(meta.querySelector(".rating-group")!.className).toContain("rating-group--sm");
    expect(stars(meta)).toEqual({ count: 5, lit: 5, half: false });
    const time = meta.querySelector("time")!;
    expect(time.getAttribute("datetime")).toBe("2026-03-03");
    expect(time.textContent).toBe("3 March 2026");

    // The title is a heading one level below the section's.
    const title = article.querySelector(".block-review__title")!;
    expect(title.tagName).toBe("H3");
    expect(title.textContent).toBe("Fits our theme without a fight");
    // A string body is one paragraph.
    const body = article.querySelector(".block-review__body")!;
    expect(body.innerHTML).toBe("<p>We swapped the tokens and every block followed.</p>");

    // A body given as elements keeps them; a half rating says so and shows it.
    expect(iris!.querySelectorAll(".block-review__body > p")).toHaveLength(2);
    expect(iris!.querySelector(".block-reviews__sr")!.textContent).toBe("3.5 out of 5 stars");
    expect(stars(iris!)).toEqual({ count: 5, lit: 4, half: true });
    // No badge, no title, no machine date: none is drawn, and the time has no attribute.
    expect(iris!.querySelector(".tag, .block-review__title")).toBeNull();
    expect(iris!.querySelector("time")!.hasAttribute("datetime")).toBe(false);
    // No date at all: no time.
    expect(sam!.querySelector("time")).toBeNull();
    expect(stars(sam!)).toEqual({ count: 5, lit: 4, half: false });
  });

  it("takes another scale and other words for its labels", async () => {
    const el = await render(
      <Reviews
        aria-label="Reviews"
        max={10}
        ratingLabel="Rated {rating} of {max}"
        distributionLabel="{stars} points"
        summary={{ average: 8.26, count: 3, distribution: [1, 0, 2] }}
        reviews={[{ author: { name: "Noor Haddad" }, rating: 12, body: "Top marks." }]}
      />,
    );
    const [average, review] = [...el.querySelectorAll(".block-reviews__rating")];
    expect(average!.querySelector(".block-reviews__sr")!.textContent).toBe("Rated 8.3 of 10");
    expect(stars(average!)).toEqual({ count: 10, lit: 9, half: true });
    // A rating past the scale is held to it, in the stars and in the words.
    expect(review!.querySelector(".block-reviews__sr")!.textContent).toBe("Rated 10 of 10");
    expect(stars(review!)).toEqual({ count: 10, lit: 10, half: false });

    // Ten rows, from 10 down; a short distribution counts none for the rest.
    const rows = [...el.querySelectorAll(".block-reviews__row")];
    expect(rows).toHaveLength(10);
    expect(rows[0]!.querySelector(".block-reviews__row-label")!.textContent).toBe("10 points");
    expect(rows[9]!.querySelector('[role="meter"]')!.getAttribute("aria-label")).toBe("1 points");
    expect(
      rows.map((row) => row.querySelector('[role="meter"]')!.getAttribute("aria-valuenow")),
    ).toEqual(["33", "0", "67", "0", "0", "0", "0", "0", "0", "0"]);
  });

  it("places an action in the summary and a footer under the list", async () => {
    const el = await render(
      <Reviews
        aria-label="Reviews"
        summary={summary}
        reviews={reviews}
        action={<button type="button">Write a review</button>}
        footer={<button type="button">Show more</button>}
      />,
    );
    const summaryEl = el.querySelector(".block-reviews__summary")!;
    expect([...summaryEl.children].map((c) => c.className)).toEqual([
      "block-reviews__score",
      "block-reviews__distribution",
      "block-reviews__action",
    ]);
    expect(summaryEl.querySelector(".block-reviews__action")!.textContent).toBe("Write a review");
    const main = el.querySelector(".block-reviews__main")!;
    expect([...main.children].map((c) => c.className)).toEqual([
      "block-reviews__list",
      "block-reviews__footer",
    ]);
    expect(main.querySelector(".block-reviews__footer")!.textContent).toBe("Show more");
  });

  it("shows noReviews in place of an empty list", async () => {
    const el = await render(
      <Reviews aria-label="Reviews" reviews={[]} noReviews={<p>No reviews yet.</p>} />,
    );
    expect(el.querySelector("ul")).toBeNull();
    expect(el.querySelector(".block-reviews__main > .block-reviews__empty")!.textContent).toBe(
      "No reviews yet.",
    );
    const bare = await render(<Reviews aria-label="Reviews" reviews={[]} />);
    // Nothing to put in the list's column: it isn't drawn.
    expect(bare.querySelector(".block-reviews__main")).toBeNull();
    expect(bare.querySelector(".block-reviews__body")!.children).toHaveLength(0);
    // A footer alone still gets it.
    const footed = await render(
      <Reviews aria-label="Reviews" reviews={[]} footer={<a href="/reviews">All reviews</a>} />,
    );
    expect(
      [...footed.querySelector(".block-reviews__main")!.children].map((c) => c.className),
    ).toEqual(["block-reviews__footer"]);
    // With reviews, it isn't shown.
    const full = await render(
      <Reviews aria-label="Reviews" reviews={reviews} noReviews={<p>No reviews yet.</p>} />,
    );
    expect(full.querySelector(".block-reviews__empty")).toBeNull();
  });

  it("can't be tabbed into: the stars are inert, so nothing in it takes focus", async () => {
    const el = await render(<Reviews aria-label="Reviews" summary={summary} reviews={reviews} />);
    const focusable = [...el.querySelectorAll<HTMLElement>("[tabindex], button, a, input")];
    expect(focusable.length).toBeGreaterThan(0);
    expect(focusable.every((node) => node.closest("[inert]") != null)).toBe(true);
  });

  it("takes its layout, alignment, a name with no title, its ref, its tone and another host", async () => {
    const ref = createRef<HTMLElement>();
    const el = await render(
      <Reviews
        ref={ref}
        tone="inverse"
        layout="split"
        align="start"
        aria-label="Reviews"
        reviews={reviews}
        render={<div />}
      />,
    );
    const root = el.firstElementChild as HTMLElement;
    expect(ref.current).toBe(root);
    expect(root.tagName).toBe("DIV");
    expect(root.getAttribute("data-tone")).toBe("inverse");
    expect(root.classList.contains("block-reviews--split")).toBe(true);
    expect(root.classList.contains("block-reviews--align-start")).toBe(true);
    expect(root.getAttribute("aria-label")).toBe("Reviews");
    expect(root.hasAttribute("aria-labelledby")).toBe(false);
    expect(root.querySelector(".section-header")).toBeNull();
    // With no title, a review's title takes the section's own level.
    expect(root.querySelector(".block-review__title")!.tagName).toBe("H2");
  });

  it("sets its title at headingLevel, and each review's one below", async () => {
    const el = await render(<Reviews title="Reviews" headingLevel={3} reviews={reviews} />);
    expect(el.querySelector("h3")!.textContent).toBe("Reviews");
    expect(el.querySelector(".block-review__title")!.tagName).toBe("H4");
  });

  it("stamps the page's direction on its stars and avatars, and nothing else changes", () => {
    const ui = <Reviews title="Reviews" layout="split" summary={summary} reviews={reviews} />;
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(ltr).toContain('dir="ltr"');
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    const doc = new DOMParser().parseFromString(rtl, "text/html");
    expect(doc.querySelector(".rating-group")!.getAttribute("dir")).toBe("rtl");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const layout of ["stacked", "split"] as const) {
      const ui = (
        <Reviews
          layout={layout}
          title="Reviews"
          summary={summary}
          summaryLabel="Based on 128 reviews"
          reviews={reviews}
          action={<button type="button">Write a review</button>}
        />
      );
      host = document.createElement("div");
      host.innerHTML = renderToString(ui);
      document.body.appendChild(host);
      const errors = vi.spyOn(console, "error").mockImplementation(() => {});
      let root: ReturnType<typeof hydrateRoot> | undefined;
      await act(async () => {
        root = hydrateRoot(host, ui);
      });
      expect(errors, layout).not.toHaveBeenCalled();
      errors.mockRestore();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
