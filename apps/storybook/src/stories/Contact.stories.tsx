import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import {
  Contact,
  ContactDialog,
  type ContactDialogProps,
  type ContactField,
  type ContactMethod,
  type ContactProps,
  type ContactTopics,
} from "@ui-organized/react-blocks";
import { drawnPicture } from "../galleryImages";

type Status = NonNullable<ContactProps["status"]>;

const FIELDS: ContactField[] = [
  { name: "name", label: "Name", required: true, width: "half", autoComplete: "name" },
  {
    name: "email",
    label: "Email",
    type: "email",
    required: true,
    width: "half",
    autoComplete: "email",
  },
  {
    name: "team",
    label: "Team size",
    type: "select",
    placeholder: "Choose a size",
    options: [
      { value: "solo", label: "Just me" },
      { value: "small", label: "2 to 20" },
      { value: "large", label: "More than 20" },
    ],
  },
  {
    name: "message",
    label: "Message",
    type: "textarea",
    required: true,
    placeholder: "What would you like to know?",
    description: "A few lines are plenty.",
  },
];

const SHORT_FIELDS: ContactField[] = [FIELDS[0]!, FIELDS[1]!, FIELDS[3]!];

const TOPICS: ContactTopics = {
  label: "What is this about?",
  options: [
    { value: "sales", label: "Sales" },
    { value: "support", label: "Support" },
    { value: "other", label: "Other" },
  ],
};

// Every icon named below is registered by both Storybook and the docs site.
const METHODS: ContactMethod[] = [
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
  {
    icon: "life-buoy",
    title: "Help centre",
    description: "Guides for the questions we hear most.",
    action: { label: "Browse the guides", href: "#guides" },
  },
];

const media = (
  <img
    src={drawnPicture("coast", 960, 540)}
    alt="A coast under a pale sky"
    width={960}
    height={540}
  />
);

const note = (
  <p>
    We use your details to reply, and for nothing else. Read the <a href="#privacy">privacy note</a>
    .
  </p>
);

/**
 * What a caller does with a submission, played by a timer: `submitting` for a
 * moment, then `success`, or `error` when the message asks for one. A real page
 * sends the values here.
 */
function useSending(): [Status, ContactProps["onContactSubmit"]] {
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  return [
    status,
    (submission) => {
      setStatus("submitting");
      timer.current = setTimeout(
        () => setStatus(/fail/i.test(submission.values.message ?? "") ? "error" : "success"),
        600,
      );
    },
  ];
}

const RESULT = {
  successTitle: "Message sent",
  successMessage: "Thanks for writing. We will reply within one working day.",
  errorTitle: "Your message was not sent",
  errorMessage: "Something went wrong on our side. Please try again in a minute.",
} satisfies Partial<ContactProps>;

/** A Contact whose submissions are "sent" by `useSending`. */
function Sending(props: ContactProps) {
  const [status, send] = useSending();
  return <Contact {...RESULT} status={status} onContactSubmit={send} {...props} />;
}

function SendingDialog(props: ContactDialogProps) {
  const [status, send] = useSending();
  return <ContactDialog {...RESULT} status={status} onContactSubmit={send} {...props} />;
}

