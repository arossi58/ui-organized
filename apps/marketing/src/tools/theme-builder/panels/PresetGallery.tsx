import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { Button } from "@ui-organized/react";
import { INITIAL_INPUTS, useBuilderStore } from "../state/themeState";
import { deriveTheme, type ThemeInputs } from "../state/deriveTheme";
import { THEME_PRESETS, type ThemePreset } from "../state/presets";
import { loadGoogleFont } from "../hooks/useGoogleFonts";
import { computeAllPreviewVars } from "../utils/semanticMapping";
import styles from "./PresetGallery.module.css";

/** A preset's own variables, so its card is drawn by the theme it stands for. */
function presetVars(preset: ThemePreset, mode: "light" | "dark"): CSSProperties {
  const theme = deriveTheme({ ...INITIAL_INPUTS, ...preset.inputs });
  return computeAllPreviewVars({
    ...theme,
    shape: theme,
    colorOverrides: theme.colorOverrides[mode],
    mode,
  }) as CSSProperties;
}

/** The pre-made themes, each drawn in its own tokens. Picking one can be undone. */
export function PresetGallery() {
  const mode = useBuilderStore((s) => s.previewMode);
  const applyPreset = useBuilderStore((s) => s.applyPreset);
  const base = useBuilderStore((s) => s.base);
  const [last, setLast] = useState<{ name: string; base: ThemeInputs; undo: () => void } | null>(
    null,
  );
  // Undoing puts back everything from before the pick, so it's offered only
  // until the theme is edited: later it would take those edits with it.
  const applied = last?.base === base ? last : null;
  const pick = (preset: ThemePreset) => {
    const undo = applyPreset(preset);
    setLast({ name: preset.name, base: useBuilderStore.getState().base, undo });
  };
  // Each card is set in its own fonts. The same weights the preview asks for
  // once a theme is picked, so picking one fetches nothing new.
  useEffect(() => {
    for (const { inputs } of THEME_PRESETS) {
      if (inputs.headingFamily) loadGoogleFont(inputs.headingFamily, inputs.headingFontAvailable!);
      if (inputs.bodyFamily) loadGoogleFont(inputs.bodyFamily, inputs.bodyFontAvailable!);
    }
  }, []);
  const samples = useMemo(
    () => THEME_PRESETS.map((preset) => ({ preset, vars: presetVars(preset, mode) })),
    [mode],
  );

  return (
    <section className={styles.section} aria-labelledby="preset-gallery-title">
      <h3 id="preset-gallery-title" className={`${styles.title} text-strong-body-medium`}>
        Start from a theme
      </h3>
      <ul className={styles.grid}>
        {samples.map(({ preset, vars }) => (
          <li key={preset.id}>
            <button type="button" className={styles.card} onClick={() => pick(preset)}>
              <span className={styles.sample} style={vars} aria-hidden="true">
                <span className={styles.popup}>
                  <span className={styles.heading}>Aa</span>
                  <span className={styles.controls}>
                    <span className={styles.primary}>Save</span>
                    <span className={styles.outline}>Edit</span>
                  </span>
                </span>
              </span>
              <span className={styles.name}>{preset.name}</span>
              <span className={styles.description}>{preset.description}</span>
            </button>
          </li>
        ))}
      </ul>
      <div role="status" className={styles.status}>
        {applied && (
          <>
            <span>{applied.name} applied. Your brands and densities are kept.</span>
            <Button
              size="sm"
              intent="ghost"
              onClick={() => {
                applied.undo();
                setLast(null);
              }}
            >
              Undo
            </Button>
          </>
        )}
      </div>
    </section>
  );
}
