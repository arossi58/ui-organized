import { describe, expect, it } from "vitest";
import {
  CHECKOUT_LABELS,
  CHECKOUT_MESSAGES,
  blockCheckoutStyles,
  checkoutChoiceLabel,
  checkoutControls,
  checkoutInitialValues,
  checkoutSectionFields,
  checkoutSubmission,
  firstInvalidCheckoutField,
  validateCheckout,
} from "./checkout.js";
import type { BlockCheckoutSectionData } from "./commerce.js";

const CONTACT: BlockCheckoutSectionData = {
  id: "contact",
  title: "Contact",
  fields: [{ name: "email", label: "Email", type: "email", required: true }],
};

const ADDRESS: BlockCheckoutSectionData = {
  id: "address",
  title: "Shipping address",
  fields: [
    { name: "name", label: "Full name", required: true },
    { name: "line2", label: "Flat or suite" },
    { name: "country", label: "Country", type: "select", defaultValue: "gb", required: true },
  ],
};

const DELIVERY: BlockCheckoutSectionData = {
  id: "delivery",
  title: "Delivery",
  name: "delivery",
  required: true,
  choices: [
    { value: "standard", label: "Standard", price: "Free" },
    { value: "express", label: "Express", price: "£6.95" },
    { value: "drone", label: "Drone", disabled: true },
  ],
};

/** A section the adapter fills from a slot: no fields, no choices. */
const PAYMENT: BlockCheckoutSectionData = { id: "payment", title: "Payment" };

const SECTIONS = [CONTACT, ADDRESS, DELIVERY, PAYMENT];

describe("blockCheckoutStyles", () => {
  it("is split unless told otherwise", () => {
    expect(blockCheckoutStyles()).toBe("block-checkout block-checkout--split");
    expect(blockCheckoutStyles({ layout: "stacked" })).toBe(
      "block-checkout block-checkout--stacked",
    );
  });
});

describe("checkoutControls", () => {
  it("lists every field and group of choices in reading order", () => {
    expect(checkoutControls(SECTIONS).map((control) => [control.kind, control.name])).toEqual([
      ["field", "email"],
      ["field", "name"],
      ["field", "line2"],
      ["field", "country"],
      ["choice", "delivery"],
    ]);
  });

  it("drops a name an earlier control has taken", () => {
    const again: BlockCheckoutSectionData = {
      id: "again",
      title: "Again",
      fields: [
        { name: "email", label: "Email again" },
        { name: "phone", label: "Phone" },
      ],
    };
    const clash: BlockCheckoutSectionData = { ...DELIVERY, id: "clash", name: "email" };
    expect(checkoutControls([CONTACT, again, clash]).map((control) => control.name)).toEqual([
      "email",
      "phone",
    ]);
    expect(checkoutSectionFields([CONTACT, again], again).map((field) => field.label)).toEqual([
      "Phone",
    ]);
    expect(checkoutSectionFields([CONTACT, again], CONTACT)).toEqual(CONTACT.fields);
  });

  it("draws a field once when two sections share the very same field, or one repeats a name", () => {
    const same = { id: "same", title: "Same", fields: CONTACT.fields };
    expect(checkoutSectionFields([CONTACT, same], 0)).toEqual(CONTACT.fields);
    expect(checkoutSectionFields([CONTACT, same], 1)).toEqual([]);
    expect(checkoutSectionFields([CONTACT, same], same)).toEqual([]);
    const twice = {
      id: "twice",
      title: "Twice",
      fields: [
        { name: "phone", label: "Phone" },
        { name: "phone", label: "Phone again" },
      ],
    };
    expect(checkoutSectionFields([twice], 0).map((field) => field.label)).toEqual(["Phone"]);
    // A name a group of choices took is taken too, and a section that is not one of them has none.
    const clash = {
      id: "clash",
      title: "Clash",
      fields: [{ name: "delivery", label: "Delivery" }],
    };
    expect(checkoutSectionFields([DELIVERY, clash], 1)).toEqual([]);
    expect(checkoutSectionFields([clash, DELIVERY], 0)).toEqual(clash.fields);
    expect(checkoutSectionFields([CONTACT], 4)).toEqual([]);
  });

  it("skips choices that have no name to store a value under", () => {
    expect(checkoutControls([{ ...DELIVERY, name: undefined }])).toEqual([]);
    expect(checkoutControls([{ ...DELIVERY, name: "" }])).toEqual([]);
  });

  it("marks a group of choices required only when it says so", () => {
    const [control] = checkoutControls([{ ...DELIVERY, required: undefined }]);
    expect(control).toMatchObject({ kind: "choice", required: false });
  });
});

describe("checkoutInitialValues", () => {
  it("starts each field at its default and each group of choices empty", () => {
    expect(checkoutInitialValues(SECTIONS)).toEqual({
      email: "",
      name: "",
      line2: "",
      country: "gb",
      delivery: "",
    });
  });

  it("puts the caller's defaults over them, for the names the form has", () => {
    expect(
      checkoutInitialValues(SECTIONS, { country: "fr", delivery: "express", coupon: "X" }),
    ).toEqual({ email: "", name: "", line2: "", country: "fr", delivery: "express" });
  });

  it("keeps an empty string the caller gave, over a field's default", () => {
    expect(checkoutInitialValues(SECTIONS, { country: "" }).country).toBe("");
    expect(checkoutInitialValues(SECTIONS, { country: undefined }).country).toBe("gb");
  });
});

