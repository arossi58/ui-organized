import { useEffect, useRef, type CSSProperties, type ComponentType } from "react";
import { useShallow } from "zustand/react/shallow";
import {
  Card,
  Clipboard,
  DescriptionList,
  Icon,
  PageHeader,
  SectionHeader,
  Tag,
  Tooltip,
  getIconSet,
  internalGlyph,
  toNativeName,
  useIconConfig,
  useToastManager,
  type IconLibrary,
} from "@ui-organized/react";
import { useBuilderStore, type StyleGuideSection } from "../../../state/themeState";
import { usePreviewProperties } from "../../usePreviewProperties";
import { COMPANY } from "../data";
import styles from "./StyleGuidePage.module.css";

/**
 * Mossway's brand portal: the foundations a designer or engineer looks up.
 *
 * It is also the builder's readout. The sidebar sets inputs (a base size, a
 * ratio, a radius unit); this page draws what they resolve to, read from the
 * same state the theme is built from, so it is always the live theme.
 */

type LooseStyle = CSSProperties & Record<`--${string}`, string>;

// ─── Section focus ────────────────────────────────────────────────────────────
// The sidebar's "See … in the style guide" links ask for a section. The request
// carries a nonce, so remember the last one handled: arriving here from the app's
// own nav later must not replay an old request.
let handledNonce = 0;

function useSectionFocus() {
  const focus = useBuilderStore((s) => s.styleGuideFocus);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!focus || focus.nonce <= handledNonce) return;
    // A frame later: the shell scrolls a newly shown page to its top in the
    // same commit, and that must land first. Marked handled only once it runs,
    // so an effect cleaned up before then (StrictMode does this on mount) tries
    // again rather than dropping the request.
    const id = requestAnimationFrame(() => {
      handledNonce = focus.nonce;
      const target = rootRef.current?.querySelector<HTMLElement>(`[data-section="${focus.section}"]`);
      const main = target?.closest("main");
      if (!target || !main) return;
      const offset = target.getBoundingClientRect().top - main.getBoundingClientRect().top;
      main.scrollTo({ top: main.scrollTop + offset - 24, behavior: "smooth" });
    });
    return () => cancelAnimationFrame(id);
  }, [focus]);

  return rootRef;
}

function Section({
  id,
  title,
  description,
  children,
}: {
  id: StyleGuideSection;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className={styles.section} data-section={id} aria-labelledby={`sg-${id}`}>
      <SectionHeader id={`sg-${id}`} title={title} description={description} headingLevel={2} />
      {children}
    </section>
  );
}

// ─── Colour ───────────────────────────────────────────────────────────────────

const COLOR_GROUPS: { name: string; roles: { token: string; label: string }[] }[] = [
  {
    name: "Brand",
    roles: [
      { token: "interactive-primary-default", label: "Primary" },
      { token: "interactive-primary-hover", label: "Primary hover" },
      { token: "interactive-primary-active", label: "Primary pressed" },
      { token: "interactive-contents", label: "On primary" },
    ],
  },
  {
    name: "Surfaces",
    roles: [
      { token: "surface-base", label: "Base" },
      { token: "surface-primary", label: "Primary" },
      { token: "surface-secondary", label: "Secondary" },
      { token: "surface-overlay-primary", label: "Overlay" },
    ],
  },
  {
    name: "Content",
    roles: [
      { token: "content-primary", label: "Primary" },
      { token: "content-secondary", label: "Secondary" },
      { token: "content-tertiary", label: "Tertiary" },
      { token: "border-primary", label: "Border" },
    ],
  },
  {
    name: "Status",
    roles: [
      { token: "status-info", label: "Info" },
      { token: "status-success", label: "Success" },
      { token: "status-caution", label: "Caution" },
      { token: "status-error", label: "Error" },
    ],
  },
];

function ColorSection() {
  const vars = usePreviewProperties();
  const toast = useToastManager();

  return (
    <Section
      id="color"
      title="Colour"
      description="Roles, not raw colours: every surface and control asks for a role, so a new brand colour flows everywhere at once. Select a swatch to copy its value."
    >
      <div className={styles.colorGroups}>
        {COLOR_GROUPS.map((group) => (
          <Card key={group.name} padding="md" className={styles.colorCard}>
            <h3 className={styles.groupTitle}>{group.name}</h3>
            <ul className={styles.swatches}>
              {group.roles.map((role) => {
                const cssVar = `--color-${role.token}`;
                const value = vars[cssVar as `--${string}`] ?? "";
                return (
                  <li key={role.token}>
                    <Tooltip content={`var(${cssVar})`}>
                      <button
                        type="button"
                        className={styles.swatch}
                        aria-label={`${group.name} ${role.label}, ${value}. Copy`}
                        onClick={() => {
                          void navigator.clipboard?.writeText(value).catch(() => {});
                          toast.add({ title: `Copied ${value}`, description: `${group.name} ${role.label.toLowerCase()}`, type: "success" });
                        }}
                      >
                        <span className={styles.swatchChip} style={{ background: `var(${cssVar})` }} aria-hidden="true" />
                        <span className={styles.swatchText}>
                          <span className={styles.swatchLabel}>{role.label}</span>
                          <span className={styles.swatchValue}>{value}</span>
                        </span>
                      </button>
                    </Tooltip>
                  </li>
                );
              })}
            </ul>
          </Card>
        ))}
      </div>
    </Section>
  );
}

