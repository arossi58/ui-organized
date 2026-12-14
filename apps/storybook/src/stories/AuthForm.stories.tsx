import { useEffect, useRef, useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Button } from "@ui-organized/react";
import { AuthForm, type AuthFormProps } from "@ui-organized/react-blocks";
import { UIOrganizedLogo } from "../brand";
import { drawnPicture } from "../galleryImages";

type Status = NonNullable<AuthFormProps["status"]>;
type Strength = NonNullable<AuthFormProps["passwordStrength"]>;

const LABELS = {
  name: "Full name",
  email: "Email",
  password: "Password",
  confirm: "Confirm password",
  code: "Verification code",
};

const logo = <UIOrganizedLogo size={40} />;

const terms = (
  <p>
    By creating an account you agree to the <a href="#terms">terms of use</a>.
  </p>
);

/** The caller's own buttons for other ways in. The block draws none itself. */
const providers = (
  <>
    <Button intent="secondary">Continue with single sign-on</Button>
    <Button intent="secondary">Continue with a passkey</Button>
  </>
);

const media = (
  <img
    src={drawnPicture("coast", 960, 1200)}
    alt="A coast under a pale sky"
    width={960}
    height={1200}
  />
);

/**
 * What a caller does with a submission, played by a timer: `submitting` for a
 * moment, then `success`, or `error` when the email asks for one. A real page
 * sends the values here.
 */
function useSending(): [Status, AuthFormProps["onAuthSubmit"]] {
  const [status, setStatus] = useState<Status>("idle");
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  return [
    status,
    (submission) => {
      setStatus("submitting");
      const fails =
        /fail/i.test(submission.values.email ?? "") || submission.values.code === "000000";
      timer.current = setTimeout(() => setStatus(fails ? "error" : "success"), 600);
    },
  ];
}

/** An AuthForm whose submissions are "sent" by `useSending`. */
function Sending(props: AuthFormProps) {
  const [status, send] = useSending();
  return <AuthForm status={status} onAuthSubmit={send} {...props} />;
}

/**
 * A caller's own check of a password, at its simplest: longer is stronger. A
 * real page uses its own rules, or a library made for the job.
 */
function strengthOf(password: string): Strength | undefined {
  if (password === "") return undefined;
  const score = Math.min(4, Math.floor(password.length / 3)) as Strength["score"];
  return { score, label: ["Very weak", "Weak", "Fair", "Good", "Strong"][score]! };
}

/** A sign-up form that judges the password as it is typed. */
function SigningUp(props: Partial<AuthFormProps>) {
  const [password, setPassword] = useState("");
  return (
    <Sending
      mode="sign-up"
      title="Create your account"
      description="Start with a free workspace. No card needed."
      logo={logo}
      labels={LABELS}
      passwordStrength={strengthOf(password)}
      onValuesChange={(values) => setPassword(values.password ?? "")}
      submitLabel="Create account"
      successMessage="Your account is ready. Check your email to confirm your address."
      errorMessage="We could not create the account. Please try again in a minute."
      terms={terms}
      footerLink={{
        text: "Already have an account?",
        link: { label: "Sign in", href: "#sign-in" },
      }}
      {...(props as object)}
    />
  );
}

const SIGN_IN = {
  mode: "sign-in",
  title: "Sign in to your account",
  description: "Welcome back. Enter your details to continue.",
  labels: LABELS,
  remember: { label: "Keep me signed in" },
  fieldLink: { label: "Forgot password?", href: "#forgot" },
  footerLink: { text: "New here?", link: { label: "Create an account", href: "#sign-up" } },
  submitLabel: "Sign in",
  successMessage: "You are signed in. Taking you to your workspace.",
  errorMessage: "That email and password do not match an account.",
} satisfies AuthFormProps;

const meta: Meta<typeof AuthForm> = {
  title: "Components/App Blocks/AuthForm",
  component: AuthForm,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "A sign-in, sign-up, password reset or one-time code form that validates itself and reports what was entered.",
      },
    },
  },
  argTypes: {
    mode: {
      control: "select",
      options: ["sign-in", "sign-up", "forgot-password", "reset-password", "verify"],
    },
    layout: { control: "inline-radio", options: ["centered", "split"] },
    status: { control: "inline-radio", options: ["idle", "submitting", "error", "success"] },
    mediaPosition: { control: "inline-radio", options: ["start", "end"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
  },
};

export default meta;
type Story = StoryObj<typeof AuthForm>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    ...SIGN_IN,
    layout: "centered",
    status: "idle",
    tone: "subtle",
    padding: "lg",
    width: "full",
    fill: false,
    logo,
  },
};

/** Signing in: an email and a password, a box to stay signed in, and the ways on from here. Submit it to see it validate and send. */
export const Default: Story = {
  render: () => (
    <Sending data-testid="auth-sign-in" tone="subtle" padding="lg" logo={logo} {...SIGN_IN} />
  ),
};

