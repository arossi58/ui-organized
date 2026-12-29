import { useId, useRef, useState, type CSSProperties, type ChangeEvent } from "react";
import { Button, Card, ColorPicker, Range, SegmentedControl, Select, Tag } from "@ui-organized/react";
import { COLOR_GROUP_ID } from "@ui-organized/tokens/theme-document";
import { useBuilderStore } from "../state/themeState";
import {
  BRAND_FAMILY_NAMES,
  NEUTRAL_FAMILY_NAMES,
  getCoreFamily,
  getNeutralRamp,
  MAX_NEUTRAL_TINT,
  MIN_NEUTRAL_TINT,
  semanticColorMap,
  type ColorRamp,
  type ContrastStandard,
} from "@ui-organized/utils";
import { getAccessibleShades, primaryLabelFor, readContrast } from "../utils/accessibleShades";
import { describeReplaced, type ReplacedValue } from "../utils/themeDiff";
import { AdvancedColors } from "./AdvancedColors";
import { PresetGallery } from "./PresetGallery";
import styles from "./ColorPanel.module.css";

/** The ramp generator takes 3- or 6-digit hex; anything else is mid-edit. */
const isHex = (v: string) => /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(v);

// ─── Constants ────────────────────────────────────────────────────────────────

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// Ramp step used as the swatch preview in the family selects.
const BRAND_SWATCH_STEP = "1400";
const NEUTRAL_SWATCH_STEP = "1000";

/** Shown, disabled, while the color comes from the custom picker rather than a family. */
const CUSTOM = "custom";

interface FamilyOption {
  value: string;
  label: string;
  hex?: string;
  disabled?: boolean;
}

function familyOptions(
  names: readonly string[],
  hexFor: (name: string) => string | undefined,
): FamilyOption[] {
  return [
    ...names.map((name) => ({ value: name, label: titleCase(name), hex: hexFor(name) })),
    { value: CUSTOM, label: "Custom color", disabled: true },
  ];
}

const BRAND_OPTIONS = familyOptions(
  BRAND_FAMILY_NAMES,
  (name) => getCoreFamily(name)[BRAND_SWATCH_STEP]?.hex,
);
// Neutral swatches preview the *derived* ramp, not the authored family, so the
// list shows what picking that family will actually produce.
const NEUTRAL_OPTIONS = familyOptions(
  NEUTRAL_FAMILY_NAMES,
  (name) => getNeutralRamp(name)[NEUTRAL_SWATCH_STEP]?.hex,
);

// ─── Family select (DS Select plus swatches) ──────────────────────────────────

/**
 * The DS Select renders text-only options, so the swatches are painted on from
 * here: the popup is portalled into a host this component owns, and a rule per
 * option keys a swatch off the `data-value` Ark puts on each item. The trigger's
 * swatch reads a custom property set on the wrapper.
 */
function FamilySelect({
  label,
  options,
  value,
  swatch,
  onValueChange,
}: {
  label: string;
  options: FamilyOption[];
  value: string;
  swatch: string;
  onValueChange: (value: string) => void;
}) {
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const hostClass = `family-select-${useId().replace(/:/g, "")}`;
  const rules = options
    .filter((o) => o.hex)
    .map((o) => `.${hostClass} [data-part="item"][data-value="${o.value}"] { --swatch: ${o.hex}; }`)
    .join("\n");

  return (
    <div className={styles.familySelect} style={{ "--swatch": swatch } as CSSProperties}>
      <style>{rules}</style>
      <Select
        size="sm"
        label={label}
        options={options}
        value={value}
        onValueChange={onValueChange}
        portalContainer={host}
      />
      <div ref={setHost} className={`${styles.familySelectHost} ${hostClass}`} />
    </div>
  );
}

// The surface tokens in page → card → muted-fill order. Their ramp steps are read
// off the semantic map rather than copied here, so the preview can't drift from
// what the theme actually resolves.
const SURFACE_TOKENS = ["base", "primary", "secondary"] as const;

/** A surface's color on `ramp`: its neutral step, or the map's raw value. */
function surfaceSwatch(ramp: ColorRamp, mode: "light" | "dark", token: string) {
  const ref = semanticColorMap[mode][`--color-surface-${token}`] ?? "";
  const step = ref.startsWith("grey.") ? ref.slice("grey.".length) : null;
  return { step: step ?? ref, hex: (step ? ramp[step]?.hex : ref) || "#000000" };
}

// ─── Primary shade selector (only accessible shades) ──────────────────────────

const STANDARD_NAME: Record<ContrastStandard, string> = { wcag: "WCAG 2.x", apca: "APCA" };

const STANDARD_OPTIONS = (["wcag", "apca"] as const).map((value) => ({
  value,
  label: STANDARD_NAME[value],
}));

