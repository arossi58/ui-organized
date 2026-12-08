import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  AlignHorizontalSpaceAround,
  Palette,
  Pencil,
  Plus,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { Button, Icon, Input, Switch } from "@ui-organized/react";
import {
  COLOR_GROUP_ID,
  canonicalGroups,
  isMediaCondition,
  type Mode,
  type ModeGroup,
} from "@ui-organized/tokens/theme-document";
import { useBuilderStore } from "../state/themeState";
import { brandColors, brandGroup } from "../state/colorModes";
import { BASE_NAME } from "../state/themes";
import { groupIcon } from "./groupIcon";
import styles from "./ThemesPage.module.css";

/** A section's head: its icon and name, and the way to add to it. */
function SectionHead({
  icon,
  title,
  addLabel,
  onAdd,
}: {
  icon: LucideIcon;
  title: string;
  addLabel: string;
  onAdd: () => void;
}) {
  return (
    <div className={styles.sectionHead}>
      <h3 className={`${styles.sectionTitle} text-strong-body-medium`}>
        <Icon name={icon} size={20} />
        {title}
      </h3>
      <Button size="sm" intent="ghost" icon={Plus} aria-label={addLabel} onClick={onAdd} />
    </div>
  );
}

/**
 * A card: its title, which the pencil turns into a field to rename it, a way
 * to delete it, and its settings.
 */
function Card({
  title,
  onRename,
  onDelete,
  children,
}: {
  title: string;
  onRename?: (name: string) => void;
  onDelete?: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);
  const field = useRef<HTMLInputElement>(null);
  // Enter and Escape close the field, which can blur it as it goes: the blur
  // mustn't save a second time, or save what Escape threw away.
  const closed = useRef(false);
  const renaming = draft !== null;
  // The pencil hands focus to the field it opens.
  useEffect(() => {
    if (renaming) field.current?.select();
  }, [renaming]);
  const open = () => {
    closed.current = false;
    setDraft(title);
  };
  const close = (save: boolean) => {
    if (closed.current) return;
    closed.current = true;
    if (save && draft !== null && draft.trim() && draft.trim() !== title) onRename?.(draft.trim());
    setDraft(null);
  };

  return (
    <section className={styles.card} aria-labelledby={id}>
      <div className={styles.cardHead}>
        {draft === null ? (
          <>
            <h4 id={id} className={`${styles.cardTitle} text-strong-heading-small`}>
              {title}
            </h4>
            {onRename && (
              <Button
                size="sm"
                intent="ghost"
                icon={Pencil}
                aria-label={`Rename ${title}`}
                onClick={open}
              />
            )}
          </>
        ) : (
          <Input
            id={id}
            size="sm"
            className={styles.rename}
            aria-label={`Name of ${title}`}
            ref={field}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => close(true)}
            onKeyDown={(e) => {
              if (e.key === "Enter") close(true);
              if (e.key === "Escape") close(false);
            }}
          />
        )}
        {onDelete && (
          <Button
            size="sm"
            intent="ghost"
            icon={Trash2}
            className={styles.delete}
            aria-label={`Delete ${title}`}
            onClick={onDelete}
          />
        )}
      </div>
      {children}
    </section>
  );
}

/** The title of a group's default card: "Default Color", or the mode's own name. */
function defaultTitle(name: string, groupName: string): string {
  return name.trim() === BASE_NAME ? `${BASE_NAME} ${groupName}` : name;
}

/** A brand's Light, Dark and high contrast switches. A brand keeps one of Light and Dark. */
function ColorSwitches({ brand }: { brand?: string }) {
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const setBrandColors = useBuilderStore((s) => s.setBrandColors);
  const colors = brandColors(modeGroups, brand);
  const set = (patch: Partial<typeof colors>) => setBrandColors(brand, { ...colors, ...patch });

  return (
    <>
      <Switch
        className={styles.switchRow}
        label="Light"
        checked={colors.light}
        disabled={colors.light && !colors.dark}
        onCheckedChange={(light) => set({ light })}
      />
      <Switch
        className={styles.switchRow}
        label="Dark"
        checked={colors.dark}
        disabled={colors.dark && !colors.light}
        onCheckedChange={(dark) => set({ dark })}
      />
      <Switch
        label="Include high contrast"
        checked={colors.highContrast}
        onCheckedChange={(highContrast) => set({ highContrast })}
      />
    </>
  );
}