describe("validateCheckout", () => {
  it("finds every required control left empty", () => {
    expect(validateCheckout(SECTIONS, { country: "" })).toEqual({
      email: CHECKOUT_MESSAGES.required,
      name: CHECKOUT_MESSAGES.required,
      country: CHECKOUT_MESSAGES.required,
      delivery: CHECKOUT_MESSAGES.choice,
    });
  });

  it("checks an email's shape, as Contact does", () => {
    const errors = validateCheckout(SECTIONS, {
      email: "vinny",
      name: "Vinny",
      country: "gb",
      delivery: "standard",
    });
    expect(errors).toEqual({ email: CHECKOUT_MESSAGES.email });
  });

  it("passes a form with every required control answered", () => {
    expect(
      validateCheckout(SECTIONS, {
        email: "vinny@example.com",
        name: " Vinny ",
        country: "gb",
        delivery: "express",
      }),
    ).toEqual({});
  });

  it("does not take a disabled choice, or one the group doesn't list", () => {
    const filled = { email: "vinny@example.com", name: "Vinny", country: "gb" };
    expect(validateCheckout(SECTIONS, { ...filled, delivery: "drone" })).toEqual({
      delivery: CHECKOUT_MESSAGES.choice,
    });
    expect(validateCheckout(SECTIONS, { ...filled, delivery: "pigeon" })).toEqual({
      delivery: CHECKOUT_MESSAGES.choice,
    });
  });

  it("lets an optional group of choices go unanswered", () => {
    expect(validateCheckout([{ ...DELIVERY, required: false }], {})).toEqual({});
  });

  it("says it in the caller's words", () => {
    expect(
      validateCheckout(
        SECTIONS,
        { email: "x" },
        { required: "Needed.", email: "Not an address.", choice: "Pick one." },
      ),
    ).toEqual({
      email: "Not an address.",
      name: "Needed.",
      country: "Needed.",
      delivery: "Pick one.",
    });
  });

  it("has English defaults", () => {
    expect(CHECKOUT_MESSAGES).toEqual({
      required: "This field is required.",
      email: "Enter a valid email address.",
      choice: "Choose an option.",
    });
  });
});

describe("firstInvalidCheckoutField", () => {
  it("is the first control with an error, in the form's order", () => {
    expect(firstInvalidCheckoutField(SECTIONS, { delivery: "x", name: "y" })).toBe("name");
    expect(firstInvalidCheckoutField(SECTIONS, { delivery: "x" })).toBe("delivery");
  });

  it("is null when nothing is wrong, or the error names no control", () => {
    expect(firstInvalidCheckoutField(SECTIONS, {})).toBeNull();
    expect(firstInvalidCheckoutField(SECTIONS, { coupon: "Expired." })).toBeNull();
    expect(firstInvalidCheckoutField(SECTIONS, { name: "" })).toBeNull();
  });
});

describe("checkoutSubmission", () => {
  it("trims each field, and keeps each chosen value", () => {
    expect(
      checkoutSubmission(SECTIONS, {
        email: " vinny@example.com ",
        name: "Vinny Rossi\n",
        country: "gb",
        delivery: "express",
      }),
    ).toEqual({
      email: "vinny@example.com",
      name: "Vinny Rossi",
      line2: "",
      country: "gb",
      delivery: "express",
    });
  });

  it("leaves out a choice the group doesn't offer, and values that are no control's", () => {
    const out = checkoutSubmission(SECTIONS, { delivery: "drone", coupon: "X" });
    expect(out).not.toHaveProperty("delivery");
    expect(out).not.toHaveProperty("coupon");
  });
});

describe("checkoutChoiceLabel", () => {
  it("is the label alone without a price", () => {
    expect(checkoutChoiceLabel({ label: "Collect in store" })).toBe("Collect in store");
    expect(checkoutChoiceLabel({ label: "Collect in store", price: "" })).toBe("Collect in store");
  });

  it("holds the price, so the price is part of the option's name", () => {
    expect(checkoutChoiceLabel({ label: "Express", price: "£6.95" })).toBe("Express, £6.95");
    expect(CHECKOUT_LABELS.choice).toBe("{label}, {price}");
  });

  it("takes the caller's template, and reads neither value as a pattern", () => {
    expect(checkoutChoiceLabel({ label: "Express", price: "£6.95" }, "{price}: {label}")).toBe(
      "£6.95: Express",
    );
    expect(checkoutChoiceLabel({ label: "{price}", price: "$&" }, "{label} / {price}")).toBe(
      "{price} / $&",
    );
  });
});

describe("CHECKOUT_LABELS", () => {
  it("words a line's quantity for any number", () => {
    expect(CHECKOUT_LABELS.lineQuantity).toBe("Quantity: {count}");
  });
});
