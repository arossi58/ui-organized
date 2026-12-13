/**
 * Checkout: a form in titled groups beside or over the order it pays for.
 *
 * The recipe for the block's root and the form's pure logic, shared by every
 * adapter, so a group is valid, and what is submitted is shaped, the same way
 * in all four frameworks. It is built on Contact's: a group of fields is
 * checked by `validateContact`, and the caller's errors merge through
 * `mergeContactErrors`. The markup each adapter renders is written out at the
 * top of `styles/checkout.css`.
 *
 * The block draws no card field and takes no payment: a group whose `content`
 * is a slot holds the payment provider's own element.
 */
import { cva, type VariantProps } from "class-variance-authority";
import { formatCartLabel } from "./cart.js";
import type { BlockCheckoutChoiceData, BlockCheckoutLayout } from "./commerce.js";
import { CONTACT_MESSAGES, validateContact } from "./contact.js";
import type { BlockContactFieldData, BlockContactMessagesData } from "./forms.js";

/** A Checkout's root, on top of the section classes: the form beside the order, or under it. */
export const blockCheckoutStyles = cva("block-checkout", {
  variants: {
    layout: {
      split: "block-checkout--split",
      stacked: "block-checkout--stacked",
    } satisfies Record<BlockCheckoutLayout, string>,
  },
  defaultVariants: { layout: "split" },
});

export type BlockCheckoutVariants = VariantProps<typeof blockCheckoutStyles>;

/**
 * One group of a Checkout's form, as data: a `<fieldset>` named by its title.
 * It holds `fields` (Contact's), or `choices` under a `name` (radio cards), or
 * neither, when an adapter fills it from a slot. Each adapter widens the text
 * and adds that slot.
 */
export interface BlockCheckoutSectionData {
  /** A stable key, and what the adapters' per-section slot is matched by. */
  id: string;
  /** The group's `<legend>`. */
  title: string;
  /** A line under the title. */
  description?: string;
  /** The group's fields, drawn and checked as Contact's are. */
  fields?: BlockContactFieldData[];
  /** The group's choices, drawn as radio cards. Needs `name`. */
  choices?: BlockCheckoutChoiceData[];
  /** The key the chosen choice's value is stored under. */
  name?: string;
  /** Whether one of the `choices` must be chosen before the form submits. */
  required?: boolean;
}

/** The messages a Checkout shows under a control it won't submit: Contact's, and one for choices. */
export interface BlockCheckoutMessagesData extends BlockContactMessagesData {
  /** Under a required group of choices with none chosen. Defaults to "Choose an option." */
  choice?: string;
}

/** The validation messages a Checkout shows when the caller gives none. */
export const CHECKOUT_MESSAGES: Required<BlockCheckoutMessagesData> = {
  ...CONTACT_MESSAGES,
  choice: "Choose an option.",
};

/** The English defaults of a Checkout's screen-reader and format strings. */
export const CHECKOUT_LABELS = {
  /** A line's quantity, under its title. `{count}` is the number. */
  lineQuantity: "Quantity: {count}",
  /** A choice's card title when it has a price. `{label}` and `{price}` are the choice's. */
  choice: "{label}, {price}",
} as const;

type SectionShape = Pick<BlockCheckoutSectionData, "choices" | "name" | "required"> & {
  fields?: readonly Pick<BlockContactFieldData, "name" | "type" | "required" | "defaultValue">[];
};

/** One control of a Checkout's form: a field, or a group of choices. */
export type CheckoutControl =
  | {
      kind: "field";
      name: string;
      field: Pick<BlockContactFieldData, "name" | "type" | "required" | "defaultValue">;
    }
  | { kind: "choice"; name: string; choices: BlockCheckoutChoiceData[]; required: boolean };

/**
 * Every control of the form in the order it is read: each group's fields, or
 * its choices. A name already taken by an earlier control is dropped, so one
 * name is one value, and a group of choices without a `name` is not a control.
 */