/** The media query that picks a mode when a page sets no attribute for its group. */
function MediaField({ group, mode }: { group: ModeGroup; mode: Mode }) {
  const setModeMedia = useBuilderStore((s) => s.setModeMedia);
  const [media, setMedia] = useState(mode.media ?? "");
  const [error, setError] = useState<string | undefined>();
  useEffect(() => setMedia(mode.media ?? ""), [mode.media]);

  const commit = () => {
    const next = media.trim();
    if (next && !isMediaCondition(next)) {
      setError("A media condition in parentheses, such as (pointer: coarse).");
      return;
    }
    setError(undefined);
    setModeMedia(group.id, mode.id, next || null);
  };

  return (
    <Input
      size="lg"
      label="Follow a media query"
      placeholder={group.kind === "density" ? "(pointer: coarse)" : "(min-width: 1200px)"}
      value={media}
      error={error}
      onChange={(e) => setMedia(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && commit()}
    />
  );
}

/** Colour: the theme's own colour modes, then each brand's. */
function ColorSection() {
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const addBrand = useBuilderStore((s) => s.addBrand);
  const renameBrand = useBuilderStore((s) => s.renameBrand);
  const deleteMode = useBuilderStore((s) => s.deleteMode);
  const brands = brandGroup(modeGroups);
  const base = brands?.modes.find((m) => m.id === brands.default);

  return (
    <>
      <SectionHead icon={Palette} title="Color" addLabel="Add a brand" onAdd={() => addBrand()} />
      <Card title={defaultTitle(base?.name ?? BASE_NAME, "Color")}>
        <ColorSwitches brand={base?.id} />
      </Card>
      {brands?.modes
        .filter((m) => m.id !== brands.default)
        .map((mode) => (
          <Card
            key={mode.id}
            title={mode.name}
            onRename={(name) => renameBrand(mode.id, name)}
            onDelete={() => deleteMode(brands.id, mode.id)}
          >
            <ColorSwitches brand={mode.id} />
            <MediaField group={brands} mode={mode} />
          </Card>
        ))}
    </>
  );
}

/** A mode's name and attribute value, side by side; read-only for the default. */
function ModeFields({ group, mode }: { group: ModeGroup; mode: Mode }) {
  const renameMode = useBuilderStore((s) => s.renameMode);
  const setModeId = useBuilderStore((s) => s.setModeId);
  const [id, setId] = useState(mode.id);
  const [error, setError] = useState<string | undefined>();
  useEffect(() => setId(mode.id), [mode.id]);
  const isDefault = mode.id === group.default;

  const commitId = () => {
    if (setModeId(group.id, mode.id, id.trim())) setError(undefined);
    else setError("Lower-case letters, digits and hyphens, not used by another mode.");
  };

  return (
    <div className={styles.fields}>
      <Input
        size="lg"
        label="Mode name"
        value={mode.name}
        disabled={isDefault}
        onChange={(e) => renameMode(group.id, mode.id, e.target.value)}
      />
      <Input
        size="lg"
        label="Attribute value"
        value={id}
        error={error}
        disabled={isDefault}
        onChange={(e) => setId(e.target.value)}
        onBlur={commitId}
        onKeyDown={(e) => e.key === "Enter" && commitId()}
      />
    </div>
  );
}

/** A group of modes besides brand and colour, Density say: one card per mode. */
function GroupSection({ group }: { group: ModeGroup }) {
  const addMode = useBuilderStore((s) => s.addMode);
  const addDensity = useBuilderStore((s) => s.addDensity);
  const renameMode = useBuilderStore((s) => s.renameMode);
  const deleteMode = useBuilderStore((s) => s.deleteMode);
  const add = group.kind === "density" ? () => addDensity() : () => addMode(group.id);

  return (
    <>
      <SectionHead
        icon={groupIcon(group)}
        title={group.name}
        addLabel={`Add a ${group.name.toLowerCase()} mode`}
        onAdd={add}
      />
      {group.modes.map((mode) =>
        mode.id === group.default ? (
          <Card key={mode.id} title={defaultTitle(mode.name, group.name)}>
            <ModeFields group={group} mode={mode} />
          </Card>
        ) : (
          <Card
            key={mode.id}
            title={mode.name}
            onRename={(name) => renameMode(group.id, mode.id, name)}
            onDelete={() => deleteMode(group.id, mode.id)}
          >
            <ModeFields group={group} mode={mode} />
            <MediaField group={group} mode={mode} />
          </Card>
        ),
      )}
    </>
  );
}

/** Density before the theme has any: the default, and the way to add a mode. */
function NoDensity() {
  const addDensity = useBuilderStore((s) => s.addDensity);
  return (
    <>
      <SectionHead
        icon={AlignHorizontalSpaceAround}
        title="Density"
        addLabel="Add a density mode"
        onAdd={() => addDensity()}
      />
      <Card title={`${BASE_NAME} Density`}>
        <div className={styles.fields}>
          <Input size="lg" label="Mode name" value={BASE_NAME} disabled readOnly />
          <Input size="lg" label="Attribute value" value="default" disabled readOnly />
        </div>
      </Card>
    </>
  );
}

/**
 * The Themes page (Figma 558:41530): the brands, each in the colour modes it
 * comes in, and the density modes. Every brand comes in every density.
 */
export function ThemesPage() {
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const brands = brandGroup(modeGroups);
  const others = canonicalGroups(modeGroups).filter((g) => g.id !== COLOR_GROUP_ID && g !== brands);

  return (
    <div className={styles.page}>
      <ColorSection />
      {!others.some((g) => g.kind === "density") && <NoDensity />}
      {others.map((group) => (
        <GroupSection key={group.id} group={group} />
      ))}
    </div>
  );
}
