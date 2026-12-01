import { useRef, useState, type CSSProperties } from "react";
import {
  AngleSlider,
  Avatar,
  Button,
  Combobox,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  Field,
  FieldControl,
  FieldDescription,
  FieldErrorMessage,
  FieldLabel,
  ImageCropper,
  Input,
  Select,
  TextArea,
  useToastManager,
} from "@ui-organized/react";
import { useAppIcon } from "../../icons";
import { COMPANY, ME, TEAM } from "../../data";
import { SettingsPage, SettingsSection, readToken } from "./SettingsSection";
import shared from "./settings.module.css";
import styles from "./ProfileSettings.module.css";

// ─── Data ─────────────────────────────────────────────────────────────────────

/** Late November: North America is on standard time, the southern hemisphere on summer time. */
const TIME_ZONES = [
  { value: "Pacific/Honolulu", label: "Hawaii (GMT−10)" },
  { value: "America/Anchorage", label: "Alaska (GMT−9)" },
  { value: "America/Los_Angeles", label: "Pacific Time: Portland, Los Angeles (GMT−8)" },
  { value: "America/Denver", label: "Mountain Time: Denver (GMT−7)" },
  { value: "America/Chicago", label: "Central Time: Chicago, Austin (GMT−6)" },
  { value: "America/New_York", label: "Eastern Time: New York, Toronto (GMT−5)" },
  { value: "America/Sao_Paulo", label: "São Paulo (GMT−3)" },
  { value: "Europe/London", label: "London, Leeds (GMT+0)" },
  { value: "Europe/Paris", label: "Paris, Lyon (GMT+1)" },
  { value: "Europe/Berlin", label: "Berlin, Munich, Vienna (GMT+1)" },
  { value: "Europe/Madrid", label: "Madrid, Valencia (GMT+1)" },
  { value: "Europe/Copenhagen", label: "Copenhagen, Aarhus (GMT+1)" },
  { value: "Asia/Dubai", label: "Dubai (GMT+4)" },
  { value: "Asia/Kolkata", label: "Mumbai, Bengaluru (GMT+5:30)" },
  { value: "Asia/Singapore", label: "Singapore (GMT+8)" },
  { value: "Asia/Tokyo", label: "Tokyo (GMT+9)" },
  { value: "Australia/Melbourne", label: "Melbourne, Sydney (GMT+11)" },
  { value: "Pacific/Auckland", label: "Auckland (GMT+13)" },
];

const LANGUAGES = [
  { value: "en-US", label: "English (United States)" },
  { value: "en-GB", label: "English (United Kingdom)" },
  { value: "fr-FR", label: "Français" },
  { value: "de-DE", label: "Deutsch" },
  { value: "es-ES", label: "Español" },
  { value: "it-IT", label: "Italiano" },
  { value: "da-DK", label: "Dansk" },
  { value: "ja-JP", label: "日本語" },
];

/** Handles already in use: every teammate's first name, plus the reserved ones. */
const TAKEN = new Set([
  ...TEAM.filter((m) => m.id !== ME.id).map((m) => m.id),
  "admin",
  "support",
  "mossway",
  "team",
]);

interface Profile {
  name: string;
  email: string;
  username: string;
  bio: string;
}

const INITIAL_PROFILE: Profile = {
  name: ME.name,
  email: ME.email,
  username: ME.id,
  bio: "Founder of Mossway. I grew basil on a Portland windowsill until it took over the kitchen, then built the first Pod to keep up.",
};

const BIO_LIMIT = 200;

interface Region {
  timeZone: string;
  language: string;
}

const INITIAL_REGION: Region = { timeZone: "America/Los_Angeles", language: "en-US" };

// ─── Photo ────────────────────────────────────────────────────────────────────

/**
 * A placeholder portrait: a silhouette against a gradient, with a plant on the
 * sill behind. Drawn from the live theme's chart colours so it re-themes with
 * everything else. `rotation` is baked in for the saved photo; the background
 * runs past the edges so a turned photo has no bare corners.
 */
