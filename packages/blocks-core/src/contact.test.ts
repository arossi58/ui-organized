import { describe, expect, it } from "vitest";
import {
  CONTACT_MESSAGES,
  blockContactStyles,
  contactAlign,
  contactDefaultTopic,
  contactFields,
  contactFirstInvalid,
  contactInitialValues,
  contactMethodKey,
  contactSubmission,
  contactTopicName,
  isContactEmail,
  mergeContactErrors,
  resolveContactTopic,
  validateContact,
} from "./contact.js";
import * as core from "./index.js";
import type { BlockContactFieldData, BlockContactTopicsData } from "./forms.js";

const FIELDS: BlockContactFieldData[] = [
  { name: "name", label: "Name", required: true, width: "half" },
  { name: "email", label: "Email", type: "email", required: true, width: "half" },
  { name: "site", label: "Website", type: "url" },
  {
    name: "size",
    label: "Team size",
    type: "select",
    defaultValue: "small",
    options: [
      { value: "small", label: "1 to 10" },
      { value: "large", label: "11 or more" },
    ],
  },
  { name: "message", label: "Message", type: "textarea", required: true },
];

const TOPICS: BlockContactTopicsData = {
  label: "What is this about?",
  options: [
    { value: "sales", label: "Sales" },
    { value: "support", label: "Support" },
  ],
};

describe("blockContactStyles", () => {
  it("defaults to the split layout, with the heading at the start", () => {
    expect(blockContactStyles()).toBe(
      "block-contact block-contact--split block-contact--align-start",
    );
  });

  it("names every layout and alignment", () => {
    expect(blockContactStyles({ layout: "stacked", align: "center" })).toBe(
      "block-contact block-contact--stacked block-contact--align-center",
    );
    expect(blockContactStyles({ layout: "cards", align: "start" })).toBe(
      "block-contact block-contact--cards block-contact--align-start",
    );
  });

  it("is exported from the package with its helpers", () => {
    expect(core.blockContactStyles).toBe(blockContactStyles);
    expect(core.contactAlign).toBe(contactAlign);
    expect(core.contactInitialValues).toBe(contactInitialValues);
    expect(core.validateContact).toBe(validateContact);
    expect(core.isContactEmail).toBe(isContactEmail);
    expect(core.contactSubmission).toBe(contactSubmission);
    expect(core.mergeContactErrors).toBe(mergeContactErrors);
    expect(core.contactFirstInvalid).toBe(contactFirstInvalid);
    expect(core.CONTACT_MESSAGES).toBe(CONTACT_MESSAGES);
  });
});

describe("contactAlign", () => {
  it("starts the heading beside a form and centres it over one", () => {
    expect(contactAlign(undefined)).toBe("start");
    expect(contactAlign("split")).toBe("start");
    expect(contactAlign("stacked")).toBe("center");
    expect(contactAlign("cards")).toBe("center");
  });

  it("keeps the alignment it is given", () => {
    expect(contactAlign("split", "center")).toBe("center");
    expect(contactAlign("cards", "start")).toBe("start");
  });
});

describe("topics", () => {
  it("submits under `topic` unless the topics name a key", () => {
    expect(contactTopicName()).toBe("topic");
    expect(contactTopicName(TOPICS)).toBe("topic");
    expect(contactTopicName({ name: "reason" })).toBe("reason");
  });

  it("starts on the first option", () => {
    expect(contactDefaultTopic(TOPICS)).toBe("sales");
    expect(contactDefaultTopic()).toBe(null);
    expect(contactDefaultTopic({ options: [] })).toBe(null);
  });

  it("falls back to the first option for a topic the list lacks", () => {
    expect(resolveContactTopic(TOPICS, "support")).toBe("support");
    expect(resolveContactTopic(TOPICS, "billing")).toBe("sales");
    expect(resolveContactTopic(TOPICS, null)).toBe("sales");
    expect(resolveContactTopic(undefined, "support")).toBe(null);
  });
});

describe("contactMethodKey", () => {
  it("is the id, or the title", () => {
    expect(contactMethodKey({ id: "mail", title: "Email" })).toBe("mail");
    expect(contactMethodKey({ title: "Email" })).toBe("Email");
  });
});

describe("contactFields", () => {
  it("drops a repeated name, and a field named as the topic is", () => {
    const fields = [{ name: "a" }, { name: "topic" }, { name: "a" }, { name: "b" }];
    expect(contactFields(fields).map((f) => f.name)).toEqual(["a", "topic", "b"]);
    expect(contactFields(fields, TOPICS).map((f) => f.name)).toEqual(["a", "b"]);
    expect(contactFields(fields, { name: "b" }).map((f) => f.name)).toEqual(["a", "topic"]);
  });
});