export function checkoutControls(sections: readonly SectionShape[]): CheckoutControl[] {
  const taken = new Set<string>();
  const controls: CheckoutControl[] = [];
  for (const section of sections) {
    if (section.fields != null) {
      for (const field of section.fields) {
        if (taken.has(field.name)) continue;
        taken.add(field.name);
        controls.push({ kind: "field", name: field.name, field });
      }
    } else if (section.choices != null && section.name != null && section.name !== "") {
      if (taken.has(section.name)) continue;
      taken.add(section.name);
      controls.push({
        kind: "choice",
        name: section.name,
        choices: section.choices,
        required: section.required ?? false,
      });
    }
  }
  return controls;
}

/**
 * The fields the form draws for one of `sections`, named by its position (or
 * by the object itself): its own, less any whose name an earlier control took,
 * or an earlier field of its own. A position is the safer way to ask where a
 * framework hands a component a proxy of its props, which is not the object.
 */
export function checkoutSectionFields<F extends Pick<BlockContactFieldData, "name">>(
  sections: readonly (SectionShape & { fields?: readonly F[] })[],
  section: number | { fields?: readonly F[] },
): F[] {
  const taken = new Set<string>();
  for (const [index, each] of sections.entries()) {
    if (each.fields != null) {
      const kept = (each.fields as readonly F[]).filter((field) => {
        if (taken.has(field.name)) return false;
        taken.add(field.name);
        return true;
      });
      if (index === section || each === section) return kept;
    } else if (each.choices != null && each.name != null && each.name !== "") {
      taken.add(each.name);
    }
  }
  return [];
}

/**
 * The values a form starts with: each field's `defaultValue` or an empty
 * string, an empty string for each group of choices, then `defaults` over them
 * for the names the form has.
 */
export function checkoutInitialValues(
  sections: readonly SectionShape[],
  defaults?: Readonly<Record<string, string | undefined>> | null,
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const control of checkoutControls(sections)) {
    const given = defaults?.[control.name];
    values[control.name] =
      given ?? (control.kind === "field" ? (control.field.defaultValue ?? "") : "");
  }
  return values;
}

/** Whether `value` is one of the choices, and one that can be chosen. */
function isChoice(choices: readonly BlockCheckoutChoiceData[], value: string | undefined): boolean {
  return choices.some((choice) => choice.value === value && !choice.disabled);
}

/**
 * Each invalid control's message, by name; an empty object when the form may
 * submit. Fields are checked as Contact's are, and a required group of choices
 * must hold one of its own enabled values.
 */
export function validateCheckout(
  sections: readonly SectionShape[],
  values: Readonly<Record<string, string | undefined>>,
  messages?: BlockCheckoutMessagesData | null,
): Record<string, string> {
  const controls = checkoutControls(sections);
  const errors = validateContact(
    controls.flatMap((control) => (control.kind === "field" ? [control.field] : [])),
    values,
    messages,
  );
  for (const control of controls) {
    if (control.kind !== "choice" || !control.required) continue;
    if (!isChoice(control.choices, values[control.name])) {
      errors[control.name] = messages?.choice ?? CHECKOUT_MESSAGES.choice;
    }
  }
  return errors;
}

/** The first control, in the form's order, that has an error: the one focus moves to. */
export function firstInvalidCheckoutField(
  sections: readonly SectionShape[],
  errors: Readonly<Record<string, string>>,
): string | null {
  return checkoutControls(sections).find((control) => errors[control.name])?.name ?? null;
}

/**
 * What a form hands its caller: each field's value trimmed and each group's
 * chosen value, by name. A choice the group doesn't list is left out, as is
 * any value that belongs to no control.
 */
export function checkoutSubmission(
  sections: readonly SectionShape[],
  values: Readonly<Record<string, string | undefined>>,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const control of checkoutControls(sections)) {
    const value = values[control.name] ?? "";
    if (control.kind === "field") out[control.name] = value.trim();
    else if (isChoice(control.choices, value)) out[control.name] = value;
  }
  return out;
}

/**
 * A choice's card title: its label, with its price in it when it has one, so
 * the price is part of the option's name. `template` holds `{label}` and
 * `{price}`, and defaults to "{label}, {price}".
 */
export function checkoutChoiceLabel(
  choice: Pick<BlockCheckoutChoiceData, "label" | "price">,
  template: string = CHECKOUT_LABELS.choice,
): string {
  if (choice.price == null || choice.price === "") return choice.label;
  return formatCartLabel(template, { label: choice.label, price: choice.price });
}
