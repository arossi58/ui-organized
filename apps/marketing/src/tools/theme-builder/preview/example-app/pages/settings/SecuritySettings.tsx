import { useState } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogConfirm,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Clipboard,
  Item,
  ItemGroup,
  Meter,
  PasswordInput,
  PinInput,
  QRCode,
  Steps,
  Tag,
  useToastManager,
} from "@ui-organized/react";
import { SettingsSection } from "@ui-organized/react-blocks";
import { useAppIcon, type AppIcon } from "../../icons";
import { COMPANY, ME } from "../../data";
import { SettingsPage } from "./SettingsPage";
import { useSettingsSave } from "./useSettingsSave";
import shared from "./settings.module.css";
import styles from "./SecuritySettings.module.css";

// ─── Password strength ────────────────────────────────────────────────────────

const MIN_LENGTH = 12;

interface Strength {
  label: string;
  variant: "error" | "warning" | "default" | "success";
  /** Bars of four. */
  value: number;
}

const LEVELS: Strength[] = [
  { label: "Weak", variant: "error", value: 1 },
  { label: "Fair", variant: "warning", value: 2 },
  { label: "Good", variant: "default", value: 3 },
  { label: "Strong", variant: "success", value: 4 },
];

/** Length first, then the mix of characters, less a point for a run of one character or a common word. */
function strengthOf(password: string): Strength {
  if (password.length < 8) return { label: "Too short", variant: "error", value: 1 };
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  let score = password.length >= MIN_LENGTH ? 2 : 1;
  if (kinds >= 3) score += 1;
  if (password.length >= 16 && kinds >= 2) score += 1;
  if (/(.)\1{2,}/.test(password) || /password|mossway|1234|qwerty/i.test(password)) score -= 1;
  return LEVELS[Math.max(1, Math.min(4, score)) - 1]!;
}

// ─── Two-factor ───────────────────────────────────────────────────────────────

const SECRET = "MZXW6YTBOI7Q4RLE";
const OTPAUTH = `otpauth://totp/${COMPANY.name}:${ME.email}?secret=${SECRET}&issuer=${COMPANY.name}&digits=6&period=30`;
const SETUP_KEY = SECRET.match(/.{1,4}/g)!.join(" ");
const RECOVERY_CODES = [
  "7KQ2-MX9D",
  "P4TR-8WZN",
  "H6YC-2LVE",
  "N3BF-Q7SJ",
  "D9GU-5XKA",
  "W2EM-R8HT",
];

/** Short titles: the panel under the steps explains each one. */
const TWO_FACTOR_STEPS = [{ title: "Scan" }, { title: "Verify" }, { title: "Done" }];

// ─── Sessions ─────────────────────────────────────────────────────────────────

interface Session {
  id: string;
  device: string;
  place: string;
  seen: string;
  icon: AppIcon;
  current?: boolean;
}

/** `landing` is the globe: the nearest concept to "a web browser". */
const SESSIONS: Session[] = [
  {
    id: "mac",
    device: "Chrome on macOS",
    place: "Portland, US",
    seen: "Active now",
    icon: "landing",
    current: true,
  },
  {
    id: "iphone",
    device: "Mossway for iPhone",
    place: "Portland, US",
    seen: "Last active 2 hours ago",
    icon: "smartphone",
  },
  {
    id: "ipad",
    device: "Safari on iPad",
    place: "Portland, US",
    seen: "Last active Nov 26",
    icon: "smartphone",
  },
  {
    id: "windows",
    device: "Edge on Windows",
    place: "Seattle, US",
    seen: "Last active Nov 12",
    icon: "landing",
  },
];

// ─── Sections ─────────────────────────────────────────────────────────────────

