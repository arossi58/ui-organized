import { AuthForm, type AuthField, type AuthFormProps } from "@ui-organized/react-blocks";
import type { UsageExampleSet } from "./types";

// The docs page already has its own h1 and h2s, so each example's title is an h3.

const shared = {
  padding: "sm",
  headingLevel: 3,
} satisfies Partial<AuthFormProps>;

const labels = {
  name: "Full name",
  email: "Email",
  password: "Password",
  confirm: "Confirm password",
};

/** Everything a team might one day like to know, asked before there is an account. */
const everything: AuthField[] = [
  { name: "name", label: "Full name", required: true, autoComplete: "name" },
  { name: "email", label: "Email", type: "email", required: true, autoComplete: "email" },
  { name: "again", label: "Confirm email", type: "email", required: true },
  { name: "phone", label: "Phone", required: true, autoComplete: "tel" },
  { name: "role", label: "Job title", required: true },
  { name: "team", label: "Team size", required: true },
  {
    name: "password",
    label: "Password",
    type: "password",
    required: true,
    autoComplete: "new-password",
  },
  {
    name: "confirm",
    label: "Confirm password",
    type: "password",
    required: true,
    autoComplete: "new-password",
  },
];

export const authFormExamples: UsageExampleSet = {
  fields: {
    layout: "fullscreen",
    Do: () => (
      <AuthForm
        {...shared}
        mode="sign-up"
        title="Create your account"
        labels={labels}
        submitLabel="Create account"
      />
    ),
    // Eight required fields before there is an account to attach them to.
    Dont: () => (
      <AuthForm
        {...shared}
        mode="sign-up"
        title="Create your account"
        fields={everything}
        submitLabel="Create account"
      />
    ),
  },

  labels: {
    layout: "fullscreen",
    Do: () => (
      <AuthForm
        {...shared}
        mode="reset-password"
        title="Choose a new password"
        description="You will use it the next time you sign in."
        labels={{ password: "New password", confirm: "Confirm new password" }}
        submitLabel="Save password"
      />
    ),
    // The page for a new password, under the words for signing in.
    Dont: () => (
      <AuthForm
        {...shared}
        mode="reset-password"
        title="Welcome back"
        labels={{ password: "Password", confirm: "Password" }}
        submitLabel="Submit"
      />
    ),
  },
};
