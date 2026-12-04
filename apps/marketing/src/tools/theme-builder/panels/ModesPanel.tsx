import { useEffect, useState } from "react";
import { Button, Input, Tag } from "@ui-organized/react";
import {
  COLOR_GROUP_ID,
  canonicalGroups,
  isMediaCondition,
  type Mode,
  type ModeGroup,
} from "@ui-organized/tokens/theme-document";
import { useBuilderStore, type ModeGroupPreset } from "../state/themeState";
import { figmaCollectionModes } from "../utils/buildConfig";
import { describeChanges } from "../state/modeSettings";
import styles from "./ModesPanel.module.css";

/** A media query to suggest for a mode that has none, by what the mode is. */
function suggestedMedia(group: ModeGroup, mode: Mode): string {
  if (mode.contrast === "high") return "(prefers-contrast: more)";
  if (mode.scheme === "dark") return "(prefers-color-scheme: dark)";
  if (group.kind === "density") return "(pointer: coarse)";
  return "(min-width: 0px)";
}

const PRESETS: Array<{ preset: ModeGroupPreset; label: string; hint: string }> = [
  { preset: "brand", label: "Brand", hint: "Several brands from one theme" },
  { preset: "density", label: "Density", hint: "Roomier spacing for touch" },
  { preset: "custom", label: "Custom", hint: "Any other set of modes" },
];

/** One mode: its name, attribute value, default, media query and what it changes. */
function ModeRow({ group, mode, index }: { group: ModeGroup; mode: Mode; index: number }) {
  const {
    editScope,
    renameMode,
    setModeId,
    setGroupDefault,
    setModeMedia,
    removeMode,
    moveMode,
    setEditScope,
    setActivePanel,
  } = useBuilderStore();
  const [id, setId] = useState(mode.id);
  const [idError, setIdError] = useState<string | undefined>();
  const [media, setMedia] = useState(mode.media ?? "");
  const [mediaError, setMediaError] = useState<string | undefined>();
  useEffect(() => setId(mode.id), [mode.id]);
  useEffect(() => setMedia(mode.media ?? ""), [mode.media]);

  const isDefault = group.default === mode.id;
  const editing = editScope
    ? editScope.group === group.id && editScope.mode === mode.id
    : isDefault;
  const changes = describeChanges(mode);
  const colour =
    group.id === COLOR_GROUP_ID
      ? `${mode.scheme === "dark" ? "Dark" : "Light"}${mode.contrast === "high" ? ", high contrast" : ""}`
      : null;

  const commitId = () => {
    if (setModeId(group.id, mode.id, id.trim())) setIdError(undefined);
    else setIdError("Lower-case letters, digits and hyphens, not used by another mode.");
  };
  const commitMedia = () => {
    const next = media.trim();
    if (next && !isMediaCondition(next)) {
      setMediaError("A media condition in parentheses, such as (pointer: coarse).");
      return;
    }
    setMediaError(undefined);
    setModeMedia(group.id, mode.id, next || null);
  };

  return (
    <li className={styles.mode} data-editing={editing || undefined}>
      <div className={styles.modeHead}>
        <Input
          size="sm"
          label="Mode name"
          value={mode.name}
          onChange={(e) => renameMode(group.id, mode.id, e.target.value)}
        />
        <Input
          size="sm"
          label="Attribute value"
          className={styles.modeId}
          value={id}
          error={idError}
          onChange={(e) => setId(e.target.value)}
          onBlur={commitId}
          onKeyDown={(e) => e.key === "Enter" && commitId()}
        />
      </div>
      <div className={styles.modeMeta}>
        {colour && (
          <Tag size="sm" variant="neutral">
            {colour}
          </Tag>
        )}
        {isDefault ? (
          <Tag size="sm" variant="brand">
            Default
          </Tag>
        ) : (
          <button
            type="button"
            className={styles.link}
            onClick={() => setGroupDefault(group.id, mode.id)}
          >
            Make default
          </button>
        )}
        <button
          type="button"
          className={styles.link}
          aria-pressed={editing}
          onClick={() => {
            setEditScope(isDefault ? null : { group: group.id, mode: mode.id });
            setActivePanel("color");
          }}
        >
          {isDefault ? "Edit the base" : `Edit ${mode.name || "this mode"}`}
          {!isDefault && changes && ` (${changes})`}
        </button>
        <span className={styles.order}>
          <button
            type="button"
            className={styles.icon}
            aria-label={`Move ${mode.name} up`}
            disabled={index === 0}
            onClick={() => moveMode(group.id, mode.id, -1)}
          >
            ↑
          </button>
          <button
            type="button"
            className={styles.icon}
            aria-label={`Move ${mode.name} down`}
            disabled={index === group.modes.length - 1}
            onClick={() => moveMode(group.id, mode.id, 1)}
          >
            ↓
          </button>
          <button
            type="button"
            className={styles.icon}
            aria-label={`Remove ${mode.name}`}
            disabled={isDefault}
            title={isDefault ? "Make another mode the default first" : undefined}
            onClick={() => removeMode(group.id, mode.id)}
          >
            ×
          </button>
        </span>
      </div>
      {!isDefault && (
        <Input
          size="sm"
          label="Follow a media query (optional)"
          helperText="Picks this mode when the page sets no attribute for the group."
          placeholder={suggestedMedia(group, mode)}
          value={media}
          error={mediaError}
          onChange={(e) => setMedia(e.target.value)}
          onBlur={commitMedia}
          onKeyDown={(e) => e.key === "Enter" && commitMedia()}
        />
      )}
    </li>
  );
}

