import { useEffect, useRef, useState, type CSSProperties } from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogConfirm,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
  Avatar,
  Button,
  ColorPicker,
  Divider,
  FileUpload,
  Icon,
  Input,
  Item,
  ItemGroup,
  Select,
  Tag,
  useToastManager,
} from "@ui-organized/react";
import { SettingsSection } from "@ui-organized/react-blocks";
import { TreeChart } from "@ui-organized/react-charts";
import { useBuilderStore } from "../../../../state/themeState";
import { useAppIcon } from "../../icons";
import { COMPANY, ME, TEAM } from "../../data";
import { personPhoto } from "../../photos";
import { SettingsPage } from "./SettingsPage";
import { useSettingsSave } from "./useSettingsSave";
import shared from "./settings.module.css";
import styles from "./WorkspaceSettings.module.css";

// ─── Data ─────────────────────────────────────────────────────────────────────

type Access = "owner" | "admin" | "member" | "viewer";

const ACCESS_OPTIONS = [
  { value: "admin", label: "Admin" },
  { value: "member", label: "Member" },
  { value: "viewer", label: "Viewer" },
];

const ACCESS_LABEL: Record<Access, string> = {
  owner: "Owner",
  admin: "Admin",
  member: "Member",
  viewer: "Viewer",
};

const INITIAL_ACCESS: Record<string, Access> = {
  vinny: "owner",
  carmela: "admin",
  adriana: "admin",
  christopher: "member",
  meadow: "member",
  silvio: "member",
};

const STATUS_LABEL = { online: "Online", away: "Away", busy: "Busy", offline: "Offline" } as const;

/** Who each member reports to, by id. The founder reports to no one. */
const REPORTS_TO: Record<string, string> = {
  adriana: "vinny",
  silvio: "vinny",
  carmela: "adriana",
  christopher: "adriana",
  meadow: "silvio",
};

/** The team as an org chart's rows: each member, and the member they report to. */
const REPORTING_LINES = TEAM.map((member) => ({
  name: member.name,
  reportsTo: TEAM.find((m) => m.id === REPORTS_TO[member.id])?.name,
}));

/** Seats bought on the Billing page; every member and pending invite uses one. */
const SEATS = 8;

interface Invite {
  email: string;
  access: Access;
}

interface Details {
  name: string;
  supportEmail: string;
}

const INITIAL_DETAILS: Details = { name: COMPANY.name, supportEmail: `hello@${COMPANY.domain}` };