function portrait(el: Element | null, rotation = 0): string {
  const from = readToken(el, "--color-chart-3");
  const to = readToken(el, "--color-chart-6");
  const leaf = readToken(el, "--color-chart-brand");
  const figure = readToken(el, "--color-content-light");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 480 480">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs>
<g transform="rotate(${rotation} 240 240)">
<rect x="-160" y="-160" width="800" height="800" fill="url(#bg)"/>
<rect x="300" y="60" width="150" height="190" rx="12" fill="${figure}" opacity="0.18"/>
<ellipse cx="392" cy="322" rx="20" ry="56" fill="${leaf}" transform="rotate(-20 392 322)"/>
<ellipse cx="426" cy="330" rx="16" ry="46" fill="${leaf}" opacity="0.85" transform="rotate(24 426 330)"/>
<rect x="372" y="360" width="72" height="58" rx="10" fill="${figure}" opacity="0.55"/>
<path d="M96 480C108 382 168 334 240 334C312 334 372 382 384 480Z" fill="${figure}" opacity="0.9"/>
<circle cx="240" cy="218" r="84" fill="${figure}" opacity="0.95"/>
</g></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function PhotoDialog({ onSave }: { onSave: (src: string) => void }) {
  const icon = useAppIcon();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [src, setSrc] = useState("");
  const [rotation, setRotation] = useState(0);

  const handleOpenChange = (next: boolean) => {
    if (next) {
      // Drawn as the dialog opens, from the theme as it is now.
      setSrc(portrait(anchorRef.current));
      setRotation(0);
    }
    setOpen(next);
  };

  return (
    <span ref={anchorRef} className={styles.dialogAnchor}>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger render={<Button intent="secondary" size="sm" icon={icon("image")} />}>
          Change photo
        </DialogTrigger>
        <DialogContent size="md">
          <DialogTitle>Change profile photo</DialogTitle>
          <DialogDescription>
            Drag the circle to frame your face, and turn the photo if it came in sideways.
          </DialogDescription>
          <div
            className={styles.editor}
            style={{ "--photo-rotation": `${rotation}deg` } as CSSProperties}
          >
            <div className={styles.cropCell}>
              {src && (
                <ImageCropper
                  src={src}
                  alt="Your new profile photo"
                  label="Crop"
                  size="sm"
                  cropShape="circle"
                  aspectRatio={1}
                  className={styles.cropper}
                />
              )}
            </div>
            <div className={styles.dialCell}>
              <AngleSlider
                label="Rotation"
                size="sm"
                value={rotation}
                onValueChange={setRotation}
                markers={[0, 90, 180, 270]}
                helperText="Arrow keys turn it a degree at a time."
              />
              <Button
                intent="ghost"
                size="sm"
                icon={icon("rotate")}
                onClick={() => setRotation((r) => (r + 90) % 360)}
              >
                Turn 90°
              </Button>
            </div>
          </div>
          <DialogFooter>
            <DialogClose render={<Button intent="secondary" />}>Cancel</DialogClose>
            <Button
              onClick={() => {
                onSave(portrait(anchorRef.current, rotation));
                setOpen(false);
              }}
            >
              Save photo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </span>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function ProfileSettings() {
  const toast = useToastManager();
  const [photo, setPhoto] = useState<string | null>(null);

  const [savedProfile, setSavedProfile] = useState(INITIAL_PROFILE);
  const [profile, setProfile] = useState(INITIAL_PROFILE);
  const [emailError, setEmailError] = useState<string | undefined>();
  const edit = (patch: Partial<Profile>) => setProfile((p) => ({ ...p, ...patch }));

  const handle = profile.username.trim().toLowerCase();
  const usernameError = TAKEN.has(handle)
    ? "That username is taken"
    : handle.length < 3
      ? "Use at least 3 characters."
      : !/^[a-z0-9-]+$/.test(handle)
        ? "Use lowercase letters, numbers and hyphens."
        : null;
  const profileDirty = JSON.stringify(profile) !== JSON.stringify(savedProfile);

  const [savedRegion, setSavedRegion] = useState(INITIAL_REGION);
  const [region, setRegion] = useState(INITIAL_REGION);
  const regionDirty =
    region.timeZone !== savedRegion.timeZone || region.language !== savedRegion.language;

  const saveProfile = () => {
    if (!/^\S+@\S+\.\S+$/.test(profile.email.trim())) {
      setEmailError("Enter an email address, like riley@mossway.co.");
      return;
    }
    if (usernameError) return;
    setEmailError(undefined);
    const emailChanged = profile.email.trim() !== savedProfile.email;
    setSavedProfile(profile);
    toast.add({
      title: "Profile saved",
      description: emailChanged
        ? `We sent a link to ${profile.email.trim()} to confirm the new address.`
        : "Your teammates see the changes straight away.",
      type: "success",
    });
  };

  const saveRegion = () => {
    setSavedRegion(region);
    const zone = TIME_ZONES.find((z) => z.value === region.timeZone)?.label ?? "your time zone";
    toast.add({
      title: "Preferences saved",
      description: `Order times and the schedule now show in ${zone.replace(/ \(.*\)$/, "")}.`,
      type: "success",
    });
  };

  return (
    <SettingsPage
      title="Profile"
      description={`How you appear to the ${COMPANY.name} team, and the language and time zone the admin uses for you.`}
    >
      <SettingsSection
        title="Personal information"
        description="Your name and photo show beside your notes, replies and order changes."
        footerNote={profileDirty ? "You have unsaved changes." : undefined}
        footer={
          <>
            <Button
              intent="secondary"
              disabled={!profileDirty}
              onClick={() => {
                setProfile(savedProfile);
                setEmailError(undefined);
              }}
            >
              Cancel
            </Button>
            <Button onClick={saveProfile} disabled={usernameError != null}>
              Save changes
            </Button>
          </>
        }
      >
        <div className={styles.photoRow}>
          <Avatar name={profile.name || ME.name} src={photo ?? undefined} size="xl" />
          <div className={shared.tightStack}>
            <h3 className={shared.groupHeading}>Profile photo</h3>
            <p className={shared.muted}>
              A square photo of at least 400 × 400 pixels looks sharpest.
            </p>
            <div className={styles.photoActions}>
              <PhotoDialog
                onSave={(src) => {
                  setPhoto(src);
                  toast.add({
                    title: "Profile photo updated",
                    description: "It shows across Mossway from now on.",
                    type: "success",
                  });
                }}
              />
              {photo && (
                <Button
                  intent="ghost"
                  size="sm"
                  onClick={() => {
                    setPhoto(null);
                    toast.add({
                      title: "Profile photo removed",
                      description: "Your initials show instead.",
                    });
                  }}
                >
                  Remove
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className={shared.grid}>
          <Input
            label="Full name"
            value={profile.name}
            onChange={(e) => edit({ name: e.target.value })}
            autoComplete="name"
            placeholder="Riley Park"
          />
          <Input
            label="Email"
            type="email"
            value={profile.email}
            onChange={(e) => {
              edit({ email: e.target.value });
              setEmailError(undefined);
            }}
            autoComplete="email"
            placeholder="name@mossway.co"
            helperText="Changing it sends a link to confirm the new address."
            error={emailError}
          />
        </div>

        <Field invalid={usernameError != null} className={styles.username}>
          <FieldLabel>Username</FieldLabel>
          <FieldControl
            value={profile.username}
            onChange={(e) => edit({ username: e.target.value })}
            placeholder="riley"
            autoComplete="username"
            spellCheck={false}
          />
          <FieldDescription>
            Teammates mention you as @{handle || "username"} in order notes and support tickets.
          </FieldDescription>
          <FieldErrorMessage>{usernameError}</FieldErrorMessage>
        </Field>

        <TextArea
          label="Bio"
          value={profile.bio}
          onChange={(e) => edit({ bio: e.target.value.slice(0, BIO_LIMIT) })}
          maxLength={BIO_LIMIT}
          rows={3}
          resize="vertical"
          helperText={`${profile.bio.length} of ${BIO_LIMIT} characters. Shown on your team profile.`}
        />
      </SettingsSection>

      <SettingsSection
        title="Language and region"
        description="Sets the admin's language and the time zone every order time and event is shown in."
        footer={
          <>
            <Button
              intent="secondary"
              disabled={!regionDirty}
              onClick={() => setRegion(savedRegion)}
            >
              Cancel
            </Button>
            <Button onClick={saveRegion}>Save preferences</Button>
          </>
        }
      >
        <div className={shared.grid}>
          <Combobox
            label="Time zone"
            options={TIME_ZONES}
            value={region.timeZone}
            onValueChange={(timeZone) => timeZone && setRegion((r) => ({ ...r, timeZone }))}
            placeholder="Start typing a city"
            helperText="Type a city to narrow the list."
            emptyMessage="No time zone matches that city."
          />
          <Select
            label="Language"
            options={LANGUAGES}
            value={region.language}
            onValueChange={(language) => setRegion((r) => ({ ...r, language }))}
            helperText="Your store's language is set separately, per market."
          />
        </div>
      </SettingsSection>
    </SettingsPage>
  );
}