/** What a passing grade means, in words: WCAG's grades name themselves, APCA's are uses. */
const GRADE_SUMMARY: Record<string, string> = {
  AAA: "WCAG AAA",
  AA: "WCAG AA",
  "Lc 75": "APCA, readable as body text",
  "Lc 60": "APCA, readable as a label",
};

const APCA_VS_WCAG_URL =
  "https://www.iterates.be/en/apca-3-0-vs-wcag-2-0-the-ideal-option-for-accessibility/";

const FAIL_SUMMARY: Record<ContrastStandard, string> = {
  wcag: "Fails WCAG AA (4.5:1 min)",
  apca: "Fails APCA (Lc 60 min)",
};

function PrimaryShadeSelector({
  ramp,
  neutralRamp,
  selectedShade,
  standard,
  onSelect,
  onStandardChange,
}: {
  ramp: ColorRamp;
  neutralRamp: ColorRamp;
  selectedShade: string;
  standard: ContrastStandard;
  onSelect: (shade: string) => void;
  onStandardChange: (standard: ContrastStandard) => void;
}) {
  // Offer only shades whose button label (near-white or near-black, whichever
  // the resolver picks under this standard) clears its floor, 4.5:1 or Lc 60,
  // without the fill turning near-black or near-white. Same rule the store uses
  // to auto-select a shade on brand or standard change.
  const validSteps = getAccessibleShades(ramp, neutralRamp, standard);

  const selectedHex = ramp[selectedShade]?.hex ?? "#000000";
  const label = primaryLabelFor(selectedHex, neutralRamp, standard);
  const reading = readContrast(label, standard);
  const other: ContrastStandard = standard === "apca" ? "wcag" : "apca";
  const otherReading = readContrast(label, other);
  const passes = reading.grade !== null;

  return (
    <div className={styles.shadeSelector}>
      <div className={styles.standardField}>
        {/* SegmentedControl takes no visible label, so this one names it for
            sighted readers and `aria-label` does the same for assistive tech. */}
        <span className="field__label" aria-hidden="true">
          Contrast standard
        </span>
        <SegmentedControl
          size="sm"
          aria-label="Contrast standard"
          items={STANDARD_OPTIONS}
          value={standard}
          onValueChange={(v) => onStandardChange(v as ContrastStandard)}
        />
      </div>
      <div className={styles.shadePalette}>
        {validSteps.map((s) => {
          const hex = ramp[s]?.hex ?? "#000000";
          const isSelected = selectedShade === s;
          const cell = readContrast(primaryLabelFor(hex, neutralRamp, standard), standard);
          return (
            <button
              key={s}
              type="button"
              onClick={() => onSelect(s)}
              className={`${styles.shadeCell} ${isSelected ? styles.shadeCellSelected : ""}`}
              style={{ backgroundColor: hex }}
              title={`${s} · ${cell.display}`}
            >
              {isSelected && <span className={styles.shadeCellCheck}>✓</span>}
            </button>
          );
        })}
      </div>

      {/* ── Contrast readout ── */}
      <Card padding="sm">
        <div className={styles.contrastReadout}>
          <div className={styles.contrastSwatch} style={{ backgroundColor: selectedHex }}>
            <span className={styles.contrastSwatchLabel} style={{ color: label.hex }}>
              Aa
            </span>
          </div>
          <div className={styles.contrastInfo}>
            <span className={styles.contrastRatio}>{reading.display}</span>
            <span className={styles.contrastLabel}>
              {reading.grade ? GRADE_SUMMARY[reading.grade] : FAIL_SUMMARY[standard]}
            </span>
            <span className={styles.contrastOther}>
              {STANDARD_NAME[other]}: {otherReading.display}
              {otherReading.grade ? "" : ` (below ${other === "apca" ? "Lc 60" : "AA"})`}
            </span>
          </div>
          {/* Subdued, not emphasized: the emphasized status fills are a known AA gap. */}
          <Tag
            variant={passes ? "success" : "error"}
            emphasized={false}
            size="sm"
            className={styles.contrastBadge}
          >
            {reading.grade ?? "Fail"}
          </Tag>
        </div>
      </Card>

      {/* A new tab, so following it never costs the theme being built here. */}
      <p className={styles.hint}>
        <a href={APCA_VS_WCAG_URL} target="_blank" rel="noopener noreferrer">
          How APCA and WCAG 2.x compare
          <span aria-hidden="true"> ↗</span>
          <span className={styles.srOnly}> (opens in a new tab)</span>
        </a>
      </p>
    </div>
  );
}

// ─── Surface preview ──────────────────────────────────────────────────────────