/** Light or dark text, whichever contrasts more with a colour the reader picked. */
function readsLight(hex: string): boolean {
  const m = /^#?([0-9a-f]{6})/i.exec(hex);
  if (!m) return true;
  const n = parseInt(m[1]!, 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  const luminance = 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  // Where white and black text have equal contrast.
  return luminance < 0.179;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function WorkspaceSettings() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const go = useBuilderStore((s) => s.setActiveExample);
  // The workspace's brand colour starts as the theme's own brand, so the two agree.
  const themeBrand = useBuilderStore(
    (s) => s.preview.brandRamp[s.preview.brandShade]?.hex ?? s.preview.brandHex,
  );

  // ── Details and brand ──
  const [savedDetails, setSavedDetails] = useState(INITIAL_DETAILS);
  const [details, setDetails] = useState(INITIAL_DETAILS);
  // `null` follows the theme; a string is a colour the reader picked.
  const [savedBrand, setSavedBrand] = useState<string | null>(null);
  const [brand, setBrand] = useState<string | null>(null);
  const brandColor = brand ?? themeBrand;
  const nameError = details.name.trim() ? undefined : "Give the workspace a name.";
  const dirty = JSON.stringify(details) !== JSON.stringify(savedDetails) || brand !== savedBrand;
  const [nameShown, setNameShown] = useState(false);

  // The first save of this section fails, and only the first: the "server"
  // drops it, so the section's error line and a retry can be seen. Press Save
  // again and it goes through.
  const general = useSettingsSave({
    dirty,
    changeKey: `${JSON.stringify(details)}:${brand}`,
    validate: () => {
      setNameShown(true);
      return nameError == null;
    },
    failFirst: true,
    commit: () => {
      setSavedDetails(details);
      setSavedBrand(brand);
    },
  });

  // ── Logo ──
  const [logoFiles, setLogoFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<Record<string, number>>({});
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearInterval(t)), []);

  // The tile shows the new logo once its upload finishes.
  const logoFile = logoFiles[0];
  const logoDone = logoFile != null && (progress[logoFile.name] ?? 100) >= 100;
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!logoFile || !logoDone) {
      setLogoUrl(null);
      return;
    }
    const url = URL.createObjectURL(logoFile);
    setLogoUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [logoFile, logoDone]);

  /** A stand-in for the real upload: progress in quarters, then done. */
  const uploadLogo = (file: File) => {
    let pct = 0;
    setProgress((p) => ({ ...p, [file.name]: 0 }));
    const timer = window.setInterval(() => {
      pct = Math.min(100, pct + 25);
      setProgress((p) => ({ ...p, [file.name]: pct }));
      if (pct >= 100) {
        window.clearInterval(timer);
        toast.add({
          title: "Logo uploaded",
          description: "Your store and emails use it from now on.",
          type: "success",
        });
      }
    }, 280);
    timers.current.push(timer);
  };

  // ── Members ──
  const [access, setAccess] = useState(INITIAL_ACCESS);
  const [invites, setInvites] = useState<Invite[]>([
    { email: "lena@mossway.co", access: "member" },
  ]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteAccess, setInviteAccess] = useState<Access>("member");
  const [inviteError, setInviteError] = useState<string | undefined>();
  const seatsLeft = SEATS - TEAM.length - invites.length;

  const sendInvite = () => {
    const email = inviteEmail.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setInviteError("Enter an email address, like name@mossway.co.");
      return;
    }
    if (TEAM.some((m) => m.email === email) || invites.some((i) => i.email === email)) {
      setInviteError(`${email} is already in the workspace.`);
      return;
    }
    if (seatsLeft <= 0) {
      setInviteError("Every seat is in use. Add seats in Billing first.");
      return;
    }
    setInvites((list) => [...list, { email, access: inviteAccess }]);
    setInviteEmail("");
    setInviteError(undefined);
    toast.add({
      title: "Invitation sent",
      description: `${email} can join as ${ACCESS_LABEL[inviteAccess].toLowerCase()} for the next 7 days.`,
      type: "success",
    });
  };

  return (
    <SettingsPage
      title="Workspace"
      description={`${COMPANY.name}'s name, brand and the people who run it.`}
    >
      <SettingsSection
        variant="card"
        title="General"
        description="How the workspace introduces itself to customers on the store, in emails and on receipts."
        status={general.status}
        saveLabel="Save changes"
        onSettingsSave={general.save}
        resetLabel="Cancel"
        onSettingsReset={() => {
          setDetails(savedDetails);
          setBrand(savedBrand);
          setNameShown(false);
          general.reset();
        }}
        statusMessages={{
          dirty: "You have unsaved changes.",
          saved: "Saved. Customers see the changes on their next visit.",
          error: "We couldn't reach Mossway to save this. Nothing was lost: try again.",
        }}
      >
        <div className={shared.grid}>
          <Input
            label="Workspace name"
            value={details.name}
            onChange={(e) => setDetails((d) => ({ ...d, name: e.target.value }))}
            placeholder="Mossway"
            error={nameShown ? nameError : undefined}
          />
          <Input
            label="Support email"
            type="email"
            value={details.supportEmail}
            onChange={(e) => setDetails((d) => ({ ...d, supportEmail: e.target.value }))}
            placeholder="hello@mossway.co"
            helperText="Customers' replies to order emails land here."
          />
        </div>

        <Divider />

        <div className={styles.brandRow}>
          <ColorPicker
            label="Brand colour"
            format="hex"
            value={brandColor}
            onValueChange={setBrand}
            helperText="Used on your store and emails."
            showEyeDropper={false}
            className={styles.picker}
          />
          {/* A shipping email's call to action, in the colour being picked. */}
          <figure
            className={styles.emailPreview}
            aria-label="Preview of a shipping email in the brand colour"
          >
            <span className={styles.emailFrom}>
              <Icon name={icon("mail")} size={14} />
              {details.name || COMPANY.name}
            </span>
            <span className={styles.emailTitle}>Your Pod 2 is on its way</span>
            <span
              className={styles.emailButton}
              style={
                {
                  "--brand-preview": brandColor,
                  "--brand-preview-text": readsLight(brandColor)
                    ? "var(--color-content-light)"
                    : "var(--color-content-dark)",
                } as CSSProperties
              }
            >
              Track your order
            </span>
          </figure>
        </div>

        <Divider />

        <div className={styles.logoRow}>
          <div className={styles.logoTile} aria-hidden={logoUrl ? undefined : true}>
            {logoUrl ? (
              <img src={logoUrl} alt="Your uploaded logo" className={styles.logoImage} />
            ) : (
              <>
                <span className={styles.logoMark}>
                  <Icon name={icon("leaf")} size={20} />
                </span>
                <span className={styles.logoWord}>{details.name || COMPANY.name}</span>
              </>
            )}
          </div>
          <FileUpload
            className={styles.logoUpload}
            label="Logo"
            helperText="SVG or PNG, at least 512 × 512 pixels and under 2 MB. Shown in your store's header and at the top of every email."
            accept={["image/svg+xml", "image/png"]}
            maxFiles={1}
            maxFileSize={2_000_000}
            size="sm"
            dropzoneLabel="Drop a new logo here, or"
            triggerLabel="Choose file"
            acceptedFiles={logoFiles}
            onFileChange={({ acceptedFiles }) => {
              const added = acceptedFiles.filter((f) => !logoFiles.includes(f));
              setLogoFiles(acceptedFiles);
              added.forEach(uploadLogo);
            }}
            onFileReject={(rejected) => {
              // A second file over the current one replaces it, the way a logo field should.
              const [first] = rejected as { file: File; errors: string[] }[];
              if (first && first.errors.every((e) => e === "TOO_MANY_FILES")) {
                setLogoFiles([first.file]);
                uploadLogo(first.file);
                return;
              }
              toast.add({
                title: "That file can't be your logo",
                description: "Use an SVG or PNG under 2 MB.",
                type: "error",
              });
            }}
            fileStatus={(file) => {
              const pct = progress[file.name];
              return pct != null && pct < 100 ? { progress: pct } : undefined;
            }}
          />
        </div>
      </SettingsSection>

      <SettingsSection
        variant="card"
        layout="stacked"
        title="Members"
        description="Admins can change settings and billing. Members run orders and the inbox. Viewers can only look."
        actions={
          <Tag variant="neutral" appearance="subtle" size="sm">
            {TEAM.length + invites.length} of {SEATS} seats
          </Tag>
        }
      >
        <ItemGroup divided>
          {TEAM.map((member) => {
            const role = access[member.id] ?? "member";
            return (
              <Item
                key={member.id}
                media={
                  <Avatar
                    name={member.name}
                    src={personPhoto(member.name)}
                    size="sm"
                    status={member.status}
                    statusLabel={STATUS_LABEL[member.status]}
                  />
                }
                title={member.id === ME.id ? `${member.name} (you)` : member.name}
                description={`${member.role} · ${member.email}`}
                actions={
                  role === "owner" ? (
                    <Tag variant="brand" appearance="subtle" size="sm">
                      Owner
                    </Tag>
                  ) : (
                    <Select
                      variant="ghost"
                      size="sm"
                      label={`Access for ${member.name}`}
                      options={ACCESS_OPTIONS}
                      value={role}
                      onValueChange={(value) => {
                        setAccess((a) => ({ ...a, [member.id]: value as Access }));
                        toast.add({
                          title: "Access changed",
                          description: `${member.name} is now ${value === "admin" ? "an" : "a"} ${ACCESS_LABEL[value as Access].toLowerCase()}.`,
                          type: "success",
                        });
                      }}
                    />
                  )
                }
              />
            );
          })}
          {invites.map((invite) => (
            <Item
              key={invite.email}
              media={<Avatar size="sm" />}
              title={invite.email}
              description={`Invited as ${ACCESS_LABEL[invite.access].toLowerCase()} · waiting to accept`}
              actions={
                <Button
                  intent="ghost"
                  size="sm"
                  aria-label={`Revoke the invitation for ${invite.email}`}
                  onClick={() => {
                    setInvites((list) => list.filter((i) => i.email !== invite.email));
                    toast.add({
                      title: "Invitation revoked",
                      description: `${invite.email} can no longer join.`,
                    });
                  }}
                >
                  Revoke
                </Button>
              }
            />
          ))}
        </ItemGroup>

        <Divider />

        <form
          className={shared.stack}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            sendInvite();
          }}
        >
          <div className={shared.tightStack}>
            <h3 className={shared.groupHeading}>Invite someone</h3>
            <p className={shared.muted}>
              {seatsLeft > 0
                ? `Each invite uses a seat. ${seatsLeft} of ${SEATS} ${seatsLeft === 1 ? "is" : "are"} free.`
                : "Every seat is in use."}{" "}
              <Button intent="link" size="sm" type="button" onClick={() => go("settings-billing")}>
                Add seats in Billing
              </Button>
            </p>
          </div>
          <div className={styles.inviteRow}>
            <div className={styles.inviteEmail}>
              <Input
                label="Email address"
                type="email"
                value={inviteEmail}
                onChange={(e) => {
                  setInviteEmail(e.target.value);
                  setInviteError(undefined);
                }}
                placeholder="name@mossway.co"
                startIcon={icon("mail")}
                error={inviteError}
              />
            </div>
            <div className={styles.inviteAccess}>
              <Select
                label="Access"
                options={ACCESS_OPTIONS}
                value={inviteAccess}
                onValueChange={(value) => setInviteAccess(value as Access)}
              />
            </div>
            <Button type="submit" icon={icon("send")} className={styles.inviteButton}>
              Send invite
            </Button>
          </div>
        </form>
      </SettingsSection>

      <SettingsSection
        variant="card"
        layout="stacked"
        title="Reporting lines"
        description="Who each member reports to, from the founder down."
      >
        <TreeChart
          label="Who each member reports to"
          captionVisible={false}
          data={REPORTING_LINES}
          index="name"
          parent="reportsTo"
          indexLabel="Member"
          parentLabel="Reports to"
          orientation="vertical"
          height={200}
          locale="en-US"
        />
      </SettingsSection>

      <SettingsSection
        variant="danger"
        title="Delete this workspace"
        description={`Closes the store and erases ${COMPANY.name}'s orders, customers and products for all ${TEAM.length} members. Invoices are kept for seven years, as the law asks.`}
        footer={
          <AlertDialog>
            <AlertDialogTrigger render={<Button intent="destructive" />}>
              Delete workspace
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogTitle>Delete the {COMPANY.name} workspace?</AlertDialogTitle>
              <AlertDialogDescription>
                The store goes offline at once and every member loses access. You have 30 days to
                change your mind; after that nothing can be brought back.
              </AlertDialogDescription>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep the workspace</AlertDialogCancel>
                <AlertDialogConfirm
                  intent="destructive"
                  onClick={() =>
                    toast.add({
                      title: "Check your email",
                      description: `We sent a link to ${ME.email}. The workspace is deleted once you confirm.`,
                      type: "warning",
                    })
                  }
                >
                  Delete workspace
                </AlertDialogConfirm>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        }
      />
    </SettingsPage>
  );
}
