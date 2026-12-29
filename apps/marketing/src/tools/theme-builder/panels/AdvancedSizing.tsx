import { Button, ColorPicker, Range } from "@ui-organized/react";
import { ADVANCED_DEFAULTS } from "@ui-organized/tokens/theme-document";
import { semanticColorMap } from "@ui-organized/utils";
import { SHAPE_LIMITS, useBuilderStore } from "../state/themeState";
import { autoPopupRadius, type ShapeInputs } from "../utils/semanticMapping";
import { Advanced, LabeledSegments } from "./Advanced";
import styles from "./Advanced.module.css";

const SHAPES = [
  { value: "square", label: "Square" },
  { value: "rounded", label: "Rounded" },
  { value: "pill", label: "Pill" },
];
const SIZES = [
  { value: "compact", label: "Compact" },
  { value: "default", label: "Default" },
  { value: "comfortable", label: "Roomy" },
];
const SHADOW = [
  ["shadowX", "Shadow across"],
  ["shadowY", "Shadow down"],
  ["shadowBlur", "Shadow blur"],
] as const;
const SHADOW_COLOR = "--color-shadow";
const px = (v: number) => `${v}px`;

/** The shape of controls, popups, borders and shadows, beyond the two scales. */
export function AdvancedSizing() {
  const state = useBuilderStore();
  const { setShape, setColorOverride, previewMode, colorOverrides } = state;
  const auto = state.popupRadius === "auto";
  const shadowColor =
    colorOverrides[previewMode]?.[SHADOW_COLOR] ?? semanticColorMap[previewMode][SHADOW_COLOR]!;
  const shadowChanged =
    SHADOW.some(([key]) => state[key] !== ADVANCED_DEFAULTS[key]) ||
    [colorOverrides.light, colorOverrides.dark].some((o) => o?.[SHADOW_COLOR]);
  const changed =
    (["controlShape", "controlSize", "popupRadius", "borderWidth"] as const).filter(
      (key) => state[key] !== ADVANCED_DEFAULTS[key],
    ).length + (shadowChanged ? 1 : 0);

  return (
    <Advanced title="Advanced sizing" changed={changed}>
      <LabeledSegments
        label="Control shape"
        items={SHAPES}
        value={state.controlShape}
        onValueChange={(v) => setShape({ controlShape: v as ShapeInputs["controlShape"] })}
      />
      <LabeledSegments
        label="Control size"
        items={SIZES}
        value={state.controlSize}
        onValueChange={(v) => setShape({ controlSize: v as ShapeInputs["controlSize"] })}
      />
      <div className={styles.withReset}>
        <Range
          label="Popup radius"
          size="sm"
          value={auto ? autoPopupRadius(state.controlShape, state.borderRadius) : +state.popupRadius}
          min={0}
          max={48}
          step={1}
          formatValue={(v) => (auto ? `Automatic, ${v}px` : px(v))}
          onValueChange={(popupRadius) => setShape({ popupRadius })}
        />
        {!auto && (
          <Button size="sm" intent="ghost" onClick={() => setShape({ popupRadius: "auto" })}>
            Match the control shape
          </Button>
        )}
      </div>
      <Range
        label="Border width"
        size="sm"
        value={state.borderWidth}
        min={SHAPE_LIMITS.borderWidth[0]}
        max={SHAPE_LIMITS.borderWidth[1]}
        step={0.5}
        formatValue={px}
        onValueChange={(borderWidth) => setShape({ borderWidth })}
      />
      {SHADOW.map(([key, label]) => (
        <Range
          key={key}
          label={label}
          size="sm"
          value={state[key]}
          min={SHAPE_LIMITS[key][0]}
          max={SHAPE_LIMITS[key][1]}
          step={1}
          formatValue={px}
          onValueChange={(v) => setShape({ [key]: v })}
        />
      ))}
      <div className={styles.withReset}>
        <ColorPicker
          size="sm"
          label={`Shadow color, ${previewMode} mode`}
          format="rgba"
          value={shadowColor}
          onValueChange={(v) => v !== shadowColor && setColorOverride(previewMode, SHADOW_COLOR, v)}
        />
        {shadowChanged && (
          <Button
            size="sm"
            intent="ghost"
            onClick={() => {
              const { shadowX, shadowY, shadowBlur } = ADVANCED_DEFAULTS;
              setShape({ shadowX, shadowY, shadowBlur });
              if (colorOverrides.light?.[SHADOW_COLOR]) setColorOverride("light", SHADOW_COLOR, null);
              if (colorOverrides.dark?.[SHADOW_COLOR]) setColorOverride("dark", SHADOW_COLOR, null);
            }}
          >
            Reset the shadow
          </Button>
        )}
      </div>
    </Advanced>
  );
}