/** A group: its name and attribute, its modes, and the modes it can add. */
function GroupCard({ group }: { group: ModeGroup }) {
  const { renameModeGroup, removeModeGroup, addMode } = useBuilderStore();
  const color = group.id === COLOR_GROUP_ID;
  const has = (scheme: "light" | "dark") =>
    group.modes.some((m) => m.scheme === scheme && m.contrast === "high");

  return (
    <section className={styles.group} aria-label={group.name}>
      <header className={styles.groupHead}>
        {color ? (
          <h4 className={styles.groupName}>Color</h4>
        ) : (
          <Input
            size="sm"
            label="Group name"
            value={group.name}
            onChange={(e) => renameModeGroup(group.id, e.target.value)}
          />
        )}
        <code className={styles.attr}>data-{group.id}</code>
        {!color && (
          <button type="button" className={styles.link} onClick={() => removeModeGroup(group.id)}>
            Remove group
          </button>
        )}
      </header>
      <ul className={styles.modes}>
        {group.modes.map((mode, i) => (
          <ModeRow key={mode.id} group={group} mode={mode} index={i} />
        ))}
      </ul>
      <div className={styles.actions}>
        {color ? (
          <>
            <Button
              size="sm"
              intent="secondary"
              disabled={has("light")}
              onClick={() =>
                addMode(group.id, {
                  name: "High contrast",
                  scheme: "light",
                  contrast: "high",
                  media: "(prefers-contrast: more)",
                })
              }
            >
              Add high contrast
            </Button>
            <Button
              size="sm"
              intent="secondary"
              disabled={has("dark")}
              onClick={() =>
                addMode(group.id, { name: "Dark high contrast", scheme: "dark", contrast: "high" })
              }
            >
              Add dark high contrast
            </Button>
          </>
        ) : (
          <Button size="sm" intent="secondary" onClick={() => addMode(group.id)}>
            Add a mode
          </Button>
        )}
      </div>
    </section>
  );
}

/**
 * The theme's mode groups. Each group is a set of modes a page picks one of
 * with its own attribute, and groups combine: every brand in every colour
 * mode. A group's default is the theme itself; another mode records only what
 * it changes, which the other panels edit once it is picked.
 */
export function ModesPanel() {
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const addModeGroup = useBuilderStore((s) => s.addModeGroup);
  const groups = canonicalGroups(modeGroups);
  const combos = groups.reduce((n, g) => n * g.modes.length, 1);
  const figma = figmaCollectionModes(groups);

  return (
    <div className={styles.panel}>
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Modes</h3>
        <p className={styles.hint}>
          Each group is a set of modes a page picks one of, by its own attribute. Groups combine, so
          this theme has {combos} combination{combos === 1 ? "" : "s"}. A group&rsquo;s default is
          the theme itself; edit another mode to change only it.
        </p>
      </section>

      {groups.map((group) => (
        <GroupCard key={group.id} group={group} />
      ))}

      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Add a group</h3>
        <div className={styles.presets}>
          {PRESETS.map(({ preset, label, hint }) => (
            <button
              key={preset}
              type="button"
              className={styles.preset}
              onClick={() => addModeGroup(preset)}
            >
              <strong>{label}</strong>
              <span>{hint}</span>
            </button>
          ))}
        </div>
      </section>

      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>In Figma</h3>
        <ul className={styles.figma}>
          {figma.map(({ name, groups: by, count }) => (
            <li key={name}>
              <strong>{name}</strong>: {count} mode{count === 1 ? "" : "s"}
              {by.length > 0 && ` (${by.join(" × ")})`}
            </li>
          ))}
        </ul>
        <p className={styles.hint}>
          A Figma plan with fewer modes per collection imports the default first and lists what it
          skipped. The plugin can also import only the modes you pick.
        </p>
      </section>
    </div>
  );
}