// ─── Type ─────────────────────────────────────────────────────────────────────

const HEADING_STEPS = ["display-xlarge", "display-large", "display-medium", "heading-large", "heading-medium", "heading-small"];
const BODY_STEPS = ["body-large", "body-medium", "body-small", "caption"];
const WEIGHT_ROLES = ["default", "emphasis", "strong", "heavy"] as const;
/** Body text below this size is hard to read. */
const MIN_READABLE_SIZE = 10;

function TypeSection() {
  const { sizes, leadings, headingFamily, bodyFamily, headingWeights, bodyWeights } = useBuilderStore(
    useShallow((s) => ({
      sizes: s.preview.typeScaleSteps,
      leadings: s.preview.leadingSteps,
      headingFamily: s.preview.headingFamily,
      bodyFamily: s.preview.bodyFamily,
      headingWeights: s.preview.headingWeights,
      bodyWeights: s.preview.bodyWeights,
    })),
  );

  const row = (step: string, role: "heading" | "body") => {
    const size = sizes[step] ?? 0;
    const leading = leadings[step] ?? 0;
    const ratio = size ? +(leading / size).toFixed(2) : 0;
    const tooSmall = role === "body" && size < MIN_READABLE_SIZE;
    return (
      <tr key={step}>
        <th scope="row" className={styles.stepCell}>
          <span className={styles.stepName}>{step}</span>
          <span className={styles.stepMetrics}>
            {size}px / {leading}px · {ratio}×
          </span>
          {tooSmall && (
            <Tag variant="caution" size="sm">
              Below 10px
            </Tag>
          )}
        </th>
        <td
          className={styles.sample}
          style={{
            fontFamily: `var(--type-font-${role})`,
            fontSize: `var(--type-size-${step})`,
            lineHeight: `var(--type-leading-${step})`,
            fontWeight: `var(--type-weight-${role}-${role === "heading" ? "strong" : "default"})`,
          }}
        >
          {role === "body"
            ? "Water once a fortnight and the Pod does the rest, from the first sprout to the last harvest."
            : step.startsWith("display")
              ? "Fresh herbs"
              : "Fresh herbs on your counter"}
        </td>
      </tr>
    );
  };

  return (
    <Section
      id="type"
      title="Typography"
      description="Two families and one scale. Headings and display sizes use the heading face; everything people read at length uses the body face."
    >
      <div className={styles.faces}>
        {([
          ["heading", headingFamily, headingWeights],
          ["body", bodyFamily, bodyWeights],
        ] as const).map(([role, family, weights]) => (
          <Card key={role} padding="md" className={styles.faceCard}>
            <span className={styles.faceRole}>{role === "heading" ? "Heading" : "Body"}</span>
            <span className={styles.faceSpecimen} style={{ fontFamily: `var(--type-font-${role})` }} aria-hidden="true">
              Aa
            </span>
            <span className={styles.faceName}>{family}</span>
            <DescriptionList
              size="sm"
              layout="inline"
              items={WEIGHT_ROLES.map((w) => ({
                term: w[0]!.toUpperCase() + w.slice(1),
                details: (
                  <span style={{ fontFamily: `var(--type-font-${role})`, fontWeight: `var(--type-weight-${role}-${w})` }}>
                    {weights[w]}
                  </span>
                ),
              }))}
            />
          </Card>
        ))}
      </div>

      <Card padding="none" className={styles.scaleCard}>
        <table className={styles.scale}>
          <caption className={styles.visuallyHidden}>Type scale: size and line height of every step</caption>
          <thead>
            <tr>
              <th scope="col">Step</th>
              <th scope="col">Sample</th>
            </tr>
          </thead>
          <tbody>
            {HEADING_STEPS.map((s) => row(s, "heading"))}
            {BODY_STEPS.map((s) => row(s, "body"))}
          </tbody>
        </table>
      </Card>
    </Section>
  );
}

// ─── Spacing and radius ───────────────────────────────────────────────────────

