import { useId, useMemo, useState } from "react";
import { TriangleAlert } from "lucide-react";
import { Button, ColorPicker, Icon, Select } from "@ui-organized/react";
import {
  getAuthoredFamily,
  resolveSemanticRefs,
  semanticColorMap,
  type ColorRamp,
  type SemanticRef,
} from "@ui-organized/utils";
import { useBuilderStore } from "../state/themeState";
import { brandColorModes, brandGroup } from "../state/colorModes";
import { COLOR_ROLE_GROUPS, contrastProblems, roleLabel, type ColorRole } from "../utils/colorRoles";
import { Advanced, LabeledSegments } from "./Advanced";
import styles from "./Advanced.module.css";

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const GROUP_OPTIONS = COLOR_ROLE_GROUPS.map((g) => ({ value: g.id, label: g.label }));

/** The family a "family.step" reference names; the map writes the theme's neutral as `grey`. */
const familyOf = (ref: string | undefined) => /^([a-z]+)\.\d+$/.exec(ref ?? "")?.[1];
const FAMILY_LABEL: Record<string, string> = { grey: "Neutral", brand: "Brand" };
const familyLabel = (family: string) => FAMILY_LABEL[family] ?? titleCase(family);

const hexOf = (ref: SemanticRef) => (ref.kind === "alias" ? ref.hex : ref.value);
/** The resolver names the neutral ramp by its role; an override names it `grey`. */
const refFamily = (group: string) => (group === "neutral" ? "grey" : group);

