/**
 * Theming — the three ways to re-skin the system, and the token contract that
 * says when a theme is complete.
 *
 * The "what you can override" table is generated from
 * `packages/react/token-contract.json`, which is itself derived from the
 * component CSS. A hand-written list here would drift the moment a component
 * started reading a new token — which is the exact class of bug this page
 * documents (see the header of `packages/core/src/contract.ts`).
 */
import { Tag } from "@ui-organized/react";
import { Link } from "react-router-dom";
import { type DocFramework } from "@ui-organized/code-connect/browser";
import { getAuthoredFamily, getCoreFamily, relativeLuminance } from "@ui-organized/utils";
import { CodeBlock, DocsPageHeader, DocsProse, DocsSection } from "../components";
import { FrameworkSwitcher, useDocsFramework } from "../frameworks";
import { LINKS } from "../../lib/links";
import { THEME_PRESETS } from "../../tools/theme-builder/state/presets";
import { SETUP } from "./getStartedSnippets";
import tokenContract from "../../../../../packages/react/token-contract.json";
import styles from "../components/content.module.css";

// ─── Token families, derived from the contract ───────────────────────────────

interface Family {
  prefix: string;
  label: string;
  role: string;
  themeable: boolean;
}

/**
 * Ordered by how likely you are to touch it. `themeable: false` marks the layout
 * constants — in the contract because components read them, but not something a
 * theme has any reason to change.
 */
const FAMILIES: Family[] = [
  {
    prefix: "--color-",
    label: "--color-*",
    role: "Semantic color roles: surface, content, border, interactive, status. The only color tokens components reference.",
    themeable: true,
  },
  {
    prefix: "--type-",
    label: "--type-*",
    role: "Font families, weights, sizes and line-heights, per scale step.",
    themeable: true,
  },
  {
    prefix: "--spacing-",
    label: "--spacing-*",
    role: "The spacing scale, generated from one base unit.",
    themeable: true,
  },
  {
    prefix: "--border-radius-",
    label: "--border-radius-*",
    role: "The radius scale, generated from one base unit.",
    themeable: true,
  },
  {
    prefix: "--radius-",
    label: "--radius-*",
    role: "Component radius aliases (interactive, checkbox, status) pointing into the scale.",
    themeable: true,
  },
  {
    prefix: "--Button-",
    label: "--Button-*",
    role: "Per-size button padding, aliased onto spacing steps.",
    themeable: true,
  },
  {
    prefix: "--control-height-",
    label: "--control-height-*",
    role: "Shared control height per size, so buttons, inputs and selects line up.",
    themeable: true,
  },
  {
    prefix: "--dimension-",
    label: "--dimension-*",
    role: "Fixed layout sizes: the sidebar rail, textarea min-heights.",
    themeable: false,
  },
  {
    prefix: "--z-index-",
    label: "--z-index-*",
    role: "Stacking order for portalled overlays: anchored surfaces above dialogs, since a menu can be opened from inside one; tooltips and toasts above those.",
    themeable: false,
  },
];

const contractTokens = tokenContract.tokens as string[];

function countFor(prefix: string): number {
  return contractTokens.filter((name) => name.startsWith(prefix)).length;
}

// `--brand` and any other single token that no prefix claims.
const CLASSIFIED = new Set(
  contractTokens.filter((name) => FAMILIES.some((f) => name.startsWith(f.prefix))),
);
const UNCLASSIFIED = contractTokens.filter((name) => !CLASSIFIED.has(name));

// ─── Snippets ────────────────────────────────────────────────────────────────

const CLI_APPLY = `npx @ui-organized/cli theme ~/Downloads/my-theme.zip`;

/** The two ways to take a pre-made theme on the command line. */
const cliPreset = (framework: DocFramework) => `# in a project you have
npx @ui-organized/cli theme soft

# or as a new app's first theme
npm create @ui-organized@latest my-app -- --framework ${framework} --theme soft`;

const cliCheck = (framework: DocFramework) => `npx @ui-organized/cli theme ~/Downloads/my-theme.zip --dry-run

✓ Theme covers all ${tokenContract.tokens.length} tokens @ui-organized/${framework}'s components read
✓ Fonts declared for Oswald and Inter`;

