import { useRef, useState, type CSSProperties } from "react";
import {
  AngleSlider,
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
  Item,
  ItemGroup,
  Select,
  Tabs,
  TextArea,
  useToastManager,
} from "@ui-organized/react";
import { ProfileHeader, SettingsSection } from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../../state/themeState";
import { useAppIcon, type AppIcon } from "../../icons";
import { COMPANY, ME, TEAM } from "../../data";
import { SettingsPage } from "./SettingsPage";
import { useSettingsSave } from "./useSettingsSave";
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

// ─── Header ───────────────────────────────────────────────────────────────────

type View = "details" | "preferences" | "activity";

const VIEWS: { value: View; label: string }[] = [
  { value: "details", label: "Details" },
  { value: "preferences", label: "Preferences" },
  { value: "activity", label: "Activity" },
];

const ACTIVITY: { id: string; icon: AppIcon; title: string; when: string }[] = [
  { id: "a1", icon: "truck", title: "Marked order #10479 as shipped", when: "Today at 9:42 am" },
  { id: "a2", icon: "chat", title: "Replied to ticket MW-2291", when: "Today at 8:15 am" },
  { id: "a3", icon: "users", title: "Invited lena@mossway.co as a member", when: "Yesterday" },
  { id: "a4", icon: "tag", title: "Changed the price of Pod Max", when: "Nov 27" },
  { id: "a5", icon: "receipt", title: "Refunded order #10466", when: "Nov 25" },
];

/**
 * The band across the top of the profile: rows of seedlings on the brand
 * colour. Drawn here, so it follows the theme and asks the network for nothing.
 */
function Cover() {
  return (
    <svg
      className={styles.cover}
      viewBox="0 0 1200 240"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect className={styles.coverSky} width="1200" height="240" />
      <circle className={styles.coverSun} cx="980" cy="70" r="46" />
      <path
        className={styles.coverHill}
        d="M0 190 C 200 120 380 150 600 170 S 1000 110 1200 160 V240 H0Z"
      />
      <path
        className={styles.coverSoil}
        d="M0 214 C 240 180 420 204 640 206 S 1040 176 1200 200 V240 H0Z"
      />
      {Array.from({ length: 14 }, (_, i) => {
        const x = 50 + i * 84;
        const y = 208 - Math.sin(i * 1.3) * 8;
        const h = 22 + (i % 3) * 8;
        return (
          <g key={i} className={styles.coverSprout}>
            <path d={`M${x} ${y} v-${h}`} />
            <path d={`M${x} ${y - h} q-14 -4 -16 -18 q14 2 16 18z`} />
            <path d={`M${x} ${y - h + 6} q14 -4 16 -18 q-14 2 -16 18z`} />
          </g>
        );
      })}
    </svg>
  );
}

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
  const icon = useAppIcon();
  const toast = useToastManager();
  const go = useBuilderStore((s) => s.setActiveExample);
  const [photo, setPhoto] = useState<string | null>(null);
  const [view, setView] = useState<View>("details");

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

  const [savedRegion, setSavedRegion] = useState(INITIAL_REGION);
  const [region, setRegion] = useState(INITIAL_REGION);
  const savedZone =
    TIME_ZONES.find((z) => z.value === savedRegion.timeZone)?.label.replace(/ \(.*\)$/, "") ??
    "your time zone";

  const profileSave = useSettingsSave({
    dirty: JSON.stringify(profile) !== JSON.stringify(savedProfile),
    changeKey: JSON.stringify(profile),
    validate: () => {
      if (!/^\S+@\S+\.\S+$/.test(profile.email.trim())) {
        setEmailError("Enter an email address, like vinny@mossway.co.");
        return false;
      }
      return usernameError == null;
    },
    commit: () => setSavedProfile(profile),
  });

  const regionSave = useSettingsSave({
    dirty: region.timeZone !== savedRegion.timeZone || region.language !== savedRegion.language,
    changeKey: `${region.timeZone}:${region.language}`,
    commit: () => setSavedRegion(region),
  });

  return (
    <SettingsPage
      header={
        // The header shows the profile as saved: what teammates see, not what
        // is half-typed in the form under it.
        <ProfileHeader
          layout="cover"
          cover={<Cover />}
          profile={{
            name: savedProfile.name || ME.name,
            handle: `@${savedProfile.username}`,
            description: `${ME.role} at ${COMPANY.name}`,
            bio: savedProfile.bio,
            badge: "Owner",
            badgeTone: "success",
            avatar: photo ?? personPhoto(ME.id),
            details: [
              { label: "Portland, Oregon", icon: icon("mapPin") },
              { label: "Joined March 2023", icon: icon("schedule") },
              {
                label: savedProfile.email,
                icon: icon("mail"),
                // A link that stays in the app: the inbox, not a mail client.
                render: <button type="button" />,
                onClick: () => go("inbox"),
              },
            ],
          }}
          stats={[
            { label: "Orders handled", value: "1,284" },
            { label: "Tickets closed", value: "342" },
            { label: "Gardens set up", value: "57" },
          ]}
          statsLabel={`${ME.name.split(" ")[0]}'s figures`}
          actions={
            <>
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
                      description: "The photo from your account shows instead.",
                    });
                  }}
                >
                  Remove photo
                </Button>
              )}
            </>
          }
          tabs={
            // The block hides the Tabs' own panels: the page draws the chosen
            // view under the header itself.
            <Tabs
              value={view}
              onValueChange={(value) => setView(value as View)}
              tabs={VIEWS.map((v) => ({ ...v, content: null }))}
            />
          }
        />
      }
    >
      {view === "details" && (
        <SettingsSection
          variant="card"
          title="Personal information"
          description="Your name and photo show beside your notes, replies and order changes."
          status={profileSave.status}
          saveLabel="Save changes"
          onSettingsSave={profileSave.save}
          resetLabel="Cancel"
          onSettingsReset={() => {
            setProfile(savedProfile);
            setEmailError(undefined);
            profileSave.reset();
          }}
          statusMessages={{
            dirty: "You have unsaved changes.",
            saved: "Saved. Your teammates see the changes straight away.",
            error: "We couldn't save your profile. Try again.",
          }}
        >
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
      )}

      {view === "preferences" && (
        <SettingsSection
          variant="card"
          title="Language and region"
          description="Sets the admin's language and the time zone every order time and event is shown in."
          status={regionSave.status}
          saveLabel="Save preferences"
          onSettingsSave={regionSave.save}
          resetLabel="Cancel"
          onSettingsReset={() => {
            setRegion(savedRegion);
            regionSave.reset();
          }}
          statusMessages={{
            dirty: "You have unsaved changes.",
            saved: `Saved. Order times and the schedule now show in ${savedZone}.`,
            error: "We couldn't save your preferences. Try again.",
          }}
        >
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
        </SettingsSection>
      )}

      {view === "activity" && (
        <SettingsSection
          variant="card"
          title="Recent activity"
          description="The last things you changed in Mossway. Only you and the workspace's admins see this."
        >
          <ItemGroup divided>
            {ACTIVITY.map((entry) => (
              <Item
                key={entry.id}
                size="sm"
                icon={icon(entry.icon)}
                title={entry.title}
                description={entry.when}
              />
            ))}
          </ItemGroup>
        </SettingsSection>
      )}
    </SettingsPage>
  );
}
