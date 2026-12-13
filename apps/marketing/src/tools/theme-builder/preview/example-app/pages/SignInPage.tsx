import { useEffect, useRef, useState } from "react";
import { Button, Icon, useToastManager } from "@ui-organized/react";
import { AuthForm, type AuthFormProps } from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import { COMPANY } from "../data";
import { asButton } from "./SiteChrome";
import styles from "./SignInPage.module.css";

/**
 * Mossway's way in: one AuthForm that is, in turn, every form an account
 * needs. Its links swap the form on this page instead of going anywhere:
 *
 *   sign in → forgot password → verify (a code) → reset password → sign in
 *   sign in ⇄ sign up
 *
 * Nobody is signed in and nothing is sent. A timer stands in for the request,
 * and two inputs are turned down so the error state can be seen:
 *
 *   - signing in with the password `password` fails ("doesn't match");
 *   - the code `000000` fails ("not the code we sent").
 *
 * Everything else succeeds.
 */

type Mode = AuthFormProps["mode"];
type Status = NonNullable<AuthFormProps["status"]>;
type Strength = NonNullable<AuthFormProps["passwordStrength"]>;

const REQUEST_MS = 800;
const REFUSED_PASSWORD = "password";
const REFUSED_CODE = "000000";

const LABELS = {
  name: "Full name",
  email: "Work email",
  password: "Password",
  confirm: "Confirm password",
  code: "6-digit code",
};

const STRENGTH_WORDS = ["Too short", "Weak", "Fair", "Good", "Strong"] as const;

/**
 * The page's own judgement of a password, which the block only draws: length
 * first, then the mix of characters, less a point for a word anyone would try.
 */
function strengthOf(password: string): Strength | undefined {
  if (password === "") return undefined;
  if (password.length < 8) return { score: 0, label: STRENGTH_WORDS[0] };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  let score = password.length >= 12 ? 2 : 1;
  if (kinds >= 3) score += 1;
  if (password.length >= 16 && kinds >= 2) score += 1;
  if (/(.)\1{2,}/.test(password) || /password|mossway|1234|qwerty/i.test(password)) score -= 1;
  const held = Math.max(1, Math.min(4, score)) as Strength["score"];
  return { score: held, label: STRENGTH_WORDS[held] };
}

function Logo() {
  const icon = useAppIcon();
  return (
    <span className={styles.logo}>
      <span className={styles.logoMark} aria-hidden="true">
        <Icon name={icon("leaf")} size={20} />
      </span>
      <span className={styles.logoText}>{COMPANY.name}</span>
    </span>
  );
}

/**
 * The panel beside the form: a Pod on a counter under its light, drawn here in
 * the theme's own colours, so it asks the network for nothing.
 */
function Picture({ line }: { line: string }) {
  return (
    <figure className={styles.picture}>
      <svg
        className={styles.art}
        viewBox="0 0 480 600"
        preserveAspectRatio="xMidYMid slice"
        role="img"
        aria-label="A Mossway Pod on a kitchen counter, with herbs growing under its light"
      >
        <rect className={styles.artWall} width="480" height="600" />
        <circle className={styles.artGlow} cx="240" cy="210" r="170" />
        {/* The light's arm and lamp. */}
        <path className={styles.artArm} d="M352 470 V150 q0 -30 -30 -30 H170" />
        <rect className={styles.artLamp} x="130" y="112" width="180" height="18" rx="9" />
        <path className={styles.artBeam} d="M140 130 L96 400 H344 L300 130Z" />
        {/* Three plants. */}
        {[150, 220, 290].map((x, i) => (
          <g key={x} className={styles.artPlant}>
            <path d={`M${x} 400 v-${70 + i * 18}`} />
            <path
              d={`M${x} ${350 - i * 18} q-34 -8 -38 -42 q32 4 38 42z M${x} ${372 - i * 18} q34 -8 38 -42 q-32 4 -38 42z`}
            />
            <path
              d={`M${x} ${330 - i * 18} q-22 -14 -18 -40 q22 12 18 40z M${x} ${330 - i * 18} q22 -14 18 -40 q-22 12 -18 40z`}
            />
          </g>
        ))}
        {/* The Pod and the counter. */}
        <rect className={styles.artPod} x="84" y="400" width="296" height="72" rx="22" />
        <rect className={styles.artCounter} y="470" width="480" height="130" />
      </svg>
      <figcaption className={styles.caption}>{line}</figcaption>
    </figure>
  );
}

