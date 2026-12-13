import { useState, type CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import {
  CookieConsent,
  type Consent,
  type ConsentCategory,
  type ConsentSource,
  type CookieConsentProps,
} from "@ui-organized/react-blocks";

const categories: ConsentCategory[] = [
  {
    id: "necessary",
    label: "Necessary",
    description: "Keep you signed in and remember this choice. The site can't work without them.",
    required: true,
  },
  {
    id: "analytics",
    label: "Analytics",
    description: "Count visits and show us which pages are read, with no names attached.",
  },
  {
    id: "marketing",
    label: "Marketing",
    description: "Let other sites show you our announcements.",
  },
];

const message = (
  <>
    We use cookies to keep the site working and, if you agree, to see how it is used. Read the{" "}
    <a href="#cookie-policy">cookie policy</a>.
  </>
);

const copy = {
  message,
  categories,
  acceptLabel: "Accept all",
  rejectLabel: "Reject all",
  customizeLabel: "Customize",
  saveLabel: "Save choices",
  preferencesTitle: "Cookie preferences",
} satisfies Partial<CookieConsentProps>;

/**
 * The page's own CSS, which the block leaves to the page: pinned to the foot
 * of the window. In these stories the "window" is the frame around it, so the
 * banner is `absolute` here where a page would write `fixed`.
 */
const pinned: CSSProperties = {
  position: "absolute",
  insetInline: "var(--spacing-space-04)",
  insetBlockEnd: "var(--spacing-space-04)",
  zIndex: 1,
};

const frame: CSSProperties = {
  position: "relative",
  minBlockSize: 420,
  padding: "var(--spacing-space-08)",
  background: "var(--color-surface-secondary)",
};

/**
 * A page that remembers the choice, the way a caller would in a cookie of its
 * own: the block closes itself after a save, and "Cookie settings" brings it
 * back with the switches as they were saved.
 */
function Page(props: Partial<CookieConsentProps> & { testId: string }) {
  const { testId, ...rest } = props;
  const [open, setOpen] = useState(true);
  const [saved, setSaved] = useState<{ consent: Consent; source: ConsentSource } | null>(null);
  const banner = rest.variant !== "dialog";
  return (
    // The dialog centres on the window, so its page is as tall as one.
    <div
      style={banner ? frame : { ...frame, minBlockSize: "100vh", boxSizing: "border-box" }}
      data-testid={`${testId}-page`}
    >
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 12 }}>
        <p
          className="text-default-body-medium"
          style={{ margin: 0 }}
          data-testid={`${testId}-saved`}
        >
          {saved
            ? `Saved with ${saved.source}: ${categories
                .filter((category) => saved.consent[category.id])
                .map((category) => category.label)
                .join(", ")}`
            : "No choice saved yet."}
        </p>
        <Button intent="secondary" size="sm" onClick={() => setOpen(true)}>
          Cookie settings
        </Button>
      </div>
      <CookieConsent
        data-testid={testId}
        {...copy}
        {...rest}
        style={banner ? pinned : undefined}
        open={open}
        onOpenChange={setOpen}
        onConsentSave={(consent, source) => setSaved({ consent, source })}
      />
    </div>
  );
}

const meta: Meta<typeof CookieConsent> = {
  title: "Components/Blocks/CookieConsent",
  component: CookieConsent,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    // The Dialog story renders open; see `containOverlays` in apps/marketing/src/docs/registry.ts.
    containOverlays: true,
    docs: {
      description: {
        component:
          "Asks a visitor which cookies a site may set, in a strip over the page or a dialog.",
      },
    },
  },
  argTypes: {
    variant: { control: "inline-radio", options: ["banner", "dialog"] },
  },
};

export default meta;
type Story = StoryObj<typeof CookieConsent>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    variant: "banner",
    title: "Cookies",
    ...copy,
  },
  render: (args) => (
    <div style={{ padding: "var(--spacing-space-08)" }}>
      <CookieConsent {...args} />
    </div>
  ),
};

/**
 * A strip pinned to the foot of the page, which stays usable behind it. Reject
 * and accept are the same button; customize opens the switches in a dialog.
 */
export const Default: Story = {
  render: () => <Page testId="consent-banner" />,
  parameters: {
    docs: {
      source: {
        code: `<CookieConsent
  // Where it sits is the page's CSS.
  style={{ position: "fixed", insetInline: 16, insetBlockEnd: 16, zIndex: 50 }}
  message={<>We use cookies to keep the site working. Read the <a href="/cookies">cookie policy</a>.</>}
  categories={[
    { id: "necessary", label: "Necessary", description: "The site can't work without them.", required: true },
    { id: "analytics", label: "Analytics", description: "Count visits, with no names attached." },
  ]}
  rejectLabel="Reject all"
  acceptLabel="Accept all"
  customizeLabel="Customize"
  saveLabel="Save choices"
  preferencesTitle="Cookie preferences"
  onConsentSave={(consent, source) => storeConsent(consent)}
/>`,
      },
    },
  },
};

/** With a title over the message. */
export const Titled: Story = {
  render: () => <Page testId="consent-titled" title="Your privacy" />,
};

/** Nothing optional to choose: no customize button, only the two answers. */
export const RequiredOnly: Story = {
  render: () => (
    <Page
      testId="consent-required"
      categories={[categories[0]!]}
      message={
        <>
          We only use the cookies the site needs to work. Read the{" "}
          <a href="#cookie-policy">cookie policy</a>.
        </>
      }
      rejectLabel="Decline"
      acceptLabel="OK"
    />
  ),
};

/**
 * A modal dialog with the switches in it. Escape and a click outside don't
 * close it: a visitor has to choose.
 */
export const Dialog: Story = {
  render: () => <Page testId="consent-dialog" variant="dialog" title="Your privacy" />,
};