const meta: Meta<typeof Contact> = {
  title: "Components/Blocks/Contact",
  component: Contact,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A contact form that validates itself, with the other ways to get in touch, in a section or a dialog.",
      },
    },
  },
  argTypes: {
    layout: { control: "inline-radio", options: ["split", "stacked", "cards"] },
    align: { control: "inline-radio", options: ["start", "center"] },
    status: { control: "inline-radio", options: ["idle", "submitting", "success", "error"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof Contact>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    layout: "split",
    status: "idle",
    tone: "default",
    padding: "md",
    width: "lg",
    eyebrow: "Contact",
    title: "Talk to the team",
    description: "Tell us what you are building, and we will point you the right way.",
    fields: FIELDS,
    topics: TOPICS,
    methods: METHODS,
    submitLabel: "Send message",
    note,
    ...RESULT,
  },
};

/** The heading and the ways to get in touch beside the form. Submit it to see it validate and send. */
export const Default: Story = {
  render: () => (
    <Sending
      data-testid="contact"
      eyebrow="Contact"
      title="Talk to the team"
      description="Tell us what you are building, and we will point you the right way."
      fields={FIELDS}
      topics={TOPICS}
      methods={METHODS}
      honeypot="company_site"
      submitLabel="Send message"
      note={note}
    />
  ),
};

/** `split` with a picture under the methods, and no topics. */
export const WithMedia: Story = {
  render: () => (
    <Sending
      data-testid="contact-media"
      tone="subtle"
      title="Come and say hello"
      description="Or write first, and we will have the kettle on."
      fields={SHORT_FIELDS}
      methods={METHODS.slice(0, 2)}
      media={media}
      submitLabel="Send message"
    />
  ),
};

/** One centred column: the heading, the form, then the methods in a row under it. */
export const Stacked: Story = {
  render: () => (
    <Sending
      data-testid="contact-stacked"
      layout="stacked"
      title="Send us a note"
      description="We read every one."
      fields={SHORT_FIELDS}
      methods={METHODS.slice(0, 2)}
      submitLabel="Send message"
      note={note}
    />
  ),
};

/** The methods as a row of cards over the form. */
export const Cards: Story = {
  render: () => (
    <Sending
      data-testid="contact-cards"
      layout="cards"
      tone="subtle"
      eyebrow="Contact"
      title="Pick the quickest way"
      fields={SHORT_FIELDS}
      methods={METHODS}
      submitLabel="Send message"
    />
  ),
};

/** `cards` with no fields is no form at all: the ways to get in touch, and nothing to fill in. */
export const MethodsOnly: Story = {
  render: () => (
    <Contact
      data-testid="contact-methods"
      layout="cards"
      title="Get in touch"
      description="Whichever suits you."
      fields={[]}
      methods={METHODS}
    />
  ),
};

/** What a failed send looks like: the error Alert, a server's error under its field, and what was typed kept. */
export const Failed: Story = {
  render: () => (
    <Contact
      data-testid="contact-failed"
      title="Talk to the team"
      fields={[
        { ...FIELDS[0]!, defaultValue: "Rowan Hale" },
        { ...FIELDS[1]!, defaultValue: "rowan@example" },
        { ...FIELDS[3]!, defaultValue: "Could you tell me more about the team plan?" },
      ]}
      methods={METHODS.slice(0, 2)}
      status="error"
      {...RESULT}
      errors={{ email: "We could not reach that address. Check it and try again." }}
      submitLabel="Send message"
    />
  ),
};

/** After a send: the success Alert over a form that has gone back to empty. */
export const Sent: Story = {
  render: () => (
    <Contact
      data-testid="contact-sent"
      layout="stacked"
      title="Send us a note"
      fields={SHORT_FIELDS}
      status="success"
      {...RESULT}
      submitLabel="Send message"
    />
  ),
};

/** An inverse band: the fields, the topics, the icons and the links follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Sending
      data-testid="contact-inverse"
      tone="inverse"
      title="Talk to the team"
      description="Tell us what you are building."
      fields={SHORT_FIELDS}
      topics={TOPICS}
      methods={METHODS.slice(0, 2)}
      submitLabel="Send message"
    />
  ),
};

/**
 * `ContactDialog`: the same form behind a button. It stays open after a send,
 * until the caller closes it. There is no story of it open: the docs draw every
 * story at once, and one that opened on load would take the page's focus.
 */
export const InDialog: Story = {
  render: () => (
    <div style={{ padding: "2rem" }}>
      <SendingDialog
        trigger={<Button intent="secondary">Contact sales</Button>}
        title="Contact sales"
        description="Tell us about your team, and we will be in touch."
        fields={FIELDS}
        topics={TOPICS}
        submitLabel="Send message"
        note={note}
      />
    </div>
  ),
};