/** Signing up. The meter under the password is the caller's own judgement of it, handed in as it is typed. */
export const SignUp: Story = {
  render: () => <SigningUp data-testid="auth-sign-up" tone="subtle" padding="lg" />,
};

/** Signing in another way: the caller's own buttons under a divider. */
export const WithProviders: Story = {
  render: () => (
    <Sending
      data-testid="auth-providers"
      tone="subtle"
      padding="lg"
      logo={logo}
      {...SIGN_IN}
      providers={providers}
      providersLabel="or"
    />
  ),
};

/** Asking for a reset link: one field. */
export const ForgotPassword: Story = {
  render: () => (
    <Sending
      data-testid="auth-forgot"
      tone="subtle"
      padding="lg"
      mode="forgot-password"
      title="Reset your password"
      description="Enter the email you signed up with, and we will send you a link."
      labels={LABELS}
      submitLabel="Send reset link"
      successMessage="If that address has an account, a reset link is on its way."
      errorMessage="We could not send the link. Please try again in a minute."
      footerLink={{ link: { label: "Back to sign in", href: "#sign-in" } }}
    />
  ),
};

/** Setting a new password: the second field must repeat the first. */
export const ResetPassword: Story = {
  render: () => (
    <Sending
      data-testid="auth-reset"
      tone="subtle"
      padding="lg"
      mode="reset-password"
      title="Choose a new password"
      fields={[
        {
          name: "password",
          label: "New password",
          type: "password",
          required: true,
          minLength: 8,
          autoComplete: "new-password",
          description: "Use 8 or more characters.",
        },
        {
          name: "confirm",
          label: "Confirm password",
          type: "password",
          required: true,
          autoComplete: "new-password",
        },
      ]}
      submitLabel="Save password"
      successMessage="Your password is changed. You can sign in with it now."
      errorMessage="We could not change the password. Please try again in a minute."
    />
  ),
};

/** A one-time code. The form submits itself when the last box is filled; the code 000000 fails. */
export const Verify: Story = {
  render: () => (
    <Sending
      data-testid="auth-verify"
      tone="subtle"
      padding="lg"
      mode="verify"
      title="Check your email"
      description="We sent a six-digit code to rowan@example.com."
      labels={LABELS}
      submitLabel="Verify"
      successMessage="Your address is confirmed."
      errorMessage="That code is not right. Check it and try again."
      resend={{
        label: "Send a new code",
        onResend: () => {},
        note: "It can take a minute to arrive.",
      }}
      footerLink={{ link: { label: "Use a different email", href: "#sign-up" } }}
    />
  ),
};

/** `split`: the form beside a media panel from the `md` breakpoint. Narrower, the media is not drawn. */
export const Split: Story = {
  render: () => (
    <Sending
      data-testid="auth-split"
      layout="split"
      padding="md"
      width="lg"
      logo={logo}
      {...SIGN_IN}
      media={media}
    />
  ),
};

/** `split` with the media at the start, and a sign-up form beside it. */
export const SplitMediaStart: Story = {
  render: () => (
    <SigningUp
      data-testid="auth-split-start"
      layout="split"
      mediaPosition="start"
      padding="md"
      width="lg"
      media={media}
    />
  ),
};

/** What a failed request looks like: the error Alert, a server's error under its field, and what was typed kept. */
export const Failed: Story = {
  render: () => (
    <AuthForm
      data-testid="auth-failed"
      tone="subtle"
      padding="lg"
      {...SIGN_IN}
      defaultValues={{ email: "rowan@example" }}
      status="error"
      errors={{ email: "Enter the whole address, such as rowan@example.com." }}
    />
  ),
};

/** After a success: the message in place of the form, and the way on under it. */
export const Succeeded: Story = {
  render: () => (
    <AuthForm
      data-testid="auth-succeeded"
      tone="subtle"
      padding="lg"
      mode="forgot-password"
      title="Reset your password"
      labels={LABELS}
      submitLabel="Send reset link"
      status="success"
      successMessage="If that address has an account, a reset link is on its way."
      footerLink={{ link: { label: "Back to sign in", href: "#sign-in" } }}
    />
  ),
};

/** An inverse band: the card, its fields and its links follow the section's tone. */
export const Inverse: Story = {
  render: () => (
    <Sending
      data-testid="auth-inverse"
      tone="inverse"
      padding="lg"
      logo={logo}
      {...SIGN_IN}
      providers={providers}
      providersLabel="or"
    />
  ),
};

/** `fill`: the section is as tall as the window, with the card in its middle, for a page that is only this form. */
export const Fill: Story = {
  render: () => <Sending data-testid="auth-fill" tone="subtle" fill logo={logo} {...SIGN_IN} />,
};
