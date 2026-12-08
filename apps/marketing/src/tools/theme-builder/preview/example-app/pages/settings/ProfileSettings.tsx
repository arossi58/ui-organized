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
import { SettingsPage, SettingsSection } from "./SettingsSection";
import { ME_PHOTO_LARGE, personPhoto } from "../../photos";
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
 * The photo as saved: drawn at its new angle into a square, scaled up just
 * enough that a turned photo has no bare corners. Encoded in the page, so
 * nothing is uploaded anywhere.
 */
async function rotatedPhoto(src: string, rotation: number, size = 320): Promise<string> {
  const image = new Image();
  image.src = src;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return src;
  const angle = (rotation * Math.PI) / 180;
  // The square the turned photo has to cover, then the photo scaled to cover
  // it without stretching, centred.
  const reach = size * (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle)));
  const scale = reach / Math.min(image.naturalWidth, image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  context.translate(size / 2, size / 2);
  context.rotate(angle);
  context.drawImage(image, -w / 2, -h / 2, w, h);
  return canvas.toDataURL("image/webp", 0.86);
}

function PhotoDialog({ onSave }: { onSave: (src: string) => void }) {
  const icon = useAppIcon();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState(false);
  const [rotation, setRotation] = useState(0);
  const src = ME_PHOTO_LARGE;

  const handleOpenChange = (next: boolean) => {
    if (next) setRotation(0);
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
              {open && (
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
                void rotatedPhoto(src, rotation).then(onSave);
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
      setEmailError("Enter an email address, like vinny@mossway.co.");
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
          <Avatar name={profile.name || ME.name} src={photo ?? personPhoto(ME.id)} size="xl" />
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
            placeholder="Vinny Rossi"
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
            placeholder="vinny"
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