function SpacingSection() {
  const spacing = useBuilderStore((s) => s.preview.spacingScale);
  return (
    <Section
      id="spacing"
      title="Spacing"
      description="One base unit, multiplied. Gaps, padding and layout all step through this scale, so changing the unit tightens or loosens every screen together."
    >
      <Card padding="md">
        <ul className={styles.spacingList}>
          {Object.entries(spacing).map(([key, px]) => (
            <li key={key} className={styles.spacingRow}>
              <code className={styles.token}>{key}</code>
              <span className={styles.px}>{px}px</span>
              <span className={styles.spacingTrack} aria-hidden="true">
                <span className={styles.spacingBar} style={{ width: `min(var(--spacing-${key}), 100%)` } as LooseStyle} />
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </Section>
  );
}

function RadiusSection() {
  const radius = useBuilderStore((s) => s.preview.borderRadius);
  return (
    <Section
      id="radius"
      title="Corner radius"
      description="Small radii for controls, larger ones for cards and sheets. Every corner in the product comes from this scale."
    >
      <div className={styles.radiusGrid}>
        {Object.entries(radius).map(([key, px]) => {
          const full = px >= 9999;
          const cssVar = `--border-${key}`;
          return (
            <div key={key} className={styles.radiusCell}>
              <span className={styles.radiusSwatch} style={{ borderRadius: `var(${cssVar})` }} aria-hidden="true" />
              <code className={styles.token}>{key}</code>
              <span className={styles.px}>{full ? "full" : `${px}px`}</span>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

// ─── Icons ────────────────────────────────────────────────────────────────────

/** Lucide and Tabler set `displayName`; Heroicons are `forwardRef`s of a named function. */
function nativeLabel(library: IconLibrary, component: ComponentType<any>): string {
  const c = component as ComponentType<any> & { render?: { name?: string } };
  const exportName = c.displayName ?? c.render?.name ?? c.name ?? "";
  return exportName ? toNativeName(library, exportName) : "";
}

/**
 * The glyphs the components themselves draw, in whichever library is active.
 * Each is labelled with that library's own name for it.
 */
function useGlyphs() {
  const { library, icons } = useIconConfig();
  const set = icons ?? getIconSet(library);
  if (!set) return [];
  const all = Object.entries(set.outline).map(([glyph, component]) => ({
    component: component as ComponentType<any>,
    // Drawn through the glyph, so the adapter's own size and stroke props apply.
    icon: internalGlyph(glyph as Parameters<typeof internalGlyph>[0]),
    label: nativeLabel(set.library, component as ComponentType<any>),
  }));
  // Two glyphs can share one icon (Heroicons draws undo and rotate-ccw alike).
  return all.filter((g, i) => all.findIndex((o) => o.component === g.component) === i);
}

const SIZE_STEPS = [12, 14, 16, 18, 20, 24, 32, 48];

function IconsSection() {
  const glyphs = useGlyphs();
  const { library, style, strokeAdjustment, baseSize, baseStroke } = useIconConfig();
  const scale = glyphs.slice(0, 6);
  const libraryName = { lucide: "Lucide", tabler: "Tabler Icons", heroicons: "Heroicons" }[library];

  return (
    <Section
      id="icons"
      title="Icons"
      description={`${libraryName}, ${style}. Icons are drawn at a reference size; with dynamic stroke on, smaller sizes get a heavier line and larger ones a lighter line, so every size looks the same weight.`}
    >
      <div className={styles.iconLayout}>
        <Card padding="md">
          <DescriptionList
            size="sm"
            divided
            items={[
              { term: "Library", details: libraryName },
              { term: "Style", details: style === "solid" ? "Solid" : "Outline" },
              { term: "Reference", details: `${baseSize}px at ${baseStroke} stroke` },
              { term: "Dynamic stroke", details: strokeAdjustment ? "On" : "Off" },
            ]}
          />
        </Card>
        <Card padding="md" className={styles.sizeCard}>
          <table className={styles.sizeTable}>
            <caption className={styles.visuallyHidden}>The same icons at every size</caption>
            <tbody>
              {SIZE_STEPS.map((size) => (
                <tr key={size}>
                  <th scope="row" className={styles.px}>
                    {size}px
                  </th>
                  <td className={styles.sizeIcons}>
                    {scale.map(({ label, icon }) => (
                      <Icon key={label} name={icon} size={size} />
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      <Card padding="md">
        <h3 className={styles.groupTitle}>In the components</h3>
        <ul className={styles.iconGrid}>
          {glyphs.map(({ label, icon }) => (
            <li key={label} className={styles.iconCell}>
              <Icon name={icon} size={20} />
              <code className={styles.iconLabel}>{label}</code>
            </li>
          ))}
        </ul>
      </Card>
    </Section>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export function StyleGuidePage() {
  const rootRef = useSectionFocus();

  return (
    <div className={styles.root} ref={rootRef}>
      <PageHeader
        title="Style guide"
        description={`${COMPANY.name}'s brand foundations, drawn from the live theme. Use them in the store, the site, the app and every email.`}
        actions={
          <Clipboard
            className={styles.install}
            size="sm"
            label="Theme package"
            value="npm install @mossway/theme"
          />
        }
      />
      <ColorSection />
      <TypeSection />
      <SpacingSection />
      <RadiusSection />
      <IconsSection />
    </div>
  );
}