function PasswordSection() {
  const toast = useToastManager();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [errors, setErrors] = useState<{ current?: string; next?: string }>({});
  // The password the server last turned down. A first try is always treated as
  // a typo, so the wrong-password state can be seen; a retyped one goes through.
  const [rejected, setRejected] = useState<string | null>(null);

  const strength = strengthOf(next);

  const { status, save, reset } = useSettingsSave({
    dirty: current !== "" || next !== "",
    changeKey: `${current}\n${next}`,
    validate: () => {
      const found: typeof errors = {};
      if (!current) found.current = "Enter your current password.";
      if (next.length < MIN_LENGTH) found.next = `Use at least ${MIN_LENGTH} characters.`;
      else if (strength.value < 3)
        found.next = "Make it harder to guess: mix in capitals, numbers or symbols.";
      else if (next === current) found.next = "Choose a password you haven't used here before.";
      setErrors(found);
      return Object.keys(found).length === 0;
    },
    respond: () => {
      if (rejected === null || current === rejected) {
        setRejected(current);
        setErrors({ current: "That isn't your current password." });
        return false;
      }
      return true;
    },
    commit: () => {
      setRejected(null);
      setCurrent("");
      setNext("");
    },
  });

  return (
    <SettingsSection
      variant="card"
      title="Password"
      description="Last changed on Aug 14, 2026."
      status={status}
      saveLabel="Update password"
      onSettingsSave={save}
      resetLabel="Clear"
      onSettingsReset={() => {
        setCurrent("");
        setNext("");
        setErrors({});
        reset();
      }}
      // The block's form: Enter in either field saves, through onSettingsSave.
      form
      statusMessages={{
        saved: "Password updated. Use it the next time you sign in on a new device.",
        error: "Your current password is incorrect. Check it and try again.",
      }}
      footer={
        <Button
          intent="link-neutral"
          onClick={() =>
            toast.add({
              title: "Reset link sent",
              description: `Check ${ME.email} for a link to set a new password.`,
            })
          }
        >
          Forgot your password?
        </Button>
      }
    >
      <div className={shared.stack}>
        {/* Lets a password manager tie the new password to the right account. */}
        <input
          type="text"
          name="username"
          autoComplete="username"
          value={ME.email}
          readOnly
          hidden
        />
        <div className={styles.passwordField}>
          <PasswordInput
            label="Current password"
            autoComplete="current-password"
            value={current}
            onChange={(e) => {
              setCurrent(e.target.value);
              setErrors((x) => ({ ...x, current: undefined }));
            }}
            error={errors.current}
          />
        </div>
        <div className={`${styles.passwordField} ${shared.tightStack}`}>
          <PasswordInput
            label="New password"
            autoComplete="new-password"
            value={next}
            onChange={(e) => {
              setNext(e.target.value);
              setErrors((x) => ({ ...x, next: undefined }));
            }}
            helperText={`At least ${MIN_LENGTH} characters. A short sentence is easier to remember than symbols.`}
            error={errors.next}
          />
          <Meter
            label={next ? `Strength: ${strength.label}` : "Strength"}
            value={next ? strength.value : 0}
            max={4}
            variant={next ? strength.variant : "default"}
            size="sm"
          />
        </div>
      </div>
    </SettingsSection>
  );
}

function TwoFactorSection() {
  const toast = useToastManager();
  const [stage, setStage] = useState(0);
  const [code, setCode] = useState("");
  const [codeError, setCodeError] = useState<string | undefined>();
  const enabled = stage >= TWO_FACTOR_STEPS.length - 1;

  const verify = () => {
    if (code.length < 6) {
      setCodeError("Enter all 6 digits from your authenticator app.");
      return;
    }
    setCodeError(undefined);
    setStage(2);
    toast.add({
      title: "Two-factor authentication is on",
      description: "We'll ask for a code whenever you sign in on a new device.",
      type: "success",
    });
  };

  return (
    <SettingsSection
      variant="card"
      title="Two-factor authentication"
      description="Ask for a code from your phone as well as your password, so a leaked password alone can't open Mossway."
      actions={
        <Tag variant={enabled ? "success" : "caution"} appearance="subtle" size="sm" dot>
          {enabled ? "On" : "Off"}
        </Tag>
      }
    >
      {/* Steps keeps its titles on one line and does not shrink, so on a
          narrow page it scrolls in its own track rather than past the card. */}
      <div className={styles.stepsTrack}>
        <Steps
          steps={TWO_FACTOR_STEPS}
          // Done is the last stage, shown with every step ticked.
          step={enabled ? TWO_FACTOR_STEPS.length : stage}
          onStepChange={(s) => {
            if (!enabled && s < stage) setStage(s);
          }}
          linear
          showContent={false}
          size="sm"
        />
      </div>

      {stage === 0 && (
        <div className={styles.scan}>
          <figure className={styles.qr}>
            <QRCode
              value={OTPAUTH}
              size="sm"
              variant="framed"
              label={`Setup code for ${ME.email}`}
            />
            <figcaption className={shared.muted}>{ME.email}</figcaption>
          </figure>
          <div className={shared.stack}>
            <div className={shared.tightStack}>
              <h3 className={shared.groupHeading}>Scan with your authenticator app</h3>
              <p className={shared.muted}>
                Open 1Password, Google Authenticator or any app that makes one-time codes, and scan
                this QR code. Can't scan it? Type the setup key instead.
              </p>
            </div>
            <Clipboard label="Setup key" value={SETUP_KEY} size="sm" />
            <div>
              <Button onClick={() => setStage(1)}>I've added it</Button>
            </div>
          </div>
        </div>
      )}

      {stage === 1 && (
        <form
          className={shared.stack}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            verify();
          }}
        >
          <PinInput
            label="6-digit code from your app"
            helperText="The code changes every 30 seconds. Enter the one showing now."
            length={6}
            otp
            value={code}
            onValueChange={(value) => {
              setCode(value);
              setCodeError(undefined);
            }}
            error={codeError}
          />
          <div className={styles.actions}>
            <Button intent="secondary" type="button" onClick={() => setStage(0)}>
              Back
            </Button>
            <Button type="submit">Verify and turn on</Button>
          </div>
        </form>
      )}

      {enabled && (
        <div className={shared.stack}>
          <div className={shared.tightStack}>
            <h3 className={shared.groupHeading}>Save your recovery codes</h3>
            <p className={shared.muted}>
              If you lose your phone, each of these signs you in once. Keep them somewhere safe,
              away from your password.
            </p>
          </div>
          <ul className={styles.codes} aria-label="Recovery codes">
            {RECOVERY_CODES.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <div className={styles.actions}>
            <Clipboard
              variant="button"
              value={RECOVERY_CODES.join("\n")}
              copyLabel="Copy codes"
              size="sm"
            />
            <Button
              intent="destructive-ghost"
              size="sm"
              onClick={() => {
                setStage(0);
                setCode("");
                toast.add({
                  title: "Two-factor authentication is off",
                  description: "Sign-ins need only your password now.",
                  type: "warning",
                });
              }}
            >
              Turn off
            </Button>
          </div>
        </div>
      )}
    </SettingsSection>
  );
}

