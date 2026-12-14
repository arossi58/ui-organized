/**
 * Contact: a form beside, under or over the ways to get in touch, and the same
 * form in a dialog.
 *
 * The recipe for the block's root and the form's pure logic, shared by every
 * adapter, so a field is valid, and a submission is shaped, the same way in all
 * four frameworks. The markup each adapter renders is written out at the top
 * of `styles/contact.css`.
 */
import { cva, type VariantProps } from "class-variance-authority";
import type { BlockAlign } from "./layout.js";
import type {
  BlockContactFieldData,
  BlockContactLayout,
  BlockContactMessagesData,
  BlockContactMethodData,
  BlockContactSubmission,
  BlockContactTopicsData,
} from "./forms.js";

/**
 * A Contact block's root, on top of the section classes: how the heading, the
 * ways to get in touch and the form are arranged, and whether the heading
 * centres or starts at the edge.
 */
export const blockContactStyles = cva("block-contact", {
  variants: {
    layout: {
      split: "block-contact--split",
      stacked: "block-contact--stacked",
      cards: "block-contact--cards",
    } satisfies Record<BlockContactLayout, string>,
    align: {
      start: "block-contact--align-start",
      center: "block-contact--align-center",
    } satisfies Record<BlockAlign, string>,
  },
  defaultVariants: { layout: "split", align: "start" },
});

export type BlockContactVariants = VariantProps<typeof blockContactStyles>;

/**
 * Where a Contact block's heading sits: `align` when given, else at the start
 * beside the form (`split`) and centred over it (`stacked`, `cards`).
 */
export function contactAlign(
  layout: BlockContactLayout | undefined,
  align?: BlockAlign,
): BlockAlign {
  return align ?? (layout === "stacked" || layout === "cards" ? "center" : "start");
}

/** The validation messages a Contact form shows when the caller gives none. */
export const CONTACT_MESSAGES: Required<BlockContactMessagesData> = {
  required: "This field is required.",
  email: "Enter a valid email address.",
};

/** The key the chosen topic is submitted under: the topics' `name`, or `topic`. */
export function contactTopicName(topics?: Pick<BlockContactTopicsData, "name"> | null): string {
  return topics?.name ?? "topic";
}

/** The topic a form starts on: its first option's value, or `null` without topics. */
export function contactDefaultTopic(
  topics?: Pick<BlockContactTopicsData, "options"> | null,
): string | null {
  return topics?.options[0]?.value ?? null;
}

/**
 * The topic the control shows as chosen: `topic` when the topics list it, else
 * the first option, so the control and the submission always agree.
 */
export function resolveContactTopic(
  topics: Pick<BlockContactTopicsData, "options"> | null | undefined,
  topic: string | null | undefined,
): string | null {
  if (!topics) return null;
  return topics.options.some((option) => option.value === topic)
    ? (topic as string)
    : contactDefaultTopic(topics);
}

/** A method's key in a list: its `id`, or its title. */
export function contactMethodKey(method: Pick<BlockContactMethodData, "id" | "title">): string {
  return method.id ?? method.title;
}

/**
 * The fields a form draws and submits: every field but one named as the topic
 * is, which the topic control owns, and any that repeats an earlier name.
 */
export function contactFields<F extends Pick<BlockContactFieldData, "name">>(
  fields: readonly F[],
  topics?: Pick<BlockContactTopicsData, "name"> | null,
): F[] {
  const taken = new Set<string>(topics ? [contactTopicName(topics)] : []);
  return fields.filter((field) => {
    if (taken.has(field.name)) return false;
    taken.add(field.name);
    return true;
  });
}

/**
 * The values a form starts with, and returns to when it resets: each field's
 * `defaultValue`, or an empty string, by name. The topic is not among them.
 */
export function contactInitialValues(
  fields: readonly Pick<BlockContactFieldData, "name" | "defaultValue">[],
  topics?: Pick<BlockContactTopicsData, "name"> | null,
): Record<string, string> {
  const values: Record<string, string> = {};
  for (const field of contactFields(fields, topics)) values[field.name] = field.defaultValue ?? "";
  return values;
}

/**
 * Whether `value` has an address's shape: something, an at sign, a domain with
 * a dot in it, and no white space. Whether the address exists is the server's
 * to find out.
 */
export function isContactEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(value.trim());
}

/**
 * Each invalid field's message, by name; an empty object when the form may
 * submit. A required field must hold more than white space, and an `email`
 * field that holds anything must hold an address.
 */
export function validateContact(
  fields: readonly Pick<BlockContactFieldData, "name" | "type" | "required">[],
  values: Readonly<Record<string, string | undefined>>,
  messages?: BlockContactMessagesData | null,
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const value = (values[field.name] ?? "").trim();
    if (value === "") {
      if (field.required) errors[field.name] = messages?.required ?? CONTACT_MESSAGES.required;
    } else if (field.type === "email" && !isContactEmail(value)) {
      errors[field.name] = messages?.email ?? CONTACT_MESSAGES.email;
    }
  }
  return errors;
}

/**
 * The errors a form shows: its own, with the caller's over them, less the
 * caller's for any field in `dismissed`, those changed since the caller's
 * errors arrived. Empty messages are dropped.
 */
export function mergeContactErrors(
  own: Readonly<Record<string, string>>,
  external?: Readonly<Record<string, string>> | null,
  dismissed: readonly string[] = [],
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const [name, message] of Object.entries(own)) if (message) errors[name] = message;
  for (const [name, message] of Object.entries(external ?? {})) {
    if (message && !dismissed.includes(name)) errors[name] = message;
  }
  return errors;
}

/** The first field, in the form's order, that has an error: the one focus moves to. */
export function contactFirstInvalid(
  fields: readonly Pick<BlockContactFieldData, "name">[],
  errors: Readonly<Record<string, string>>,
): string | null {
  return fields.find((field) => errors[field.name])?.name ?? null;
}

/**
 * What a form hands its caller: each field's value trimmed, by name, the topic
 * under the topics' name when there are topics, whether the honeypot was
 * filled, and how long the form had been on the page.
 */
export function contactSubmission(
  fields: readonly Pick<BlockContactFieldData, "name">[],
  topics: Pick<BlockContactTopicsData, "name" | "options"> | null | undefined,
  values: Readonly<Record<string, string | undefined>>,
  topic: string | null | undefined,
  meta: { trapped?: boolean; elapsedMs?: number } = {},
): BlockContactSubmission {
  const out: Record<string, string> = {};
  for (const field of contactFields(fields, topics)) {
    out[field.name] = (values[field.name] ?? "").trim();
  }
  const chosen = resolveContactTopic(topics, topic);
  if (topics && chosen != null) out[contactTopicName(topics)] = chosen;
  const elapsed = meta.elapsedMs ?? 0;
  return {
    values: out,
    trapped: meta.trapped ?? false,
    elapsedMs: Number.isFinite(elapsed) ? Math.max(0, Math.round(elapsed)) : 0,
  };
}