function RoleEditor({
  role,
  current,
  colors,
  ramps,
  onChange,
  changed,
}: {
  role: ColorRole;
  current: SemanticRef;
  colors: Record<string, string>;
  ramps: { brand: ColorRamp; grey: ColorRamp };
  onChange: (value: string | null) => void;
  changed: boolean;
}) {
  const scheme = useBuilderStore((s) => s.previewMode);
  // The neutral, the brand, and the family the role comes from when it is
  // neither: a status keeps its own hue one click away.
  const own = familyOf(semanticColorMap[scheme][role.token]);
  const families = [...new Set(["grey", "brand", ...(own ? [own] : [])])];
  const active = current.kind === "alias" ? refFamily(current.group) : undefined;
  if (active && !families.includes(active)) families.push(active);
  const [picked, setPicked] = useState<string | null>(null);
  const family = picked ?? active ?? "grey";
  const ramp = family === "brand" || family === "grey" ? ramps[family] : getAuthoredFamily(family);
  const problems = contrastProblems(role.token, colors);

  return (
    <div className={styles.editor}>
      <LabeledSegments
        label="Ramp"
        items={families.map((f) => ({ value: f, label: familyLabel(f) }))}
        value={family}
        onValueChange={setPicked}
      />
      <div className={styles.ramp} role="group" aria-label={`${familyLabel(family)} shades`}>
        {Object.entries(ramp)
          .sort(([a], [b]) => Number(a) - Number(b))
          .map(([step, { hex }]) => (
            <button
              key={step}
              type="button"
              className={styles.step}
              style={{ backgroundColor: hex }}
              title={`${familyLabel(family)} ${step} · ${hex}`}
              aria-label={`${familyLabel(family)} ${step}`}
              aria-pressed={
                current.kind === "alias" && active === family && current.step === step
              }
              onClick={() => onChange(`${family}.${step}`)}
            />
          ))}
      </div>
      <ColorPicker
        size="sm"
        label="Or use a custom color"
        format="hex"
        value={hexOf(current)}
        onValueChange={(v) => /^#[0-9a-f]{6}$/i.test(v) && v !== hexOf(current) && onChange(v)}
      />
      {problems.length > 0 && (
        <ul className={styles.warnings}>
          {problems.map((p) => (
            <li key={`${p.fg} ${p.bg}`}>
              <strong>{p.ratio.toFixed(1)}:1</strong> for {roleLabel(p.fg).toLowerCase()} on{" "}
              {roleLabel(p.bg).toLowerCase()}. It needs {p.min}:1.
            </li>
          ))}
        </ul>
      )}
      {changed && (
        <Button size="sm" intent="ghost" onClick={() => onChange(null)}>
          Reset to automatic
        </Button>
      )}
    </div>
  );
}

/**
 * Every surface, border, text and status color, each on a shade of its own
 * when the theme wants one. What isn't picked here stays derived from the
 * brand and neutral. Picks are for the scheme the preview shows.
 */
export function AdvancedColors() {
  const {
    brandRamp,
    neutralRamp,
    brandShade,
    contrastStandard,
    colorOverrides,
    previewMode,
    modeGroups,
    previewSelection,
    setPreviewMode,
    setColorOverride,
    resetColorOverrides,
  } = useBuilderStore();
  const [group, setGroup] = useState(COLOR_ROLE_GROUPS[0]!.id);
  const [open, setOpen] = useState<string | null>(null);
  const id = useId();

  const overrides = colorOverrides[previewMode];
  const refs = useMemo(
    () =>
      resolveSemanticRefs(previewMode, {
        brandRamp,
        neutralRamp,
        brandShade,
        contrastStandard,
        overrides,
      }),
    [previewMode, brandRamp, neutralRamp, brandShade, contrastStandard, overrides],
  );
  const colors = useMemo(
    () => Object.fromEntries(Object.entries(refs).map(([k, ref]) => [k, hexOf(ref)])),
    [refs],
  );
  // The shadow's color is set beside the rest of the shadow, under Size.
  const count = (scheme: "light" | "dark") =>
    Object.keys(colorOverrides[scheme] ?? {}).filter((t) => t !== "--color-shadow").length;
  const changed = count("light") + count("dark");
  const brands = brandGroup(modeGroups);
  const schemes = new Set(
    brandColorModes(modeGroups, brands && previewSelection[brands.id]).map((m) => m.scheme ?? "light"),
  );
  const roles = COLOR_ROLE_GROUPS.find((g) => g.id === group)!.roles;

  return (
    <Advanced title="Advanced colors" changed={changed}>
      <LabeledSegments
        label="Color mode"
        items={(["light", "dark"] as const).map((scheme) => ({
          value: scheme,
          label: titleCase(scheme),
          disabled: !schemes.has(scheme),
        }))}
        value={previewMode}
        onValueChange={(v) => setPreviewMode(v as "light" | "dark")}
      />
      <Select
        size="sm"
        label="Colors"
        options={GROUP_OPTIONS}
        value={group}
        onValueChange={(v) => {
          setGroup(v);
          setOpen(null);
        }}
      />
      <ul className={styles.rows}>
        {roles.map((role) => {
          const ref = refs[role.token]!;
          const isChanged = overrides?.[role.token] !== undefined;
          const isOpen = open === role.token;
          const warn = isChanged && contrastProblems(role.token, colors).length > 0;
          const value =
            ref.kind === "alias" ? `${familyLabel(refFamily(ref.group))} ${ref.step}` : ref.value;
          return (
            <li key={role.token}>
              <button
                type="button"
                className={styles.row}
                aria-expanded={isOpen}
                aria-controls={isOpen ? `${id}${role.token}` : undefined}
                title={role.token}
                onClick={() => setOpen(isOpen ? null : role.token)}
              >
                <span className={styles.swatch} style={{ backgroundColor: hexOf(ref) }} />
                <span className={styles.rowName}>{role.label}</span>
                {warn && (
                  <Icon
                    name={TriangleAlert}
                    size={16}
                    aria-label="Low contrast"
                    className={styles.warningIcon}
                  />
                )}
                <span
                  className={`${styles.rowValue} ${isChanged ? styles.rowValueChanged : ""}`}
                >
                  {value}
                </span>
              </button>
              {isOpen && (
                <div id={`${id}${role.token}`}>
                  <RoleEditor
                    key={previewMode}
                    role={role}
                    current={ref}
                    colors={colors}
                    ramps={{ brand: brandRamp, grey: neutralRamp }}
                    changed={isChanged}
                    onChange={(v) => setColorOverride(previewMode, role.token, v)}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {changed > 0 && (
        <Button size="sm" intent="secondary" onClick={resetColorOverrides}>
          Reset all colors
        </Button>
      )}
    </Advanced>
  );
}