export function SignInPage() {
  const toast = useToastManager();
  const go = useBuilderStore((s) => s.setActiveExample);
  const rootRef = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("sign-in");
  const [status, setStatus] = useState<Status>("idle");
  // What the form in view was reached with, for its own words.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // A link here swaps the form instead of loading a page, so nothing moves
  // focus for us: put it in the new form's first field, as a new page's
  // autofocus would. Not on the first render, which is a navigation.
  const moved = useRef(false);
  useEffect(() => {
    if (!moved.current) return;
    rootRef.current
      ?.querySelector<HTMLElement>("form .field__control, form .pin-input__cell, form input")
      ?.focus();
  }, [mode]);

  const show = (next: Mode) => {
    window.clearTimeout(timer.current);
    moved.current = true;
    setPassword("");
    setStatus("idle");
    setMode(next);
  };

  const link = (label: string, to: Mode) => ({ label, onClick: () => show(to) });

  const submit: AuthFormProps["onAuthSubmit"] = ({ mode: sent, values }) => {
    setStatus("submitting");
    timer.current = window.setTimeout(() => {
      if (sent === "sign-in" && values.password === REFUSED_PASSWORD) return setStatus("error");
      if (sent === "verify" && values.code === REFUSED_CODE) return setStatus("error");
      if (values.email) setEmail(values.email);
      // Two of the forms lead straight to the next one.
      if (sent === "forgot-password") return show("verify");
      if (sent === "verify") return show("reset-password");
      setStatus("success");
    }, REQUEST_MS);
  };

  const shared = {
    logo: <Logo />,
    labels: LABELS,
    status,
    onAuthSubmit: submit,
    renderLink: asButton,
    tone: "subtle",
    padding: "lg",
    className: styles.form,
  } as const;

  const providers = (
    <>
      <Button
        intent="secondary"
        onClick={() =>
          toast.add({
            title: "Single sign-on isn't set up",
            description: "A workspace owner can turn it on under Security.",
          })
        }
      >
        Continue with single sign-on
      </Button>
      <Button
        intent="secondary"
        onClick={() =>
          toast.add({
            title: "No passkey on this device",
            description: "Sign in once with your password, then add one under Security.",
          })
        }
      >
        Continue with a passkey
      </Button>
    </>
  );

  // Each mode is its own element below, so a change of mode mounts a new
  // form: nothing typed in one carries to the next.
  return (
    <div ref={rootRef} className={styles.root}>
      {mode === "sign-in" && (
        <AuthForm
          {...shared}
          mode="sign-in"
          layout="split"
          media={<Picture line="Basil in December. 3,412 gardens are growing right now." />}
          title="Sign in to Mossway"
          description="Welcome back. Your gardens are where you left them."
          defaultValues={{ email }}
          remember={{ label: "Keep me signed in on this device" }}
          fieldLink={link("Forgot password?", "forgot-password")}
          footerLink={{ text: "New to Mossway?", link: link("Create an account", "sign-up") }}
          providers={providers}
          providersLabel="or"
          submitLabel="Sign in"
          errorMessage="That email and password don't match an account. Check them and try again."
          successMessage={
            <span className={styles.result}>
              You're signed in{email ? ` as ${email}` : ""}.
              <Button intent="secondary" size="sm" onClick={() => go("overview")}>
                Open the workspace
              </Button>
            </span>
          }
        />
      )}

      {mode === "sign-up" && (
        <AuthForm
          {...shared}
          mode="sign-up"
          layout="split"
          mediaPosition="start"
          media={
            <Picture line="Set up a Pod in ten minutes. The first harvest takes about three weeks." />
          }
          title="Create your account"
          description="One account for the app, the store and every Pod you own."
          passwordStrength={strengthOf(password)}
          onValuesChange={(values) => setPassword(values.password ?? "")}
          submitLabel="Create account"
          terms={
            <p>
              By creating an account you agree to Mossway's terms and to the way we look after your
              data.
            </p>
          }
          footerLink={{ text: "Already have an account?", link: link("Sign in", "sign-in") }}
          errorMessage="We couldn't create the account. Try again in a minute."
          successMessage={`Your account is ready. We sent a link to ${email || "your email"} to confirm the address.`}
        />
      )}

      {mode === "forgot-password" && (
        <AuthForm
          {...shared}
          mode="forgot-password"
          title="Reset your password"
          description="Enter the email you sign in with and we'll send you a six-digit code."
          defaultValues={{ email }}
          submitLabel="Send the code"
          footerLink={{ link: link("Back to sign in", "sign-in") }}
          errorMessage="We couldn't send the code. Try again in a minute."
        />
      )}

      {mode === "verify" && (
        <AuthForm
          {...shared}
          mode="verify"
          title="Check your email"
          description={`We sent a six-digit code to ${email || "your email"}. It lasts ten minutes.`}
          submitLabel="Verify"
          resend={{
            label: "Send a new code",
            note: "It can take a minute to arrive.",
            onResend: () =>
              toast.add({ title: "New code sent", description: `Check ${email || "your email"}.` }),
          }}
          footerLink={{ link: link("Use a different email", "forgot-password") }}
          errorMessage="That isn't the code we sent. Check it and try again."
        />
      )}

      {mode === "reset-password" && (
        <AuthForm
          {...shared}
          // These fields carry their own labels. The shared `labels` would
          // replace them ("New password" would read "Password"), so not here.
          labels={undefined}
          mode="reset-password"
          title="Choose a new password"
          description="You'll be signed out on your other devices."
          fields={[
            {
              name: "password",
              label: "New password",
              type: "password",
              required: true,
              minLength: 8,
              autoComplete: "new-password",
              description: "Use 8 or more characters. A short sentence is easy to remember.",
              strength: true,
            },
            {
              name: "confirm",
              label: "Confirm password",
              type: "password",
              required: true,
              autoComplete: "new-password",
            },
          ]}
          passwordStrength={strengthOf(password)}
          onValuesChange={(values) => setPassword(values.password ?? "")}
          submitLabel="Save password"
          footerLink={{ link: link("Back to sign in", "sign-in") }}
          errorMessage="We couldn't change the password. Try again in a minute."
          successMessage="Your password is changed. Sign in with it from now on."
        />
      )}
    </div>
  );
}