/**
 * Shows the neutral ramp at the steps the surface tokens actually use, for both
 * modes. A single mid-ramp swatch says little about what a page will look like;
 * these are the page background, the card, and the muted fill.
 */
function SurfacePreview({ ramp }: { ramp: ColorRamp }) {
  return (
    <div className={styles.surfacePreview}>
      {(["light", "dark"] as const).map((mode) => (
        <div key={mode} className={styles.surfaceRow}>
          <span className={styles.surfaceRowLabel}>{titleCase(mode)}</span>
          <div className={styles.surfaceSwatches}>
            {SURFACE_TOKENS.map((token) => {
              const { step, hex } = surfaceSwatch(ramp, mode, token);
              return (
                <div
                  key={token}
                  className={styles.surfaceSwatch}
                  style={{
                    backgroundColor: hex,
                    color: mode === "light" ? "rgba(0,0,0,0.75)" : "rgba(255,255,255,0.75)",
                  }}
                  title={`surface-${token} · ${step} · ${hex}`}
                >
                  {hex}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

/**
 * What a load replaced. The builder keeps its inputs and re-derives every
 * primitive, spacing step, radius and component size, so one of those edited in
 * Figma comes back as the derived value (semantic colors load as overrides). Saying so, with the list, beats a "✓ loaded" that
 * lets someone find out a week later. An export from an older builder lands here
 * too, legitimately: the derivation has moved on since it was written.
 */
function ReplacedNotice({ changes }: { changes: ReplacedValue[] }) {
  return (
    <div className={styles.importNotice}>
      <p>
        <strong>Loaded.</strong> {describeReplaced(changes)} in this file differ from what the
        builder derives from its settings, so the builder's values replaced them. Make those
        changes here, or keep this file as your source.
      </p>
      <details>
        <summary>Show what was replaced</summary>
        <ul className={styles.importNoticeList}>
          {changes.map((c) => (
            <li key={c.path}>
              <code>{c.path}</code>: {c.file} → {c.builder ?? "not kept"}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

// ─── Panel ────────────────────────────────────────────────────────────────────

export function ColorPanel() {
  const {
    brandMode,
    brandFamily,
    brandHex,
    brandRamp,
    brandShade,
    contrastStandard,
    neutralMode,
    neutralFamily,
    neutralHex,
    neutralTint,
    neutralRamp,
    setBrandFamily,
    setBrandColor,
    setBrandShade,
    setContrastStandard,
    setNeutralFamily,
    setNeutralColor,
    setNeutralTint,
    loadFromThemeJson,
    importAsMode,
    setPreviewSelection,
    switchTheme,
    modeGroups,
    editScope,
  } = useBuilderStore();

  const [importStatus, setImportStatus] = useState<"idle" | "success" | "error">("idle");
  const [importError, setImportError] = useState("");
  const [replaced, setReplaced] = useState<ReplacedValue[]>([]);
  /** Set when the file went in as a brand rather than replacing the theme. */
  const [addedBrand, setAddedBrand] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const asBrand = useRef(false);
  const clearTimer = useRef<ReturnType<typeof setTimeout>>();

  async function handleImport(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    clearTimeout(clearTimer.current);
    try {
      const theme = JSON.parse(await file.text());
      if (asBrand.current) {
        // Into the theme's brand group, made if there is none. The new brand
        // records only the settings where the file differs from this theme.
        const target = modeGroups.find((g) => g.kind === "brand")?.id ?? "brand";
        const { group, mode } = importAsMode(theme, { group: target });
        const added = useBuilderStore
          .getState()
          .modeGroups.find((g) => g.id === group)
          ?.modes.find((m) => m.id === mode);
        setPreviewSelection({ [group]: mode });
        setAddedBrand(added?.name ?? mode);
        setReplaced([]);
        setImportStatus("success");
        setImportError("");
        clearTimer.current = setTimeout(() => setImportStatus("idle"), 5000);
        return;
      }
      const changes = loadFromThemeJson(theme);
      setAddedBrand(null);
      setReplaced(changes);
      setImportStatus("success");
      setImportError("");
      // A clean load is a confirmation and can fade. A list of replaced values
      // is something to read, so it stays until the next import.
      if (changes.length === 0) {
        clearTimer.current = setTimeout(() => setImportStatus("idle"), 3000);
      }
    } catch (err) {
      setImportStatus("error");
      setImportError(err instanceof Error ? err.message : String(err));
    } finally {
      e.target.value = ""; // allow re-selecting the same file
    }
  }

  // `grey` is the "no tint" choice; everything else carries a hue.
  const isTinted = neutralMode === "custom" || neutralFamily !== "grey";

  return (
    <div className={styles.panel}>
      {/* A pre-made theme replaces the default theme's settings. While the panel
          edits a brand or a density, the button goes back to the default theme,
          where the cards are. The colour mode shown stays. */}
      {editScope ? (
        <Button
          size="sm"
          intent="secondary"
          onClick={() =>
            switchTheme(
              Object.fromEntries(
                modeGroups.filter((g) => g.id !== COLOR_GROUP_ID).map((g) => [g.id, g.default]),
              ),
            )
          }
        >
          Start from a pre-made theme
        </Button>
      ) : (
        <PresetGallery />
      )}

      {/* ── Brand Color ─────────────────────────────────────────────────── */}
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Brand color</h3>
        <FamilySelect
          label="Brand family"
          options={BRAND_OPTIONS}
          value={brandMode === "custom" ? CUSTOM : brandFamily}
          swatch={brandMode === "custom" ? brandHex : (brandRamp[brandShade]?.hex ?? brandHex)}
          onValueChange={setBrandFamily}
        />

        <ColorPicker
          size="sm"
          label="Or use a custom color"
          format="hex"
          value={brandHex}
          onValueChange={(v) => isHex(v) && setBrandColor(v)}
        />
      </section>

      {/* ── Primary Shade ───────────────────────────────────────────────── */}
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Accessible Shades</h3>
        <PrimaryShadeSelector
          ramp={brandRamp}
          neutralRamp={neutralRamp}
          selectedShade={brandShade}
          standard={contrastStandard}
          onSelect={setBrandShade}
          onStandardChange={setContrastStandard}
        />
      </section>

      {/* ── Neutral & Surface Tint ──────────────────────────────────────── */}
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Neutral &amp; surface tint</h3>
        <FamilySelect
          label="Neutral family"
          options={NEUTRAL_OPTIONS}
          value={neutralMode === "custom" ? CUSTOM : neutralFamily}
          swatch={neutralRamp[NEUTRAL_SWATCH_STEP]?.hex ?? neutralHex}
          onValueChange={setNeutralFamily}
        />

        <ColorPicker
          size="sm"
          label="Or use a custom color"
          format="hex"
          value={neutralHex}
          onValueChange={(v) => isHex(v) && setNeutralColor(v)}
        />

        {/* Grey is achromatic, so strength has nothing to act on and the surfaces
            are just the stock ramp — both controls would be inert. */}
        {isTinted && (
          <>
            <Range
              label="Tint strength"
              size="sm"
              value={neutralTint}
              min={MIN_NEUTRAL_TINT}
              max={MAX_NEUTRAL_TINT}
              // One step per percent of the maximum, so the label moves in whole
              // percents and both ends (10% and 100%) sit on the step grid.
              step={MAX_NEUTRAL_TINT / 100}
              formatValue={(v) => `${Math.round((v / MAX_NEUTRAL_TINT) * 100)}%`}
              onValueChange={setNeutralTint}
            />

            <SurfacePreview ramp={neutralRamp} />
          </>
        )}
      </section>

      <AdvancedColors />

      {/* ── Import Theme ────────────────────────────────────────────────── */}
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Import theme</h3>
        <p className={styles.hint}>
          Load a <code>theme.json</code> back into the builder: a previous export, or one
          round-tripped from Figma via the <strong>UI Organized - Theme Import</strong> plugin.
          Colors, type, border width and shadow edited in Figma come back with it. Other
          variables, such as spacing steps, are derived again.
        </p>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={handleImport}
        />
        <div className={styles.importActions}>
          <Button
            intent="secondary"
            size="sm"
            onClick={() => {
              asBrand.current = false;
              fileRef.current?.click();
            }}
          >
            Load theme.json…
          </Button>
          <Button
            intent="secondary"
            size="sm"
            onClick={() => {
              asBrand.current = true;
              fileRef.current?.click();
            }}
          >
            Add as a brand…
          </Button>
        </div>
        <p className={styles.hint}>
          <strong>Add as a brand</strong> keeps this theme and adds the file as another brand
          of it, recording only the settings that differ.
        </p>
        {/* Always mounted, so the outcome is announced when it changes. */}
        <div role="status">
          {importStatus === "success" && addedBrand !== null && (
            <p className={styles.importSuccess}>
              ✓ Added {addedBrand} as a brand. The preview shows it; pick it under Editing to
              change it.
            </p>
          )}
          {importStatus === "success" &&
            addedBrand === null &&
            (replaced.length === 0 ? (
              <p className={styles.importSuccess}>✓ Theme loaded into the builder.</p>
            ) : (
              <ReplacedNotice changes={replaced} />
            ))}
          {importStatus === "error" && (
            <p className={styles.importError}>
              <strong>Couldn't load:</strong> {importError}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
