// @vitest-environment jsdom
import * as React from "react";
import { act, createRef } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import { BillingOverview, type BillingOverviewProps, type BillingUsageMeter } from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLElement;
let unmount: (() => void) | undefined;
afterEach(async () => {
  if (unmount) await act(async () => unmount!());
  unmount = undefined;
  host?.remove();
  vi.restoreAllMocks();
});

async function render(ui: React.ReactElement) {
  host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  unmount = () => root.unmount();
  await act(async () => root.render(ui));
  return {
    el: host,
    rerender: (next: React.ReactElement) => act(async () => root.render(next)),
  };
}

/** Hydrate the server markup of `ui`, and fail on any console error. */
async function hydrates(ui: React.ReactElement, note: string): Promise<HTMLElement> {
  const el = document.createElement("div");
  el.innerHTML = renderToString(ui);
  document.body.appendChild(el);
  const errors = vi.spyOn(console, "error").mockImplementation(() => {});
  let root: ReturnType<typeof hydrateRoot> | undefined;
  await act(async () => {
    root = hydrateRoot(el, ui);
  });
  expect(errors, note).not.toHaveBeenCalled();
  errors.mockRestore();
  host = el;
  unmount = () => root!.unmount();
  return el;
}

const classes = (el: Element) => [...el.children].map((c) => c.className.split(" ").pop());

const plan: BillingOverviewProps["plan"] = {
  name: "Team",
  price: "$48",
  period: "per month",
  description: "Renews on May 1, 2026.",
  badge: "Current plan",
  badgeTone: "info",
  features: ["10 seats", "50 GB of storage"],
};

const usage: BillingUsageMeter[] = [
  { label: "Seats", value: 8, max: 10, valueLabel: "8 of 10 seats" },
  {
    id: "disk",
    label: "Storage",
    value: 60,
    max: 50,
    valueLabel: "60 of 50 GB",
    description: "Over.",
  },
  { label: "API requests", value: 18240, valueLabel: "18,240 this month" },
];

const paymentMethod: BillingOverviewProps["paymentMethod"] = {
  label: "Visa ending 4242",
  detail: "Expires 08/27",
  badge: "Expiring soon",
  badgeTone: "caution",
};

const upcoming: BillingOverviewProps["upcoming"] = {
  title: "Next invoice",
  rows: [
    { label: "Team plan", value: "$48.00", detail: "10 seats" },
    { label: "Tax", value: "$4.32" },
  ],
  total: { label: "Due May 1", value: "$52.32" },
  note: "Charged to the card on file.",
};

const everything = (
  <BillingOverview
    title="Billing"
    description="Your plan and what is due."
    plan={plan}
    planActions={<button type="button">Change plan</button>}
    usage={usage}
    usageTitle="Usage this month"
    paymentMethod={paymentMethod}
    paymentTitle="Payment method"
    paymentActions={<button type="button">Update card</button>}
    upcoming={upcoming}
    invoices={<table data-testid="invoices" />}
    invoicesTitle="Invoices"
    notice={<p role="alert">Your last payment failed</p>}
  />
);

