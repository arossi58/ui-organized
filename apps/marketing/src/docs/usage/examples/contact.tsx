import { Contact, type ContactField, type ContactMethod } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const reply: ContactField[] = [
  { name: "email", label: "Email", type: "email", required: true },
  { name: "message", label: "Message", type: "textarea", required: true },
];

/** Everything someone might one day want to know, asked up front. */
const everything: ContactField[] = [
  { name: "first", label: "First name", required: true },
  { name: "last", label: "Last name", required: true },
  { name: "email", label: "Email", type: "email", required: true },
  { name: "phone", label: "Phone", type: "tel", required: true },
  { name: "role", label: "Job title", required: true },
  { name: "found", label: "How did you hear about us?", required: true },
  { name: "message", label: "Message", type: "textarea", required: true },
];

const methods: ContactMethod[] = [
  {
    icon: "mail",
    title: "Email",
    description: "We reply within one working day.",
    action: { label: "hello@uiorganized.com", href: "mailto:hello@uiorganized.com" },
  },
  {
    icon: "phone",
    title: "Phone",
    description: "Weekdays, 9 to 5.",
    action: { label: "+1 (555) 010-0199", href: "tel:+15550100199" },
  },
];

export const contactExamples: UsageExampleSet = {
  fields: {
    layout: "fullscreen",
    Do: () => (
      <Contact
        padding="sm"
        headingLevel={3}
        title="Write to us"
        fields={reply}
        submitLabel="Send message"
      />
    ),
    // Seven required fields before a reader can ask one question.
    Dont: () => (
      <Contact
        padding="sm"
        headingLevel={3}
        title="Write to us"
        fields={everything}
        submitLabel="Send message"
      />
    ),
  },

  methods: {
    layout: "fullscreen",
    Do: () => (
      <Contact padding="sm" headingLevel={3} title="Get in touch" fields={[]} methods={methods} />
    ),
    // Bare addresses: nothing says which is quick, or when anyone answers.
    Dont: () => (
      <Contact
        padding="sm"
        headingLevel={3}
        title="Get in touch"
        fields={[]}
        methods={methods.map(({ description: _description, ...method }) => method)}
      />
    ),
  },

  result: {
    layout: "fullscreen",
    Do: () => (
      <Contact
        padding="sm"
        headingLevel={3}
        title="Write to us"
        fields={reply}
        status="success"
        successTitle="Message sent"
        successMessage="We will reply within one working day."
        submitLabel="Send message"
      />
    ),
    // The form is empty again, and nothing says why.
    Dont: () => (
      <Contact
        padding="sm"
        headingLevel={3}
        title="Write to us"
        fields={reply}
        status="success"
        submitLabel="Send message"
      />
    ),
  },
};
