// @vitest-environment jsdom
import * as React from "react";
import { act, createRef, useState } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { renderToStaticMarkup, renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DirectionProvider } from "@ui-organized/react";
import type { BlockOrderSummaryData } from "@ui-organized/blocks-core";
import {
  Checkout,
  type CheckoutLine,
  type CheckoutProps,
  type CheckoutSection,
} from "../../index.js";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
// The choices are a zag radio group, which finds its inputs by escaped id and
// measures its indicator; jsdom has neither CSS.escape nor ResizeObserver.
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

const control = (root: ParentNode, name: string) =>
  root.querySelector<HTMLInputElement>(`input[name="${name}"]:not([type="radio"])`)!;
const radio = (root: ParentNode, value: string) =>
  root.querySelector<HTMLInputElement>(`input[type="radio"][value="${value}"]`)!;
const cell = (root: ParentNode, name: string) =>
  root.querySelector<HTMLElement>(`[data-checkout-field="${name}"]`)!;
const errorOf = (root: ParentNode, name: string) =>
  cell(root, name).querySelector(".field-error, .selection-card-group__error")?.textContent ?? null;

/** Type into a field as a reader would: React hears the native input event. */
async function type(root: ParentNode, name: string, text: string) {
  const input = control(root, name);
  const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
  await act(async () => {
    setValue.call(input, text);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

/** Choose a radio card, as a click on it does. */
async function choose(root: ParentNode, value: string) {
  const input = radio(root, value);
  await act(async () => input.focus());
  await act(async () => input.click());
}

async function submit(root: ParentNode) {
  const button = root.querySelector<HTMLButtonElement>(".block-checkout__submit button")!;
  await act(async () => button.click());
}

const SECTIONS: CheckoutSection[] = [
  {
    id: "contact",
    title: "Contact",
    description: "For your receipt.",
    fields: [
      { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
    ],
  },
  {
    id: "address",
    title: "Shipping address",
    fields: [
      {
        name: "given",
        label: "First name",
        required: true,
        width: "half",
        autoComplete: "shipping given-name",
      },
      {
        name: "family",
        label: "Last name",
        required: true,
        width: "half",
        autoComplete: "shipping family-name",
      },
      { name: "line2", label: "Flat or suite", autoComplete: "shipping address-line2" },
      {
        name: "country",
        label: "Country",
        type: "select",
        required: true,
        defaultValue: "gb",
        options: [
          { value: "gb", label: "United Kingdom" },
          { value: "ie", label: "Ireland" },
        ],
      },
    ],
  },
  {
    id: "delivery",
    title: "Delivery",
    name: "delivery",
    required: true,
    choices: [
      { value: "standard", label: "Standard", description: "3 to 5 days", price: "Free" },
      { value: "express", label: "Express", description: "Next day", price: "£6.95" },
      { value: "collect", label: "Collect in store" },
      { value: "drone", label: "Drone", disabled: true },
    ],
  },
  { id: "payment", title: "Payment", content: <div data-payment="">Card element</div> },
];

const LINES: CheckoutLine[] = [
  {
    id: "basil",
    title: "Basil pod",
    href: "/pods/basil",
    description: "Pack of three",
    image: { src: "basil.jpg", alt: "", width: 160, height: 160 },
    price: { amount: "£4.00" },
    quantity: 2,
    total: "£8.00",
  },
  {
    id: "planter",
    title: "Planter",
    price: { amount: "£24.00", compareAt: "£30.00" },
    quantity: 1,
    note: "Ships in 3 days",
  },
];

const SUMMARY: BlockOrderSummaryData = {
  rows: [
    { label: "Subtotal", value: "£32.00" },
    { label: "Shipping", value: "Free" },
  ],
  total: { label: "Total", value: "£32.00" },
};

const BASE = {
  sections: SECTIONS,
  summary: SUMMARY,
  summaryTitle: "Order summary",
  submitLabel: "Pay £32.00",
} satisfies Partial<CheckoutProps>;

async function fill(root: ParentNode) {
  await type(root, "email", " vinny@example.com ");
  await type(root, "given", "Vinny");
  await type(root, "family", "Rossi ");
  await choose(root, "express");
}

/** A router's link, as a caller would hand it to `renderLink`. */
function RouterLink({ to, children, ...rest }: { to: string; children?: React.ReactNode }) {
  return (
    <a data-router="" href={to} {...rest}>
      {children}
    </a>
  );
}

describe("Checkout", () => {
  it("renders a titled section: the order, then the form", async () => {
    const ref = createRef<HTMLElement>();
    const { el } = await render(
      <Checkout {...BASE} ref={ref} title="Checkout" lines={LINES} className="mine" data-x="1" />,
    );
    const section = el.querySelector("section")!;
    expect(ref.current).toBe(section);
    expect(section.className).toBe(
      "block-section block-section--default block-section--padding-md block-checkout block-checkout--split mine",
    );
    expect(section.getAttribute("data-x")).toBe("1");
    const title = section.querySelector("h1.section-header__title span")!;
    expect(title.textContent).toBe("Checkout");
    expect(section.getAttribute("aria-labelledby")).toBe(title.id);

    const body = section.querySelector(".block-checkout__body")!;
    expect([...body.children].map((child) => child.className)).toEqual([
      "block-checkout__summary",
      "block-checkout__form",
    ]);
    expect(body.querySelector("form")!.hasAttribute("novalidate")).toBe(true);
  });

  it("names the order by its own heading, one level under the title", async () => {
    const { el, rerender } = await render(<Checkout {...BASE} title="Checkout" />);
    const summary = el.querySelector(".block-checkout__summary")!;
    const heading = summary.querySelector("h2.block-checkout__summary-title")!;
    expect(heading.textContent).toBe("Order summary");
    expect(summary.getAttribute("role")).toBe("group");
    expect(summary.getAttribute("aria-labelledby")).toBe(heading.id);

    // Without a title the order's heading takes the level itself.
    await rerender(<Checkout {...BASE} headingLevel={2} />);
    expect(el.querySelector(".section-header")).toBeNull();
    expect(el.querySelector("section")!.hasAttribute("aria-labelledby")).toBe(false);
    expect(el.querySelector("h2.block-checkout__summary-title")).not.toBeNull();
    await rerender(<Checkout {...BASE} title="Checkout" headingLevel={2} />);
    expect(el.querySelector("h3.block-checkout__summary-title")).not.toBeNull();
  });

  it("takes the stacked layout, a tone and a caller's host", async () => {
    const { el } = await render(
      <Checkout {...BASE} layout="stacked" tone="inverse" render={<main data-host="" />} />,
    );
    const root = el.querySelector<HTMLElement>("[data-host]")!;
    expect(root.tagName).toBe("MAIN");
    expect(root.classList.contains("block-checkout--stacked")).toBe(true);
    expect(root.getAttribute("data-tone")).toBe("inverse");
  });

  it("draws the order's lines without controls, and its sums", async () => {
    const { el } = await render(<Checkout {...BASE} lines={LINES} summaryNote={<p>Promo</p>} />);
    const summary = el.querySelector(".block-checkout__summary")!;
    expect([...summary.children].map((child) => child.className.split(" ")[0])).toEqual([
      "block-checkout__summary-title",
      "block-checkout__lines",
      "block-checkout__summary-note",
      "block-order-summary",
    ]);
    const [basil, planter] = [...summary.querySelectorAll(".block-checkout__line")];
    expect(basil!.querySelector(".block-checkout__line-title a")!.getAttribute("href")).toBe(
      "/pods/basil",
    );
    expect(basil!.querySelector(".block-checkout__line-description")!.textContent).toBe(
      "Pack of three",
    );
    expect(basil!.querySelector(".block-checkout__line-quantity")!.textContent).toBe("Quantity: 2");
    expect(basil!.querySelector(".block-checkout__money")!.textContent).toBe("£8.00");
    const img = basil!.querySelector("img.block-checkout__image")!;
    expect(img.getAttribute("loading")).toBe("lazy");
    expect(img.getAttribute("decoding")).toBe("async");
    expect(img.getAttribute("width")).toBe("160");

    // Without a total the money is the price, a reduced one read in words.
    expect(planter!.querySelector(".block-checkout__line-title a")).toBeNull();
    expect(planter!.querySelector(".block-checkout__line-note")!.textContent).toBe(
      "Ships in 3 days",
    );
    const money = planter!.querySelector(".block-checkout__money")!;
    expect(money.className).toBe(
      "block-product__price block-product__price--sm block-checkout__money text-emphasis-body-medium",
    );
    expect(money.querySelector(".block-product__amount")!.innerHTML).toBe(
      '<span class="block-product__sr">Now </span>£24.00',
    );
    expect(money.querySelector("s.block-product__compare")!.innerHTML).toBe(
      '<span class="block-product__sr">Was </span>£30.00',
    );
    expect(summary.querySelectorAll("input, button")).toHaveLength(0);

    const rows = [...summary.querySelectorAll("dl.block-order-summary > div")];
    expect(rows.map((row) => row.textContent)).toEqual([
      "Subtotal£32.00",
      "ShippingFree",
      "Total£32.00",
    ]);
    expect(rows[2]!.classList.contains("block-order-summary__row--total")).toBe(true);
  });

  it("has no list of lines without lines, and takes the caller's labels", async () => {
    const { el, rerender } = await render(<Checkout {...BASE} />);
    expect(el.querySelector(".block-checkout__lines")).toBeNull();
    expect(el.querySelector(".block-checkout__summary-note")).toBeNull();
    await rerender(
      <Checkout
        {...BASE}
        lines={LINES}
        lineQuantityLabel="Anzahl: {count}"
        compareAtLabel="Vorher {price}"
        priceLabel="Jetzt {price}"
        choiceLabel="{label} ({price})"
        renderLink={(l) => (l.href ? <RouterLink to={l.href} /> : undefined)}
      />,
    );
    expect(el.querySelector(".block-checkout__line-quantity")!.textContent).toBe("Anzahl: 2");
    expect(el.querySelector(".block-product__amount")!.textContent).toBe("Jetzt £24.00");
    expect(el.querySelector("s.block-product__compare")!.textContent).toBe("Vorher £30.00");
    expect(el.querySelector("a[data-router]")!.getAttribute("href")).toBe("/pods/basil");
    expect(el.querySelector(".selection-card__title")!.textContent).toBe("Standard (Free)");
  });

  it("makes each section a fieldset named by its legend", async () => {
    const { el } = await render(<Checkout {...BASE} />);
    const sets = [...el.querySelectorAll<HTMLFieldSetElement>("form > fieldset")];
    expect(sets.map((set) => set.getAttribute("data-checkout-section"))).toEqual([
      "contact",
      "address",
      "delivery",
      "payment",
    ]);
    expect(sets.map((set) => set.firstElementChild!.tagName)).toEqual([
      "LEGEND",
      "LEGEND",
      "LEGEND",
      "LEGEND",
    ]);
    expect(sets.map((set) => set.querySelector("legend")!.textContent)).toEqual([
      "Contact",
      "Shipping address",
      "Delivery",
      "Payment",
    ]);
    expect(sets[0]!.querySelector(".block-checkout__section-description")!.textContent).toBe(
      "For your receipt.",
    );
    expect(sets[1]!.querySelector(".block-checkout__section-description")).toBeNull();
    // Fields, choices, or the caller's own content.
    expect(sets[1]!.querySelector(".block-checkout__fields")).not.toBeNull();
    expect(sets[2]!.querySelector(".block-checkout__choices .radio-card-group")).not.toBeNull();
    expect(sets[3]!.querySelector(".block-checkout__content [data-payment]")!.textContent).toBe(
      "Card element",
    );
  });

  it("draws Contact's fields, each with its autofill token and its width", async () => {
    const { el } = await render(<Checkout {...BASE} />);
    expect(control(el, "email").type).toBe("email");
    expect(control(el, "email").required).toBe(true);
    expect(control(el, "given").getAttribute("autocomplete")).toBe("shipping given-name");
    expect(control(el, "line2").getAttribute("autocomplete")).toBe("shipping address-line2");
    expect(cell(el, "given").className).toBe("block-checkout__field block-checkout__field--half");
    expect(cell(el, "line2").className).toBe("block-checkout__field block-checkout__field--full");
    expect(cell(el, "country").querySelector(".select-field__trigger")).not.toBeNull();
  });

  it("draws choices as radio cards, a price part of the option's name", async () => {
    const { el } = await render(<Checkout {...BASE} />);
    const titles = [...cell(el, "delivery").querySelectorAll(".selection-card__title")];
    expect(titles.map((title) => title.textContent)).toEqual([
      "Standard, Free",
      "Express, £6.95",
      "Collect in store",
      "Drone",
    ]);
    const express = radio(el, "express");
    expect(express.name).toBe("delivery");
    expect(express.getAttribute("aria-labelledby")).toBe(titles[1]!.id);
    expect(document.getElementById(express.getAttribute("aria-describedby")!)!.textContent).toBe(
      "Next day",
    );
    expect(radio(el, "drone").disabled).toBe(true);
    expect(el.querySelectorAll('input[type="radio"]:checked')).toHaveLength(0);
  });

  it("starts from each field's default, with the caller's defaults over them", async () => {
    const onCheckoutSubmit = vi.fn();
    const { el } = await render(
      <Checkout
        {...BASE}
        defaultValues={{ email: "vinny@example.com", delivery: "standard", given: "Vinny" }}
        onCheckoutSubmit={onCheckoutSubmit}
      />,
    );
    expect(control(el, "email").value).toBe("vinny@example.com");
    expect(radio(el, "standard").checked).toBe(true);
    await type(el, "family", "Rossi");
    await submit(el);
    expect(onCheckoutSubmit).toHaveBeenCalledWith({
      email: "vinny@example.com",
      given: "Vinny",
      family: "Rossi",
      line2: "",
      country: "gb",
      delivery: "standard",
    });
  });

  it("reports every value whenever one changes", async () => {
    const onValuesChange = vi.fn();
    const { el } = await render(<Checkout {...BASE} onValuesChange={onValuesChange} />);
    await type(el, "email", "r");
    expect(onValuesChange).toHaveBeenLastCalledWith({
      email: "r",
      given: "",
      family: "",
      line2: "",
      country: "gb",
      delivery: "",
    });
    await choose(el, "express");
    expect(onValuesChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ email: "r", delivery: "express" }),
    );
    expect(radio(el, "express").checked).toBe(true);
  });

  it("shows the caller's values when controlled", async () => {
    const onValuesChange = vi.fn();
    const { el, rerender } = await render(
      <Checkout {...BASE} values={{ email: "a@example.com" }} onValuesChange={onValuesChange} />,
    );
    expect(control(el, "email").value).toBe("a@example.com");
    // A name the record lacks falls back to the field's default.
    expect(cell(el, "country").querySelector("select")!.value).toBe("gb");
    await type(el, "given", "Vinny");
    expect(onValuesChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ email: "a@example.com", given: "Vinny" }),
    );
    // Nothing changes until the caller says so.
    expect(control(el, "given").value).toBe("");
    await rerender(
      <Checkout
        {...BASE}
        values={{ email: "a@example.com", given: "Vinny", delivery: "collect" }}
        onValuesChange={onValuesChange}
      />,
    );
    expect(control(el, "given").value).toBe("Vinny");
    expect(radio(el, "collect").checked).toBe(true);
  });

  it("says what is wrong under each control on submit, and moves focus to the first", async () => {
    const onCheckoutSubmit = vi.fn();
    const { el } = await render(<Checkout {...BASE} onCheckoutSubmit={onCheckoutSubmit} />);
    await type(el, "email", "vinny");
    await submit(el);
    expect(onCheckoutSubmit).not.toHaveBeenCalled();
    expect(errorOf(el, "email")).toBe("Enter a valid email address.");
    expect(errorOf(el, "given")).toBe("This field is required.");
    expect(errorOf(el, "family")).toBe("This field is required.");
    expect(errorOf(el, "line2")).toBeNull();
    expect(errorOf(el, "country")).toBeNull();
    expect(errorOf(el, "delivery")).toBe("Choose an option.");
    expect(control(el, "email").getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(control(el, "email"));
  });

  it("moves focus to the first radio when the choices are all that is wrong", async () => {
    const { el } = await render(
      <Checkout
        {...BASE}
        defaultValues={{ email: "vinny@example.com", given: "Vinny", family: "Rossi" }}
      />,
    );
    await submit(el);
    expect(errorOf(el, "delivery")).toBe("Choose an option.");
    expect(document.activeElement).toBe(radio(el, "standard"));
    // The group is described by its error.
    const group = cell(el, "delivery").querySelector('[role="radiogroup"]')!;
    expect(document.getElementById(group.getAttribute("aria-describedby")!)!.textContent).toBe(
      "Choose an option.",
    );
  });

  it("clears a control's error when the control changes", async () => {
    const { el } = await render(<Checkout {...BASE} />);
    await submit(el);
    await type(el, "given", "R");
    expect(errorOf(el, "given")).toBeNull();
    expect(errorOf(el, "family")).toBe("This field is required.");
    await choose(el, "collect");
    expect(errorOf(el, "delivery")).toBeNull();
  });

  it("validates in the caller's words", async () => {
    const { el } = await render(
      <Checkout
        {...BASE}
        messages={{ required: "Needed.", email: "Not an address.", choice: "Pick one." }}
      />,
    );
    await type(el, "email", "x");
    await submit(el);
    expect(errorOf(el, "email")).toBe("Not an address.");
    expect(errorOf(el, "given")).toBe("Needed.");
    expect(errorOf(el, "delivery")).toBe("Pick one.");
  });

  it("shows the caller's errors over its own until the control changes", async () => {
    const errors = { email: "We could not reach this address.", delivery: "Not to this postcode." };
    const { el, rerender } = await render(<Checkout {...BASE} errors={errors} />);
    expect(errorOf(el, "email")).toBe("We could not reach this address.");
    expect(errorOf(el, "delivery")).toBe("Not to this postcode.");
    await type(el, "email", "vinny@example.com");
    expect(errorOf(el, "email")).toBeNull();
    // The same errors again are not news.
    await rerender(<Checkout {...BASE} errors={{ ...errors }} />);
    expect(errorOf(el, "email")).toBeNull();
    expect(errorOf(el, "delivery")).toBe("Not to this postcode.");
    // Different ones are.
    await rerender(<Checkout {...BASE} errors={{ email: "Still no." }} />);
    expect(errorOf(el, "email")).toBe("Still no.");
  });

  it("hands over the trimmed values once every control is valid", async () => {
    const onCheckoutSubmit = vi.fn();
    const { el } = await render(<Checkout {...BASE} onCheckoutSubmit={onCheckoutSubmit} />);
    await fill(el);
    await submit(el);
    expect(onCheckoutSubmit).toHaveBeenCalledTimes(1);
    expect(onCheckoutSubmit).toHaveBeenCalledWith({
      email: "vinny@example.com",
      given: "Vinny",
      family: "Rossi",
      line2: "",
      country: "gb",
      delivery: "express",
    });
    // Nothing resets: the caller's request is still to come.
    expect(control(el, "given").value).toBe("Vinny");
  });

  it("shows the button loading while submitting, the fields still editable", async () => {
    const onCheckoutSubmit = vi.fn();
    const { el } = await render(
      <Checkout {...BASE} status="submitting" onCheckoutSubmit={onCheckoutSubmit} />,
    );
    const button = el.querySelector<HTMLButtonElement>(".block-checkout__submit button")!;
    expect(button.type).toBe("submit");
    expect(button.getAttribute("aria-busy")).toBe("true");
    expect(control(el, "email").disabled).toBe(false);
    expect(radio(el, "standard").disabled).toBe(false);
    await fill(el);
    expect(control(el, "given").value).toBe("Vinny");
    // A second submit goes nowhere.
    await act(async () => {
      el.querySelector("form")!.dispatchEvent(
        new Event("submit", { bubbles: true, cancelable: true }),
      );
    });
    expect(onCheckoutSubmit).not.toHaveBeenCalled();
  });

  it("shows the error message over the button on error, and only with a message", async () => {
    const { el, rerender } = await render(<Checkout {...BASE} status="error" />);
    expect(el.querySelector(".block-checkout__alert")).toBeNull();
    await rerender(
      <Checkout {...BASE} status="error" errorMessage="Your card was declined." terms={<p>T</p>} />,
    );
    const alert = el.querySelector(".block-checkout__alert [role='alert']")!;
    expect(alert.classList.contains("alert--error")).toBe(true);
    expect(alert.textContent).toBe("Your card was declined.");
    const form = el.querySelector("form")!;
    expect([...form.children].slice(-3).map((child) => child.className)).toEqual([
      "block-checkout__terms",
      "block-checkout__alert",
      "block-checkout__submit",
    ]);
    await rerender(<Checkout {...BASE} status="idle" errorMessage="Your card was declined." />);
    expect(el.querySelector(".block-checkout__alert")).toBeNull();
  });

  it("keeps what was typed when the caller reports an error", async () => {
    function Failing() {
      const [status, setStatus] = useState<CheckoutProps["status"]>("idle");
      return (
        <Checkout
          {...BASE}
          status={status}
          errorMessage="Declined."
          onCheckoutSubmit={() => setStatus("error")}
        />
      );
    }
    const { el } = await render(<Failing />);
    await fill(el);
    await submit(el);
    expect(el.querySelector(".block-checkout__alert")).not.toBeNull();
    expect(control(el, "family").value).toBe("Rossi ");
    expect(radio(el, "express").checked).toBe(true);
  });

  it("drops a field whose name an earlier one has taken", async () => {
    const { el } = await render(
      <Checkout
        {...BASE}
        sections={[
          SECTIONS[0]!,
          { id: "again", title: "Again", fields: [{ name: "email", label: "Email again" }] },
        ]}
      />,
    );
    expect(el.querySelectorAll('input[name="email"]')).toHaveLength(1);
    expect(el.querySelectorAll("fieldset")).toHaveLength(2);
  });

  it("renders the same under rtl, with the radio cards told the direction", () => {
    const ui = <Checkout {...BASE} title="Checkout" lines={LINES} />;
    const ltr = renderToStaticMarkup(ui);
    const rtl = renderToStaticMarkup(<DirectionProvider dir="rtl">{ui}</DirectionProvider>);
    expect(ltr).toContain('dir="ltr"');
    expect(rtl).not.toContain('dir="ltr"');
    expect(rtl.replaceAll('dir="rtl"', 'dir="ltr"')).toBe(ltr);
    const doc = new DOMParser().parseFromString(rtl, "text/html");
    expect(doc.querySelector('[role="radiogroup"]')!.getAttribute("dir")).toBe("rtl");
  });

  it("hydrates its server markup without a mismatch", async () => {
    for (const layout of ["split", "stacked"] as const) {
      const ui = (
        <Checkout
          {...BASE}
          layout={layout}
          title="Checkout"
          lines={LINES}
          summaryNote={<p>Promo</p>}
          defaultValues={{ delivery: "express" }}
          errors={{ email: "No." }}
          status="error"
          errorMessage="Declined."
          terms={<p>Terms</p>}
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
      expect(document.activeElement, layout).toBe(document.body);
      errors.mockRestore();
      await act(async () => root!.unmount());
      host.remove();
    }
  });
});