describe("contactInitialValues", () => {
  it("is each field's default, or an empty string", () => {
    expect(contactInitialValues(FIELDS, TOPICS)).toEqual({
      name: "",
      email: "",
      site: "",
      size: "small",
      message: "",
    });
  });

  it("is empty for no fields, and leaves the topic out", () => {
    expect(contactInitialValues([])).toEqual({});
    expect(contactInitialValues([{ name: "topic", defaultValue: "x" }], TOPICS)).toEqual({});
  });
});

describe("isContactEmail", () => {
  it.each(["a@b.co", "vinny.rossi+news@mail.example.org", "  padded@example.com  "])(
    "accepts %s",
    (value) => expect(isContactEmail(value)).toBe(true),
  );

  it.each(["", "plain", "a@b", "@b.co", "a@.co", "a@b.", "a b@c.de", "a@b..co", "a@@b.co"])(
    "rejects %j",
    (value) => expect(isContactEmail(value)).toBe(false),
  );
});

describe("validateContact", () => {
  it("asks for every required field left empty or blank", () => {
    expect(validateContact(FIELDS, { name: "   ", size: "small" })).toEqual({
      name: CONTACT_MESSAGES.required,
      email: CONTACT_MESSAGES.required,
      message: CONTACT_MESSAGES.required,
    });
  });

  it("checks an email's shape only when it holds something", () => {
    const optional = [{ name: "email", type: "email" as const }];
    expect(validateContact(optional, { email: "" })).toEqual({});
    expect(validateContact(optional, { email: "nope" })).toEqual({
      email: CONTACT_MESSAGES.email,
    });
    expect(validateContact(optional, { email: " a@b.co " })).toEqual({});
  });

  it("passes a filled form, and uses the caller's messages", () => {
    const values = { name: "Vinny", email: "vinny@example.com", message: "Hello" };
    expect(validateContact(FIELDS, values)).toEqual({});
    expect(
      validateContact(FIELDS, { ...values, name: "", email: "x" }, { required: "Needed" }),
    ).toEqual({ name: "Needed", email: CONTACT_MESSAGES.email });
    expect(validateContact(FIELDS, { ...values, email: "x" }, { email: "Bad" })).toEqual({
      email: "Bad",
    });
  });
});

describe("mergeContactErrors", () => {
  it("puts the caller's over the form's own", () => {
    expect(mergeContactErrors({ a: "own a", b: "own b" }, { b: "theirs", c: "theirs c" })).toEqual({
      a: "own a",
      b: "theirs",
      c: "theirs c",
    });
  });

  it("drops the caller's for a field changed since, and empty messages", () => {
    expect(mergeContactErrors({ a: "own a" }, { a: "theirs", b: "theirs b" }, ["a", "b"])).toEqual({
      a: "own a",
    });
    expect(mergeContactErrors({ a: "" }, { b: "" })).toEqual({});
    expect(mergeContactErrors({}, null)).toEqual({});
  });
});

describe("contactFirstInvalid", () => {
  it("is the first field in the form's order with an error", () => {
    expect(contactFirstInvalid(FIELDS, { message: "x", email: "y" })).toBe("email");
    expect(contactFirstInvalid(FIELDS, {})).toBe(null);
    expect(contactFirstInvalid(FIELDS, { other: "x" })).toBe(null);
  });
});

describe("contactSubmission", () => {
  const values = { name: "  Vinny ", email: "vinny@example.com ", message: "\nHello\n" };

  it("trims each value, fills in the missing, and adds the topic", () => {
    expect(contactSubmission(FIELDS, TOPICS, values, "support", { elapsedMs: 4200.4 })).toEqual({
      values: {
        name: "Vinny",
        email: "vinny@example.com",
        site: "",
        size: "",
        message: "Hello",
        topic: "support",
      },
      trapped: false,
      elapsedMs: 4200,
    });
  });

  it("leaves the topic out without topics, and names it as the topics do", () => {
    expect(contactSubmission(FIELDS, undefined, values, "support").values).not.toHaveProperty(
      "topic",
    );
    const named = contactSubmission(FIELDS, { ...TOPICS, name: "reason" }, values, undefined);
    expect(named.values.reason).toBe("sales");
  });

  it("reports the trap, and never a negative or a broken time", () => {
    expect(contactSubmission([], null, {}, null, { trapped: true, elapsedMs: -5 })).toEqual({
      values: {},
      trapped: true,
      elapsedMs: 0,
    });
    expect(contactSubmission([], null, {}, null, { elapsedMs: Number.NaN }).elapsedMs).toBe(0);
    expect(contactSubmission([], null, {}, null).elapsedMs).toBe(0);
  });
});
