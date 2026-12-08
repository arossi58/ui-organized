import { useState } from "react";
import { Link } from "react-router-dom";
import { Input, SegmentedControl } from "@ui-organized/react";
import {
  COLOR_GROUP_ID,
  attributeFor,
  canonicalGroups,
  modeSwitchSnippet,
} from "@ui-organized/tokens/theme-document";
import { useBuilderStore, type ExportDefaultMode } from "../state/themeState";
import { brandColorModes } from "../state/colorModes";
import { useExport } from "../hooks/useExport";
import { isLightDark } from "../utils/buildConfig";
import { BUNDLE_FILES } from "../utils/bundle";
import { SavedThemes } from "./SavedThemes";
import { ThemeCssDialog } from "./ThemeCssDialog";
import styles from "./ExportPanel.module.css";

const DEFAULT_MODES: Array<{ value: ExportDefaultMode; label: string }> = [
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
  { value: "system", label: "System" },
];

/**
 * A theme with modes: each group's attribute and default, and how a page
 * switches. Which mode a page starts in is each group's default, set in Modes.
 */
function ModesSummary() {
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const groups = canonicalGroups(modeGroups);
  const { html, js } = modeSwitchSnippet(groups);
  return (
    <section className={styles.section}>
      <h3 className={styles.sectionTitle}>Modes</h3>
      <ul className={styles.steps}>
        {groups.map((g) => {
          const def = g.modes.find((m) => m.id === g.default);
          const followers = g.modes.filter((m) => m.media).length;
          return (
            <li key={g.id}>
              <strong>{g.id === COLOR_GROUP_ID ? "Color" : g.name}</strong>, <code>{attributeFor(g.id)}</code>:{" "}
              {g.modes.length} modes, {def?.name ?? g.default} by default
              {followers > 0 &&
                `, ${followers === 1 ? "one follows" : `${followers} follow`} a media query`}
            </li>
          );
        })}
      </ul>
      <p className={styles.hint}>
        A page starts in each group&rsquo;s default. To switch, set an attribute on{" "}
        <code>&lt;html&gt;</code>, or on any element for that part of the page:
      </p>
      <pre className={styles.codeBlock}>{`${html}\n\n${js}`}</pre>
    </section>
  );
}

export function ExportPanel() {
  const { themeName, setThemeName, exportDefaultMode, setExportDefaultMode } =
    useBuilderStore();
  const lightDark = useBuilderStore(isLightDark);
  // A page can start only in a scheme the default brand comes in.
  const modeGroups = useBuilderStore((s) => s.modeGroups);
  const schemes = brandColorModes(modeGroups).map((m) => m.scheme);
  const defaultModes = DEFAULT_MODES.map((item) => ({
    ...item,
    disabled: !schemes.includes(item.value === "dark" ? "dark" : "light"),
  }));
  const { exportBundle } = useExport();
  const [status, setStatus] = useState<"idle" | "busy" | "success" | "error">("idle");
  const [errors, setErrors] = useState<string[]>([]);

  async function handleExport() {
    setStatus("busy");
    const result = await exportBundle();
    if (result.ok) {
      setStatus("success");
      setErrors([]);
      setTimeout(() => setStatus("idle"), 3000);
    } else {
      setStatus("error");
      setErrors(result.errors ?? []);
    }
  }

  return (
    <div className={styles.panel}>
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Export theme</h3>
        <p className={styles.hint}>
          Download a theme bundle: one config, the files derived from it, and a README.
        </p>
        <ul className={styles.steps}>
          {BUNDLE_FILES.map((file) => (
            <li key={file.name}>
              <code>{file.name}</code>: {file.description}
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.section}>
        <Input
          size="sm"
          label="Theme name"
          value={themeName}
          onChange={(e) => setThemeName(e.target.value)}
          placeholder="My Theme"
        />
      </section>

      <section className={styles.section}>
        {/* SegmentedControl takes no visible label, so this one names it for
            sighted readers and `aria-label` does the same for assistive tech. */}
        <span className="field__label" aria-hidden="true">
          Default mode
        </span>
        <SegmentedControl
          size="sm"
          aria-label="Default mode"
          items={defaultModes}
          value={exportDefaultMode}
          onValueChange={(v) => setExportDefaultMode(v as ExportDefaultMode)}
        />
      </section>

      {!lightDark && <ModesSummary />}

      <button
        className={styles.downloadBtn}
        onClick={handleExport}
        type="button"
        disabled={status === "busy"}
      >
        {status === "busy" ? "Packaging…" : "Download theme bundle (.zip)"}
      </button>

      {/* The preview always shows the example app, so the stylesheet itself is
          read here, on demand. */}
      <ThemeCssDialog />

      {status === "success" && (
        <div className={styles.successMsg}>
          ✓ Theme exported.
        </div>
      )}

      {status === "error" && (
        <div className={styles.errorBox}>
          <strong>Export failed:</strong>
          <ul className={styles.errorList}>
            {errors.map((e, i) => <li key={i}>{e}</li>)}
          </ul>
        </div>
      )}

      <SavedThemes />

      {/* The setup steps live in the docs, once, rather than drifting here. */}
      <section className={styles.section}>
        <h3 className={styles.sectionTitle}>Use your theme</h3>
        <ul className={styles.steps}>
          <li>
            <Link to="/docs/get-started#add-your-theme">Apply the theme</Link> with the CLI or
            by hand.
          </li>
          <li>
            <Link to="/docs/get-started#set-up-icons">Set up icons</Link> for the library you
            picked.
          </li>
          <li>
            <Link to="/docs/get-started#load-the-fonts">Load the fonts</Link> your theme names.
          </li>
          <li>
            <Link to="/docs/theming#design-code">Bring it into Figma</Link> and back.
          </li>
        </ul>
      </section>
    </div>
  );
}