function SessionsSection() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const [sessions, setSessions] = useState(SESSIONS);
  const others = sessions.filter((s) => !s.current);

  return (
    <SettingsSection
      variant="card"
      layout="stacked"
      title="Where you're signed in"
      description="Sign out of any device you don't recognise, then change your password."
      footer={
        others.length > 0 ? (
          <Button
            intent="secondary"
            onClick={() => {
              setSessions((list) => list.filter((s) => s.current));
              toast.add({
                title: "Signed out everywhere else",
                description: `${others.length} other ${others.length === 1 ? "session has" : "sessions have"} ended.`,
                type: "success",
              });
            }}
          >
            Sign out of all other devices
          </Button>
        ) : undefined
      }
    >
      <ItemGroup divided>
        {sessions.map((session) => (
          <Item
            key={session.id}
            icon={icon(session.icon)}
            title={session.device}
            description={`${session.place} · ${session.seen}`}
            actions={
              session.current ? (
                <Tag variant="success" appearance="subtle" size="sm">
                  This device
                </Tag>
              ) : (
                <Button
                  intent="secondary"
                  size="sm"
                  aria-label={`Sign out of ${session.device}`}
                  onClick={() => {
                    setSessions((list) => list.filter((s) => s.id !== session.id));
                    toast.add({ title: `Signed out of ${session.device}`, type: "success" });
                  }}
                >
                  Sign out
                </Button>
              )
            }
          />
        ))}
      </ItemGroup>
    </SettingsSection>
  );
}

function DangerSection() {
  const toast = useToastManager();
  return (
    <SettingsSection
      variant="danger"
      title="Delete your account"
      description={`Erases your profile, sessions and settings. ${COMPANY.name}'s orders, customers and store stay with the workspace.`}
      footer={
        <AlertDialog>
          <AlertDialogTrigger render={<Button intent="destructive" />}>
            Delete account
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
            <AlertDialogDescription>
              You'll be signed out everywhere, and your profile is erased after 14 days. As the
              workspace owner, ownership passes to Carmela Soprano. This can't be undone.
            </AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep my account</AlertDialogCancel>
              <AlertDialogConfirm
                intent="destructive"
                onClick={() =>
                  toast.add({
                    title: "Check your email",
                    description: `We sent a link to ${ME.email}. Your account is deleted once you confirm.`,
                    type: "warning",
                  })
                }
              >
                Delete account
              </AlertDialogConfirm>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      }
    />
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function SecuritySettings() {
  return (
    <SettingsPage
      title="Security"
      description="Your password, two-factor authentication and the devices signed in to your account."
    >
      <PasswordSection />
      <TwoFactorSection />
      <SessionsSection />
      <DangerSection />
    </SettingsPage>
  );
}
