import { useEffect, useRef, useState } from "react";
import { Button, Select } from "@ui-organized/react";
import {
  canonicalGroups,
  findGroup,
  findMode,
  type BuilderInputKey,
} from "@ui-organized/tokens/theme-document";
import { useBuilderStore, type ActivePanel } from "../state/themeState";
import { describeChanges } from "../state/modeSettings";
import styles from "./ScopeBar.module.css";

const BASE = "";

/** The mode the panels edit, when it isn't the base. */
function useScopedMode() {
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const editScope = useBuilderStore((s) => s.editScope);
  if (!editScope) return undefined;
  const group = findGroup(modeGroups, editScope.group);
  const mode = group && findMode(group, editScope.mode);
  return group && mode && group.default !== mode.id ? { group, mode } : undefined;
}

/**
 * What the panels edit, the base every mode starts from or one mode whose
 * changes are kept as its own, and the way to the Modes panel. The section
 * switch has no room for a sixth section, and Modes belongs beside the scope
 * it sets anyway.
 */
export function ScopeBar() {
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const editScope = useBuilderStore((s) => s.editScope);
  const setEditScope = useBuilderStore((s) => s.setEditScope);
  const resetOverrides = useBuilderStore((s) => s.resetOverrides);
  const activePanel = useBuilderStore((s) => s.activePanel);
  const setActivePanel = useBuilderStore((s) => s.setActivePanel);
  const scoped = useScopedMode();
  const [portalEl, setPortalEl] = useState<HTMLDivElement | null>(null);
  // The last panel besides Modes, to go back to when Modes is closed,
  // however it was opened.
  const from = useRef<ActivePanel>("color");
  const onModes = activePanel === "modes";
  useEffect(() => {
    if (!onModes) from.current = activePanel;
  }, [activePanel, onModes]);

  const options = [
    { value: BASE, label: "The base: every mode" },
    ...canonicalGroups(modeGroups).flatMap((g) =>
      g.modes
        .filter((m) => m.id !== g.default)
        .map((m) => {
          const changes = describeChanges(m);
          return {
            value: `${g.id}\u0000${m.id}`,
            label: `${g.name} · ${m.name}${changes ? ` (${changes})` : ""}`,
          };
        }),
    ),
  ];

  const value = scoped ? `${scoped.group.id}\u0000${scoped.mode.id}` : BASE;
  const changes = scoped ? Object.keys(scoped.mode.overrides ?? {}).length : 0;

  return (
    <div className={styles.bar} ref={setPortalEl} data-scoped={scoped ? true : undefined}>
      <div className={styles.row}>
        {/* With no mode besides the defaults there is only the base to edit. */}
        {options.length > 1 && (
          <Select
            size="sm"
            label="Editing"
            value={value}
            options={options}
            portalContainer={portalEl}
            onValueChange={(v) => {
              const [group, mode] = v.split("\u0000");
              setEditScope(v === BASE || !group || !mode ? null : { group, mode });
            }}
          />
        )}
        <Button
          size="sm"
          intent={onModes ? "primary" : "secondary"}
          aria-pressed={onModes}
          onClick={() => {
            setActivePanel(onModes ? from.current : "modes");
          }}
        >
          Modes
        </Button>
      </div>
      {scoped && (
        <p className={styles.hint} role="status">
          Changes apply to {scoped.mode.name} only.{" "}
          {changes > 0 && (
            <button type="button" className={styles.reset} onClick={() => resetOverrides()}>
              Reset {scoped.mode.name} to the base
            </button>
          )}
        </p>
      )}
      {!scoped && editScope === null && options.length > 1 && (
        <p className={styles.hint}>Changes apply to every mode that doesn&rsquo;t set its own.</p>
      )}
    </div>
  );
}

/**
 * Says that the mode being edited sets its own value for something in this
 * panel, with a way back to the base's.
 */
export function OverrideMark({
  keys,
  what,
}: {
  keys: readonly BuilderInputKey[];
  /** What the keys are, for the sentence: "the brand and neutral colors". */
  what: string;
}) {
  const scoped = useScopedMode();
  const resetOverrides = useBuilderStore((s) => s.resetOverrides);
  if (!scoped) return null;
  const overridden = keys.filter((k) => k in (scoped.mode.overrides ?? {}));
  if (!overridden.length) return null;
  return (
    <p className={styles.mark}>
      {scoped.mode.name} sets its own {what}.{" "}
      <button type="button" className={styles.reset} onClick={() => resetOverrides(overridden)}>
        Use the base&rsquo;s
      </button>
    </p>
  );
}
