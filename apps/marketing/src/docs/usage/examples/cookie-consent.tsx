import { CookieConsent, type CookieConsentProps } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// Each example stays open whatever is pressed (`open` with nothing listening):
// a saved example would close itself and leave the card empty.

const necessary = {
  id: "necessary",
  label: "Necessary",
  description: "Keep you signed in. The site can't work without them.",
  required: true,
};

const shared = {
  open: true,
  message: "We use cookies to keep the site working and to see how it is used.",
  acceptLabel: "Accept all",
  rejectLabel: "Reject all",
  saveLabel: "Save choices",
} satisfies Partial<CookieConsentProps>;

export const cookieConsentExamples: UsageExampleSet = {
  "plain-labels": {
    layout: "padded",
    Do: () => <CookieConsent {...shared} categories={[necessary]} />,
    // Agreeing is named plainly; refusing is dressed up as putting it off.
    Dont: () => (
      <CookieConsent
        {...shared}
        categories={[necessary]}
        rejectLabel="Maybe later"
        acceptLabel="Accept all"
      />
    ),
  },

  // One optional category and a one-line message: the dialog has to fit the
  // card, buttons and all.
  "describe-categories": {
    layout: "centered",
    containOverlays: true,
    Do: () => (
      <CookieConsent
        {...shared}
        variant="dialog"
        title="Your privacy"
        message="Choose which cookies we may set."
        categories={[
          {
            id: "analytics",
            label: "Analytics",
            description: "Count visits, with no names attached.",
          },
        ]}
      />
    ),
    // A name and nothing to say what agreeing to it means.
    Dont: () => (
      <CookieConsent
        {...shared}
        variant="dialog"
        title="Your privacy"
        message="Choose which cookies we may set."
        categories={[{ id: "analytics", label: "Analytics" }]}
      />
    ),
  },
};