describe("BillingOverview", () => {
  it("is a section with no padding and no width of its own, named by its title", async () => {
    const { el } = await render(everything);
    const section = el.querySelector("section")!;
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-none block-billing-overview block-billing-overview--cols-2",
    );
    const inner = section.querySelector(":scope > .block-section__inner")!;
    expect(inner.className).toBe("block-container block-container--full block-section__inner");

    const layout = inner.querySelector(":scope > .block-billing-overview__layout")!;
    expect([...layout.children].map((c) => c.className.split(" ")[0])).toEqual([
      "section-header",
      "block-billing-overview__notice",
      "block-billing-overview__grid",
      "block-billing-overview__invoices",
    ]);
    const title = layout.querySelector(".section-header__title")!;
    expect(title.tagName).toBe("H2");
    expect(layout.querySelector(".section-header")!.className).toContain("section-header--lg");
    expect(section.getAttribute("aria-labelledby")).toBe(title.querySelector("span")!.id);
    expect(layout.querySelector(".block-billing-overview__notice [role='alert']")).not.toBeNull();
  });

  it("takes a Section's padding, width and tone when the page asks", async () => {
    const { el } = await render(
      <BillingOverview plan={plan} padding="md" width="lg" tone="inverse" aria-label="Billing" />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toContain("block-section--inverse block-section--padding-md");
    expect(section.getAttribute("data-tone")).toBe("inverse");
    expect(section.getAttribute("aria-label")).toBe("Billing");
    expect(section.hasAttribute("aria-labelledby")).toBe(false);
    expect(section.querySelector(".block-container--lg")).not.toBeNull();
    expect(section.querySelector(".section-header")).toBeNull();
  });

  it("sets the plan and usage in one column and the payment method and invoice in the next", async () => {
    const { el } = await render(everything);
    const columns = [...el.querySelectorAll(".block-billing-overview__grid > *")];
    expect(columns.map((c) => c.className)).toEqual([
      "block-billing-overview__column",
      "block-billing-overview__column",
    ]);
    expect(classes(columns[0]!)).toEqual([
      "block-billing-overview__plan",
      "block-billing-overview__usage",
    ]);
    expect(classes(columns[1]!)).toEqual([
      "block-billing-overview__payment",
      "block-billing-overview__upcoming",
    ]);
    for (const card of el.querySelectorAll(".block-billing-overview__card")) {
      expect(card.className).toContain("card card--default card--padding-none");
    }
  });

  it("draws the plan: its name a heading under the title, a badge, a price and what it includes", async () => {
    const { el } = await render(everything);
    const card = el.querySelector(".block-billing-overview__plan")!;
    expect(classes(card)).toEqual([
      "block-billing-overview__plan-head",
      "text-default-body-medium",
      "block-billing-overview__actions",
    ]);
    const name = card.querySelector(".block-billing-overview__plan-name")!;
    expect(name.tagName).toBe("H3");
    expect(name.textContent).toBe("Team");
    const tag = card.querySelector(".block-billing-overview__plan-title > .tag")!;
    expect(tag.className).toContain("tag--info");
    expect(tag.className).toContain("tag--subdued");
    expect(tag.className).toContain("tag--sm");
    expect(tag.textContent).toBe("Current plan");
    expect(card.querySelector(".block-billing-overview__plan-description")!.textContent).toBe(
      "Renews on May 1, 2026.",
    );
    const price = card.querySelector("p.block-billing-overview__price")!;
    expect([...price.children].map((c) => c.textContent)).toEqual(["$48", "per month"]);
    const features = [...card.querySelectorAll("ul.block-billing-overview__features > li")];
    expect(features.map((li) => li.textContent)).toEqual(["10 seats", "50 GB of storage"]);
    // The check has a holder of its own beside the words, which say it all.
    expect(features[0]!.firstElementChild!.className).toBe("block-billing-overview__feature-icon");
    expect(features[0]!.lastElementChild!.tagName).toBe("SPAN");
    expect(card.querySelector(".block-billing-overview__actions button")!.textContent).toBe(
      "Change plan",
    );
  });

  it("draws a plan of a name alone, with a neutral badge when it has no tone", async () => {
    const { el } = await render(
      <BillingOverview aria-label="Billing" plan={{ name: "Free", badge: "Trial" }} />,
    );
    const card = el.querySelector(".block-billing-overview__plan")!;
    expect(classes(card)).toEqual(["block-billing-overview__plan-head"]);
    expect(card.querySelector(".block-billing-overview__price")).toBeNull();
    expect(card.querySelector(".block-billing-overview__plan-description")).toBeNull();
    expect(card.querySelector(".tag")!.className).toContain("tag--neutral");
    // No title over it, so the plan's name takes the block's own level.
    expect(card.querySelector(".block-billing-overview__plan-name")!.tagName).toBe("H2");
  });

  it("names each meter by its label, beside its figure in words", async () => {
    const { el } = await render(everything);
    const card = el.querySelector(".block-billing-overview__usage")!;
    const heading = card.querySelector(".block-billing-overview__card-title")!;
    expect(heading.tagName).toBe("H3");
    expect(heading.textContent).toBe("Usage this month");

    const items = [...card.querySelectorAll("ul.block-billing-overview__meters > li")];
    expect(items).toHaveLength(3);
    const [seats, storage, requests] = items as [Element, Element, Element];
    expect(seats.querySelector(".block-billing-overview__meter-label")!.textContent).toBe("Seats");
    expect(seats.querySelector(".block-billing-overview__meter-value")!.textContent).toBe(
      "8 of 10 seats",
    );
    const meter = seats.querySelector("[role='meter']")!;
    expect(meter.getAttribute("aria-label")).toBe("Seats");
    expect(meter.getAttribute("aria-valuenow")).toBe("80");
    expect(meter.getAttribute("aria-valuemin")).toBe("0");
    expect(meter.getAttribute("aria-valuemax")).toBe("100");
    expect(meter.className).toContain("meter--sm");
    expect(meter.className).not.toContain("meter--warning");
    expect((meter.querySelector(".meter__indicator") as HTMLElement).style.width).toBe("80%");
    expect(seats.querySelector(".block-billing-overview__meter-description")).toBeNull();

    // Over its allowance: full, and in the caution colour.
    const over = storage.querySelector("[role='meter']")!;
    expect(over.getAttribute("aria-valuenow")).toBe("100");
    expect(over.className).toContain("meter--warning");
    expect((over.querySelector(".meter__indicator") as HTMLElement).style.width).toBe("100%");
    expect(storage.querySelector(".block-billing-overview__meter-description")!.textContent).toBe(
      "Over.",
    );

    // No allowance: the text alone.
    expect(requests.querySelector("[role='meter']")).toBeNull();
    expect(requests.querySelector(".block-billing-overview__meter-value")!.textContent).toBe(
      "18,240 this month",
    );
  });

  it("draws no usage card for an empty list", async () => {
    const { el } = await render(<BillingOverview aria-label="Billing" plan={plan} usage={[]} />);
    expect(el.querySelector(".block-billing-overview__usage")).toBeNull();
  });

  it("shows the payment method as text, never a field", async () => {
    const { el } = await render(everything);
    const card = el.querySelector(".block-billing-overview__payment")!;
    expect(card.querySelector(".block-billing-overview__card-title")!.textContent).toBe(
      "Payment method",
    );
    const label = card.querySelector("p.block-billing-overview__method-label")!;
    expect(label.querySelector(":scope > span:first-child")!.textContent).toBe("Visa ending 4242");
    expect(label.querySelector(".tag")!.className).toContain("tag--caution");
    expect(card.querySelector(".block-billing-overview__method-detail")!.textContent).toBe(
      "Expires 08/27",
    );
    expect(card.querySelector(".block-billing-overview__method-icon")).toBeNull();
    expect(card.querySelector(".block-billing-overview__actions button")!.textContent).toBe(
      "Update card",
    );
    expect(el.querySelector("input, select, textarea")).toBeNull();
  });

  it("draws the payment method's icon as decoration", async () => {
    const Mark = () => <svg data-testid="mark" />;
    const { el } = await render(
      <BillingOverview
        aria-label="Billing"
        plan={plan}
        paymentMethod={{ label: "Visa ending 4242", icon: Mark }}
      />,
    );
    const icon = el.querySelector(".block-billing-overview__method-icon")!;
    expect(icon.querySelector("[data-testid='mark']")).not.toBeNull();
    expect(
      el.querySelector(".block-billing-overview__payment .block-billing-overview__card-title"),
    ).toBeNull();
  });

  it("draws the payment card for its actions alone, with no method yet", async () => {
    const { el } = await render(
      <BillingOverview
        title="Billing"
        plan={plan}
        paymentTitle="Payment method"
        paymentActions={<button type="button">Add a card</button>}
      />,
    );
    expect(el.firstElementChild!.className).toContain("block-billing-overview--cols-2");
    const card = el.querySelector(".block-billing-overview__payment")!;
    expect(classes(card)).toEqual(["text-strong-body-large", "block-billing-overview__actions"]);
    expect(card.querySelector(".block-billing-overview__method")).toBeNull();
    expect(card.querySelector("button")!.textContent).toBe("Add a card");
  });

  it("draws the next invoice as the order summary's rows, the total last and heavier", async () => {
    const { el } = await render(everything);
    const card = el.querySelector(".block-billing-overview__upcoming")!;
    expect(classes(card)).toEqual([
      "text-strong-body-large",
      "block-order-summary",
      "text-default-body-small",
    ]);
    const rows = [...card.querySelectorAll("dl.block-order-summary > div")];
    expect(rows.map((row) => row.className)).toEqual([
      "block-order-summary__row",
      "block-order-summary__row",
      "block-order-summary__row block-order-summary__row--total",
    ]);
    expect(rows[0]!.querySelector("dt")!.textContent).toBe("Team plan10 seats");
    expect(rows[0]!.querySelector(".block-order-summary__detail")!.textContent).toBe("10 seats");
    expect(rows[2]!.querySelector("dd")!.textContent).toBe("$52.32");
    expect(card.querySelector(".block-billing-overview__note")!.textContent).toBe(
      "Charged to the card on file.",
    );
  });

  it("is one column without a payment method or a next invoice, whatever columns says", async () => {
    const { el, rerender } = await render(
      <BillingOverview aria-label="Billing" plan={plan} columns={2} />,
    );
    const section = el.querySelector("section")!;
    expect(section.className).toContain("block-billing-overview--cols-1");
    expect(el.querySelectorAll(".block-billing-overview__column")).toHaveLength(1);

    await rerender(<BillingOverview aria-label="Billing" plan={plan} upcoming={upcoming} />);
    expect(section.className).toContain("block-billing-overview--cols-2");
    expect(el.querySelectorAll(".block-billing-overview__column")).toHaveLength(2);

    await rerender(
      <BillingOverview aria-label="Billing" plan={plan} upcoming={upcoming} columns={1} />,
    );
    expect(section.className).toContain("block-billing-overview--cols-1");
    expect(el.querySelectorAll(".block-billing-overview__column")).toHaveLength(2);
  });

  it("heads the page's invoices, and draws them as given", async () => {
    const { el } = await render(everything);
    const invoices = el.querySelector(".block-billing-overview__invoices")!;
    expect(invoices.firstElementChild!.tagName).toBe("H3");
    expect(invoices.firstElementChild!.textContent).toBe("Invoices");
    expect(invoices.querySelector("table[data-testid='invoices']")).not.toBeNull();
  });

  it("steps its cards' headings under a deeper title, and never past h6", async () => {
    const { el } = await render(
      <BillingOverview
        title="Billing"
        headingLevel={6}
        plan={plan}
        usage={usage}
        usageTitle="Usage"
      />,
    );
    expect(el.querySelector(".section-header__title")!.tagName).toBe("H6");
    expect(el.querySelector(".block-billing-overview__plan-name")!.tagName).toBe("H6");
    expect(el.querySelector(".block-billing-overview__card-title")!.tagName).toBe("H6");
  });

  it("forwards its ref, takes render, and keeps the caller's class and attributes", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <BillingOverview
        ref={ref}
        render={<div />}
        className="theirs"
        data-testid="billing"
        aria-label="Billing"
        plan={plan}
      />,
    );
    const root = el.firstElementChild!;
    expect(root.tagName).toBe("DIV");
    expect(ref.current).toBe(root);
    expect(root.classList.contains("theirs")).toBe(true);
    expect(root.classList.contains("block-billing-overview")).toBe(true);
    expect(root.getAttribute("data-testid")).toBe("billing");
  });

  it("is the same markup in either direction", () => {
    // Nothing here carries a direction of its own: the page's does it all.
    const ltr = renderToStaticMarkup(everything);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{everything}</DirectionProvider>);
    expect(rtl).toBe(ltr);
    expect(ltr).not.toContain("dir=");
  });

  it("hydrates its server markup without a mismatch", async () => {
    const el = await hydrates(everything, "everything");
    expect(el.querySelectorAll("[role='meter']")).toHaveLength(2);
    await act(async () => unmount!());
    unmount = undefined;
    el.remove();
    await hydrates(<BillingOverview aria-label="Billing" plan={{ name: "Free" }} />, "plan only");
  });
});