/**
 * The stylesheet step the CLI prints, for whichever library the reader picked.
 * Taken from Get started's snippets, which the CLI's own copy is tested
 * against: the numbered imports for React, Svelte and Vue, and for Angular the
 * angular.json list, since the Angular CLI is its main path.
 */
function importsFor(framework: DocFramework): { code: string; language: string } {
  const setup = SETUP[framework];
  if (setup.stylesConfig) return { code: setup.stylesConfig.code, language: "json" };
  const numbered = setup.entry.split("\n").filter((line) => /^import '.+\/\/ \d+\./.test(line));
  return { code: numbered.join("\n"), language: "ts" };
}

const OVERRIDE = `/* src/styles/theme.css: a hand-written theme */
:root {
  /* Mode-independent: type, spacing, radius, layout constants. */
  --type-font-body: 'Inter', sans-serif;
  --spacing-space-04: 16px;
  --border-radius-04: 8px;
}

[data-theme='light'] {
  --color-surface-primary: #ffffff;
  --color-content-primary: #101010;
  --color-interactive-primary-default: #008c63;
}

[data-theme='dark'] {
  --color-surface-primary: #1a1a1a;
  --color-content-primary: #f4f4f4;
  --color-interactive-primary-default: #22c58b;
}`;

const INVERSE = `<section data-tone="inverse">
  <!-- Dark on a light page, light on a dark page. -->
</section>`;

const INVERSE_OVERRIDE = `/* Your light colours: light pages, and inverse sections on dark ones. */
[data-theme='light'],
:where(:root[data-theme='dark'], :root:not([data-theme])) [data-tone='inverse'] {
  --color-interactive-primary-default: #008c63;
}

/* Your dark colours: dark pages, and inverse sections on light ones. */
[data-theme='dark'],
:where(:root[data-theme='light']) [data-tone='inverse'] {
  --color-interactive-primary-default: #22c58b;
}`;

const BLOCK_HOOKS = `/* The site's own column, gutter and section rhythm, for every block. */
:root {
  --block-width-lg: 80rem;
  --block-gutter: clamp(1.5rem, 5vw, 4rem);
  --block-padding-md: clamp(4rem, 8vw, 7rem);
}

/* One section can differ: a tighter end, before the footer. */
.closing-section {
  --block-padding-md: 6rem 2rem;
}`;

const SECTION_HEADER_HOOKS = `/* Every SectionHeader's title in the site's display face. */
:root {
  --section-header-title-font-family: 'Fraunces', serif;
  --section-header-title-font-weight: 600;
  --section-header-title-font-size: clamp(2rem, 5vw, 3rem);
  --section-header-title-line-height: 1.15;
}`;

const VITE_PLUGIN = `// vite.config.ts
import { themePlugin } from '@ui-organized/react-vite'

export default {
  plugins: [themePlugin({ config: './theme.json' })],
}

// src/main.ts: the import is what puts the theme on the page
import 'virtual:@ui-organized/theme.css'`;

const MODE_ATTRS = `<!-- One attribute per group: on <html> for the whole page… -->
<html data-brand="acme" data-density="default" data-theme="light">

<!-- …or on any element, for that part of it -->
<aside data-brand="globex" data-theme="dark">…</aside>`;

const CLI_MODES = `# Two themes exported separately become the brands of one
npx @ui-organized/cli theme merge acme-theme.zip globex-theme.zip --group brand
npx @ui-organized/cli theme ./acme-globex-theme

# Apply fewer modes than a theme has, or start pages in another one
npx @ui-organized/cli theme ./acme-globex-theme --modes theme:light,dark
npx @ui-organized/cli theme ./acme-globex-theme --default brand:globex`;

const SET_MODE = `import { initModes, setMode } from '@ui-organized/tokens'

initModes()                 // restore last visit's choices, before first paint
setMode('brand', 'globex')  // data-brand="globex" on <html>, remembered
setMode('density', null)    // forget it: the default, or the mode a media query picks`;

const OBSERVER = `const observer = new MutationObserver(readTokens)
observer.observe(document.documentElement, {
  attributes: true,
  // data-theme, plus each other group your theme has
  attributeFilter: ['data-theme', 'data-brand', 'data-density'],
})`;

/**
 * Step 1400 of four neutrals, as authored (what `variables.css` ships) and as
 * the Theme Builder derives them (`getCoreFamily`). Computed from the palette
 * rather than typed in, so the table can't drift from it.
 */
const NEUTRAL_STEP = "1400";
const swatch = (hex: string) => ({ hex, luminance: relativeLuminance(hex).toFixed(3) });
const NEUTRALS = ["grey", "stone", "juniper", "dove"].map((family) => ({
  family,
  authored: swatch(getAuthoredFamily(family)[NEUTRAL_STEP]!.hex),
  derived: swatch(getCoreFamily(family)[NEUTRAL_STEP]!.hex),
}));

export function ThemingPage() {
  const { framework } = useDocsFramework();
  return (
    <>
      <DocsPageHeader
        title="Theming"
        lede={
          <>
            Every component reads its color, type and spacing from CSS
            properties. Generate a theme, write one by hand, or build one from
            its theme.json at bundle time.
          </>
        }
      />

      <DocsProse>
        <DocsSection title="How theming works">
          <ul>
            <li>
              <strong>Primitives</strong> are the raw scales: 37 color ramps of 24 steps
              each, plus the spacing, radius and type scales. Components never use a color
              primitive; color always goes through a semantic role. Spacing, radius and type
              steps are the exception: component CSS reads them directly (
              <code>--spacing-space-02</code>, <code>--border-radius-full</code>,{" "}
              <code>--type-size-body-medium</code>), so changing a step changes every component
              that uses it.
            </li>
            <li>
              <strong>Semantic tokens</strong> are the roles:{" "}
              <code>--color-surface-primary</code>, <code>--color-content-primary</code>,{" "}
              <code>--color-interactive-primary-default</code>. Each points at a primitive step
              and carries its own assignment per mode. This is the layer a theme re-points.
            </li>
            <li>
              <strong>Component aliases</strong> are shared decisions:{" "}
              <code>--radius-interactive</code>, <code>--control-height-md</code>,{" "}
              <code>--Button-Large-horizontal</code>.
            </li>
            <li>
              <strong>Shape tokens</strong> are optional and set the character of a theme:{" "}
              <code>--border-width</code> for every hairline, <code>--radius-popup</code> for
              panels, and <code>--shadow-x</code>, <code>--shadow-y</code>,{" "}
              <code>--shadow-blur</code> and <code>--color-shadow</code> for the one shadow
              everything raised casts. A theme without them keeps the default look.
            </li>
          </ul>
          <p>
            Because components reference roles rather than hexes, swapping the brand or neutral
            family re-flows every surface, border and control at once. See{" "}
            <Link to="/docs/foundations/color">Foundations → Color</Link> for the full palette
            and the role table.
          </p>
        </DocsSection>

        <DocsSection title="Pre-made themes">
          <p>
            Six themes come ready to use, in all four libraries. Each covers every component, the
            data table, the charts and the blocks, in light and dark.
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Theme</th>
                  <th scope="col">Look</th>
                  <th scope="col">On the command line</th>
                </tr>
              </thead>
              <tbody>
                {THEME_PRESETS.map(({ id, name, description }) => (
                  <tr key={id}>
                    <td>{name}</td>
                    <td>{description}</td>
                    <td>
                      <span className={styles.propName}>{id}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p>Name one to the CLI, and there is nothing to export or download first:</p>
          <CodeBlock code={cliPreset(framework)} language="sh" />
          <p>
            Leave <code>--framework</code> and <code>--theme</code> off and{" "}
            <code>npm create</code> asks which you want. Naming a theme works like applying an
            export: the same checks, files and steps, and naming another one later replaces it.{" "}
            <code>uiorg theme list</code> prints them all.
          </p>
          <p>
            To change one first, pick its card in the Color section of the{" "}
            <Link to="/tools/theme-builder">Theme Builder</Link>. Each is a set of the
            builder&rsquo;s own settings, so everything in it stays editable. The{" "}
            <a href="#design-code">Figma plugin</a> offers the same six.
          </p>
        </DocsSection>

        <DocsSection title="Option A: the Theme Builder">
          <p>
            Export from the <Link to="/tools">Theme Builder</Link>, then point the CLI at the
            zip. It files each export where your project keeps it, and checks the theme before
            writing anything:
          </p>
          <CodeBlock code={CLI_APPLY} language="sh" />
          <p>
            Start from a <a href="#pre-made-themes">pre-made theme</a> or from your brand color.{" "}
            <strong>Advanced colors</strong> in the Color
            section re-points any surface, border, text or status color, per color mode, and
            says when a choice falls short on contrast. <strong>Advanced sizing</strong> in the
            Size section sets the control shape and size, popup radius, border width and shadow.
          </p>
          <p>
            There is no install step: <code>npx</code> fetches it, and it has no dependencies
            of its own. Add <code>--dry-run</code> to see the plan and the findings without
            writing. It updates the <code>theme.css</code> your app imports; when a project has
            several and none is imported, it asks for <code>--out &lt;dir&gt;</code> rather than
            pick one.
          </p>
          <p>
            Fonts and the default mode belong in the page's <code>&lt;head&gt;</code>, which the
            CLI leaves alone unless the page asks. Put <code>&lt;!-- uiorg:head --&gt;</code> and{" "}
            <code>&lt;!-- /uiorg:head --&gt;</code> inside it, and the CLI writes the theme's font
            links and <code>data-theme</code> between them. <code>uiorg theme sync</code> does
            only that, from the theme already in the project. An app made with{" "}
            <Link to="/docs/get-started#start-from-a-template">a template</Link> has the markers
            and runs <code>sync</code> before <code>dev</code> and <code>build</code>, so
            replacing its <code>src/theme/</code> folder is the whole change.
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Check</th>
                  <th scope="col">What it catches</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Token coverage</td>
                  <td>
                    Tokens the components read but the theme doesn't define, diffed against the
                    contract below. <strong>Blocks the apply</strong> and names each one. The
                    contract ships with <code>@ui-organized/core</code>, which all four libraries
                    install, so the check runs the same for each.
                  </td>
                </tr>
                <tr>
                  <td>Inverse sections</td>
                  <td>
                    A two-mode theme exported before themes carried inverse rules, so an inverse
                    section would show the default palette. Re-export to fix it.
                  </td>
                </tr>
                <tr>
                  <td>Fonts not loadable</td>
                  <td>
                    <code>theme.css</code> copied and <code>fonts.ts</code> left behind, so the
                    head keeps loading the previous theme's typefaces.
                  </td>
                </tr>
                <tr>
                  <td>Weights that don't exist</td>
                  <td>
                    A family that doesn't ship a weight the theme asks for. Google answers{" "}
                    <code>200</code> with the face missing, so only the returned CSS reveals it.
                  </td>
                </tr>
                <tr>
                  <td>Cascade conflicts</td>
                  <td>
                    A <code>--type-font-*</code> in your own CSS that will silently beat the
                    theme.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <h3 className={styles.sectionSub}>What's in the bundle</h3>
          <p>
            Applying by hand is fine too. The CLI is a convenience over these five files, not
            a requirement:
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">File</th>
                  <th scope="col">What it is</th>
                  <th scope="col">Where it goes</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><span className={styles.propName}>theme.css</span></td>
                  <td>The derived web stylesheet: every mode, self-contained.</td>
                  <td><code>src/styles/theme.css</code></td>
                </tr>
                <tr>
                  <td><span className={styles.propName}>theme.json</span></td>
                  <td>DTCG tokens: the canonical config, and what the Figma plugin imports.</td>
                  <td>Version control, if you also drive Figma from it.</td>
                </tr>
                <tr>
                  <td><span className={styles.propName}>icons.ts</span></td>
                  <td>
                    The <code>IconProvider</code> settings. Icons are configured in code, not CSS.
                    The file imports nothing, so all four libraries take it; see{" "}
                    <Link to="/docs/get-started#set-up-icons">Set up icons</Link>.
                  </td>
                  <td><code>src/icons.ts</code></td>
                </tr>
                <tr>
                  <td><span className={styles.propName}>fonts.ts</span></td>
                  <td>
                    The typefaces the theme names, with the stylesheet URL that loads each.
                  </td>
                  <td><code>src/fonts.ts</code> + tags in your head</td>
                </tr>
                <tr>
                  <td><span className={styles.propName}>README.md</span></td>
                  <td>The same setup instructions, alongside the files.</td>
                  <td>n/a</td>
                </tr>
              </tbody>
            </table>
          </div>

          <p>
            However the files get there, the imports are yours to add. The CLI prints them for
            your library when it finishes, along with the icon set and the font links:
          </p>
          <FrameworkSwitcher label="Framework" />
          <CodeBlock {...importsFor(framework)} />

          <p>
            <code>theme.css</code> and <code>@ui-organized/tokens/variables.css</code> declare the
            same tokens on <code>:root</code>, and the theme wins wherever it loads: every
            stylesheet the library ships sits in the <code>ui-organized</code> cascade layer, and CSS
            outside any layer outranks it. Before 6.5 the tie went to whichever loaded last, which
            is why the theme comes last above. The component styles declare none of the tokens.
          </p>
          <p>
            <code>theme.css</code> resolves every semantic token to a literal at export time and
            carries the layout constants, so it is <strong>self-contained</strong> and{" "}
            <code>variables.css</code> is optional. Keep it <em>before</em> the theme if you want
            the raw primitive ramps to reference.
          </p>
          <p>
            For a Light/Dark theme, the export panel's <strong>Default mode</strong> control
            decides which mode lands on bare <code>:root</code>. A theme with more modes puts
            each group's default there, chosen in <a href="#more-than-light-and-dark">Modes</a>.
            Every mode always ships. See <Link to="/docs/get-started">Get started</Link> for why
            pinning <code>data-theme</code> in your HTML is still worth doing.
          </p>
        </DocsSection>

        <DocsSection
          title="Option B: override tokens by hand"
          subtitle="Plain CSS, with no build step or generator."
        >
          <CodeBlock code={OVERRIDE} language="css" />
          <p>
            Color tokens belong in the mode blocks, since each mode assigns them
            separately. Type, spacing, radius and the layout constants are
            mode-independent, so they belong on <code>:root</code>.
          </p>
        </DocsSection>

        <DocsSection
          title="Option C: build from theme.json"
          subtitle="The Theme Builder's theme.json, compiled into CSS at bundle time."
        >
          <CodeBlock code={VITE_PLUGIN} language="ts" />
          <p>
            <code>@ui-organized/react-vite</code> reads the <code>theme.json</code> from a Theme
            Builder export and writes the same stylesheet the builder exports as{" "}
            <code>theme.css</code>, into your bundle's CSS. The build fails, naming each one, if
            the theme leaves out a token the components read. Editing <code>theme.json</code> in
            development updates the page in place, without a reload.
          </p>
          <p>
            It reads the token values rather than the builder's settings, so a{" "}
            <code>theme.json</code> re-exported from Figma keeps every variable a designer edited
            there, which loading it back into the builder does not. Use this when{" "}
            <code>theme.json</code>, not the CSS, is the file you version. Despite the name,
            nothing in it is React-specific: it works the same with all four libraries, in any
            app Vite builds.
          </p>
          <p>
            A theme with <a href="#more-than-light-and-dark">more modes</a> needs version 3.1.
            It checks every combination of modes on its own and names the one missing a token,
            and its <code>defaults</code> option changes which modes land on bare{" "}
            <code>:root</code>: <code>themePlugin({"{ defaults: { brand: 'globex' } }"})</code>.
          </p>
        </DocsSection>

        <DocsSection title="What a theme has to define">
          <p>
            The same list ships as <code>token-contract.json</code> inside{" "}
            <code>@ui-organized/core</code>, which every library installs, and in the library
            itself, as <code>@ui-organized/{framework}/token-contract.json</code>. It is what the
            CLI diffs your theme against before applying it. Check a theme yourself at any time:
          </p>
          <CodeBlock code={cliCheck(framework)} language="sh" />
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Family</th>
                  <th scope="col">Count</th>
                  <th scope="col">Role</th>
                </tr>
              </thead>
              <tbody>
                {FAMILIES.map((family) => (
                  <tr key={family.prefix}>
                    <td>
                      <span className={styles.propName}>{family.label}</span>
                      {!family.themeable && (
                        <Tag variant="info" appearance="outline" shape="pill" size="sm">
                          constant
                        </Tag>
                      )}
                    </td>
                    <td>{countFor(family.prefix)}</td>
                    <td>{family.role}</td>
                  </tr>
                ))}
                {UNCLASSIFIED.length > 0 && (
                  <tr>
                    <td>
                      {UNCLASSIFIED.map((name) => (
                        <span key={name} className={styles.propName}>
                          {name}
                        </span>
                      ))}
                    </td>
                    <td>{UNCLASSIFIED.length}</td>
                    <td>The brand primary, tracking your chosen primary shade.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <p>
            Charts, blocks and the data table read tokens of their own, and each ships its list
            the same way: <code>@ui-organized/{framework}-charts/token-contract.json</code>,{" "}
            <code>-blocks</code> and <code>-table</code>. The charts' colours are in theirs, the{" "}
            <code>--color-chart-*</code> tokens. A theme exported before the charts existed has
            none of them, so every series draws black, or not at all, and the first chart to mount
            warns about it. Export the theme again to add them.
          </p>
        </DocsSection>

        <DocsSection title="Typefaces are not loaded by the theme">
          <p>
            <code>--type-font-heading</code> and <code>--type-font-body</code> name families;
            they don't load them. Add the <code>&lt;link&gt;</code> tags from your export's{" "}
            <code>fonts.ts</code> to your document head. See{" "}
            <Link to="/docs/get-started">Get started</Link>.
          </p>
          <p>Two things to be aware of after the font loads:</p>
          <ul>
            <li>
              <strong>Import order still wins.</strong> Any <code>--type-font-*</code>{" "}
              declaration in a stylesheet imported <em>after</em> the theme silently overrides
              it.
            </li>
            <li>
              <strong>Not every family ships every weight.</strong> The system uses four
              (default, emphasis, strong, heavy). A display face like Anton ships only 400, so
              all four roles snap onto it and your hierarchy flattens. The picker says so when
              it happens. Ask for a weight a family doesn't ship and Google answers{" "}
              <code>200</code> with the face missing, leaving the browser to synthesise
              something heavier and looser than a real cut.
            </li>
          </ul>
        </DocsSection>

        <DocsSection title="Choosing a neutral">
          <p>
            Semantic tokens reference the neutral by fixed step (<code>grey.1400</code>,{" "}
            <code>grey.2100</code>, …). The Theme Builder re-derives every neutral to grey's
            per-step lightness: it keeps the family's hue and adds chroma, giving up at most 0.02
            L at the lightest steps. Switching the neutral there changes the tint of the UI, not
            its weight, and contrast holds for every brand × neutral.
          </p>
          <p>
            The raw ramps in <code>@ui-organized/tokens/variables.css</code> are the authored
            palette and are not normalised. If you point neutral roles at them by hand (Option
            B), expect a heavier UI: at step 1400 the tinted families sit at about half grey's
            luminance. Hex and relative luminance at step 1400:
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <caption className="sr-only">
                Neutral families at step 1400, as authored and as the Theme Builder derives them
              </caption>
              <thead>
                <tr>
                  <th scope="col">Family</th>
                  <th scope="col">variables.css</th>
                  <th scope="col">Theme Builder</th>
                </tr>
              </thead>
              <tbody>
                {NEUTRALS.map(({ family, authored, derived }) => (
                  <tr key={family}>
                    <td><span className={styles.propName}>{family}</span></td>
                    <td>
                      <code>{authored.hex}</code> {authored.luminance}
                    </td>
                    <td>
                      <code>{derived.hex}</code> {derived.luminance}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </DocsSection>

        <DocsSection
          title="More than light and dark"
          subtitle="Several brands, a roomier layout for touch, and high contrast, from one theme."
        >
          <p>
            A theme can carry more modes than Light and Dark. Each belongs to a{" "}
            <strong>group</strong>, and each group has its own attribute:
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Group</th>
                  <th scope="col">Attribute</th>
                  <th scope="col">What its modes can change</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Color</td>
                  <td><span className={styles.propName}>data-theme</span></td>
                  <td>
                    Light or dark, at standard or high contrast. High contrast keeps the
                    surfaces and moves text to at least 7:1 against them, and borders, focus
                    rings and status fills to 3:1 or 4.5:1.
                  </td>
                </tr>
                <tr>
                  <td>Brand</td>
                  <td><span className={styles.propName}>data-brand</span></td>
                  <td>
                    Brand and neutral colors, fonts and weights, the type scale and line
                    heights, radius and spacing.
                  </td>
                </tr>
                <tr>
                  <td>Density</td>
                  <td><span className={styles.propName}>data-density</span></td>
                  <td>Spacing, and the control heights that follow it.</td>
                </tr>
                <tr>
                  <td>Any other</td>
                  <td><span className={styles.propName}>data-&lt;id&gt;</span></td>
                  <td>The same as Brand.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p>
            Groups combine. Two brands with Light, Dark and High contrast make six
            combinations, and any element can be in any of them:
          </p>
          <CodeBlock code={MODE_ATTRS} language="html" />
          <p>
            A brand needn&rsquo;t come in every color mode. One made for Light alone has no Dark
            combination in <code>theme.json</code> or in Figma, and a page that asks for it
            anyway gets that brand&rsquo;s Light, so nothing on the page breaks.
          </p>
          <p>
            A group the page gives no attribute takes its default, or a mode whose media query
            matches: <code>(prefers-color-scheme: dark)</code> for Dark,{" "}
            <code>(prefers-contrast: more)</code> for High contrast,{" "}
            <code>(pointer: coarse)</code> for a touch density. A page can follow the OS with no
            script at all.
          </p>

          <h3 className={styles.sectionSub}>Making one</h3>
          <p>
            In the <Link to="/tools/theme-builder">Theme Builder</Link>, the top of the sidebar
            shows the brand and color mode you are looking at, the density if your theme has
            one, and an eye that switches to high contrast where the brand has it. Pick another
            brand and the panels change that brand alone; whatever you leave alone, it keeps from
            the base. The pencil opens the <strong>Themes</strong> page. There the plus beside
            Color adds a brand, and each brand has switches for Light, Dark and high contrast;
            the plus beside Density adds a density mode with its own attribute value. Any mode
            but a default can follow a media query. In the Color panel,{" "}
            <strong>Add as a brand</strong> turns another exported <code>theme.json</code> into a
            brand of this one.
          </p>
          <p>
            Already have a theme per brand? The CLI merges the exports, and can apply fewer
            modes than a theme has:
          </p>
          <CodeBlock code={CLI_MODES} language="sh" />
          <p>
            A Light/Dark theme exports exactly as it always has. A theme with more modes writes
            version 2 of <code>theme.json</code>, which <code>@ui-organized/react-vite</code> 3.1
            and the current Theme Import plugin read. When a token varies by more than one
            group, its stylesheet needs browsers from 2021 on, for <code>:is()</code> and{" "}
            <code>:not()</code> with complex selectors.
          </p>
        </DocsSection>

        <DocsSection title="Switching modes at runtime">
          <p>
            Modes are attributes, not re-imports: <code>data-theme="light"</code> or{" "}
            <code>"dark"</code>, and <code>data-brand</code>, <code>data-density</code> or any
            other group your theme has, on any element. Set them on <code>&lt;html&gt;</code>{" "}
            for the whole page, or on a subtree for a dark island inside a light page.
          </p>
          <p>
            <code>@ui-organized/tokens</code> sets and remembers them for you.{" "}
            <code>setTheme</code> does the same for color and can follow the OS:
          </p>
          <CodeBlock code={SET_MODE} language="ts" />
          <p>
            Setting one is a DOM mutation, so nothing re-renders. Components restyle immediately
            because they resolve through CSS; code that reads <em>computed</em> token values
            must observe the attributes:
          </p>
          <CodeBlock code={OBSERVER} language="ts" />
        </DocsSection>

        <DocsSection
          title="Inverse sections"
          subtitle="One section in the page's other mode, such as a dark band on a light page."
        >
          <CodeBlock code={INVERSE} language="html" />
          <p>
            <code>data-tone="inverse"</code> gives an element the opposite of the page's mode,
            and everything inside it follows. Unlike a <code>data-theme</code> island, it
            follows the page: switch the page to dark and the section turns light. It needs no
            JavaScript, because every theme stylesheet carries the rules: the shipped tokens,
            the Theme Builder's <code>theme.css</code>, the Vite plugin and{" "}
            <code>@ui-organized/export</code>.
          </p>
          <ul>
            <li>
              The page is <code>&lt;html&gt;</code>. Tone reads its <code>data-theme</code>,
              not the nearest themed wrapper, and an inverse section inside another is still
              the page's opposite, not the page's own mode.
            </li>
            <li>
              An element that sets <code>data-theme</code> itself keeps that mode inside an
              inverse section, as the terminal code block does.
            </li>
            <li>
              A theme exported before these rules existed leaves inverse sections on the
              default palette. Re-export it; the CLI warns when it finds one.
            </li>
          </ul>
          <p>
            Overriding colours by hand? Give each mode's values the matching inverse selector
            too, or inverse sections show the default palette for the tokens you changed:
          </p>
          <CodeBlock code={INVERSE_OVERRIDE} language="css" />
        </DocsSection>

        <DocsSection
          title="Blocks on your own layout"
          subtitle="Give the blocks your site's column width, gutter and section padding."
        >
          <CodeBlock code={BLOCK_HOOKS} language="css" />
          <p>
            The blocks read these custom properties and never set them, so each one applies to
            everything inside the element you set it on: <code>:root</code> for the whole site,
            or one section. Left unset, the blocks keep their own values. They are not theme
            tokens, so a theme doesn't have to define them.
          </p>
          <div className={styles.tableWrap}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">Property</th>
                  <th scope="col">What it sets</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <code>--block-width-sm</code>, <code>-md</code>, <code>-lg</code>
                  </td>
                  <td>
                    What each <code>width</code> means. Unset, they are 40, 60 and 72.5rem.
                  </td>
                </tr>
                <tr>
                  <td>
                    <code>--block-padding-sm</code>, <code>-md</code>, <code>-lg</code>
                  </td>
                  <td>
                    A section's <code>padding</code> at every width: one value, or two for the
                    top and the bottom. Unset, each grows once the section is 45rem wide.
                  </td>
                </tr>
                <tr>
                  <td>
                    <code>--block-gutter</code>
                  </td>
                  <td>The space beside the column. Unset, it is 20px, then 32px from 45rem.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </DocsSection>

        <DocsSection
          title="Section header type"
          subtitle="Give every SectionHeader your site's own type, in all four libraries."
        >
          <CodeBlock code={SECTION_HEADER_HOOKS} language="css" />
          <p>
            Each part of a SectionHeader reads five custom properties:{" "}
            <code>--section-header-&#123;part&#125;-&#123;property&#125;</code>, where the part
            is <code>eyebrow</code>, <code>title</code> or <code>description</code> and the
            property is <code>font-family</code>, <code>font-size</code>,{" "}
            <code>font-weight</code>, <code>line-height</code> or <code>color</code>. A hook
            applies at every size and to every header inside the element you set it on. Left
            unset, each part keeps the type of its size. They are not theme tokens, so a theme
            doesn't have to define them.
          </p>
          <p>
            A colour set to a fixed value stays that colour inside an inverse section. Set it to a
            colour token, such as <code>var(--color-content-primary)</code>, and it follows the
            section's mode.
          </p>
        </DocsSection>

        <DocsSection title="Design ↔ code">
          <p>
            The same <code>theme.json</code> drives Figma. The{" "}
            <a href={LINKS.githubFigmaPlugin} target="_blank" rel="noreferrer">
              Theme Import plugin
            </a>{" "}
            builds Primitives, Semantic (a Figma mode per color mode, aliased to primitives),
            Scale and Typography collections from it, plus Icons when dynamic stroke scaling is
            on. It carries the <a href="#pre-made-themes">pre-made themes</a> too, so a Figma file can
            start from one without a <code>theme.json</code>.
          </p>
          <p>
            A theme with more modes gets a Figma mode for every combination a collection varies
            by: <code>Acme · Light</code>, <code>Globex · Dark</code>. A brand made for Light
            alone gets no <code>Globex · Dark</code>, and deleting a brand&rsquo;s Dark mode in
            Figma exports that brand in Light only. Figma limits the modes a
            collection can have on some plans, so the plugin imports the default first, says
            which modes it skipped, and can import only the modes you pick.
          </p>
          <p>
            Exporting from the plugin and loading the file into the builder restores the
            builder's inputs: brand, neutral and tint, primary shade, type scale, line heights,
            fonts and weights, radius and spacing bases, icons, the advanced settings, and the
            mode groups with what each mode changes. For a Light/Dark theme it also keeps
            semantic colors you re-pointed in Figma, as advanced colors. The builder re-derives
            everything else from those inputs, so edits to chart colors, primitives, spacing or
            radius made in Figma are not carried back, nor are color edits in a theme with more
            modes. The builder lists the values it replaced when you load the file. Make those changes in the builder, or keep the
            Figma-exported <code>theme.json</code> as your source and build it with{" "}
            <a href="#option-c-build-from-theme-json">Option C</a>, which reads its token values
            as they are.
          </p>
        </DocsSection>
      </DocsProse>
    </>
  );
}
