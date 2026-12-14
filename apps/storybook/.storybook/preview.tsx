import {
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";
import type { Preview } from "@storybook/react-vite";
import { withThemeByDataAttribute } from "@storybook/addon-themes";
import { DocsContainer } from "@storybook/addon-docs/blocks";
import { addons } from "storybook/preview-api";
import { GLOBALS_UPDATED, SET_GLOBALS } from "storybook/internal/core-events";
import { DirectionProvider, IconProvider } from "@ui-organized/react";
import { modeOverrideSelector } from "@ui-organized/tokens";
// All three sets: the Icon stories switch library from the toolbar, so every one
// has to be registered here. A consuming app would import only the set it uses.
import "@ui-organized/react/icons/lucide";
import "@ui-organized/react/icons/tabler";
import "@ui-organized/react/icons/heroicons";
// The Lucide icons the stories name, under Lucide's own names.
import "../src/storyIcons";
import "@ui-organized/tokens/variables.css";
import "@ui-organized/react/styles";
// The table ships its own stylesheet — it lives outside the component library
// so that consumers of Button do not pay for a table engine at install time.
import "@ui-organized/react-table/styles";
// The charts ship their own stylesheet too, for the same reason.
import "@ui-organized/react-charts/styles";
// And the marketing blocks theirs.
import "@ui-organized/react-blocks/styles";
import "../src/preview.css";
import {
  BRAND_TOKEN_KEYS,
  makeManagerTheme,
  readSiteTheme,
  resolveVars,
  type ThemeMode,
} from "./theme";

// Self-heal stale deploys. Storybook lazy-imports each story/docs CSF as a
// hashed chunk; after a redeploy GitHub Pages removes the old hashes, so a
// browser still holding a cached preview shell requests a chunk that now 404s
// ("Failed to fetch dynamically imported module") — which breaks every autodocs
// page at once. Vite fires `vite:preloadError` for that failed import; reload
// once to pull the fresh shell, guarding against a reload loop if a chunk is
// genuinely missing.
if (typeof window !== "undefined") {
  window.addEventListener("vite:preloadError", (event) => {
    event.preventDefault();
    const KEY = "sb:preload-reloaded-at";
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last > 10_000) {
      sessionStorage.setItem(KEY, String(Date.now()));
      window.location.reload();
    }
  });
}

// Match the canvas to the visitor's brand chosen on the marketing site (shared
// via localStorage on the same origin). Only the brand-derived tokens are
// overridden — the same subset the site's ThemeProvider sets — so the shipped
// `[data-theme]` cascade keeps owning the neutrals and the translucent control
// surfaces. Like the site, it is a stylesheet with a block per mode rather than
// inline values on <html>: the tertiary roles differ between modes, and an
// inverse section (`data-tone="inverse"`) or a `data-theme` island needs the
// brand in its own mode. Light/dark itself is handled by the themes toolbar
// below. Falls back to the default brand in local dev where storage isn't shared.
const site = readSiteTheme();
if (typeof document !== "undefined") {
  const style = document.createElement("style");
  style.id = "site-brand";
  style.textContent = (["light", "dark"] as const)
    .map((mode) => {
      const vars = resolveVars(mode, site.brand);
      const body = BRAND_TOKEN_KEYS.flatMap((key) =>
        vars[key] ? [`  ${key}: ${vars[key]};`] : [],
      ).join("\n");
      return `${modeOverrideSelector(mode)} {\n${body}\n}`;
    })
    .join("\n\n");
  document.head.appendChild(style);
}

// Live light/dark for the DOCS pages. The themes toolbar only sets `data-theme`
// on the canvas via a decorator — docs pages render outside it, so they wouldn't
// flip. Instead we track the `theme` global (toolbar toggle → GLOBALS_UPDATED;
// initial value mirrors `defaultTheme` = the site's mode, so the site nav's
// picker drives it too after the embed reloads).
function useThemeMode(initial: ThemeMode): ThemeMode {
  const [mode, setMode] = useState<ThemeMode>(initial);
  useEffect(() => {
    const channel = addons.getChannel();
    const apply = (payload: { globals?: Record<string, unknown> }) => {
      const t = payload?.globals?.theme;
      if (t === "light" || t === "dark") setMode(t);
    };
    channel.on(GLOBALS_UPDATED, apply);
    channel.on(SET_GLOBALS, apply);
    return () => {
      channel.off(GLOBALS_UPDATED, apply);
      channel.off(SET_GLOBALS, apply);
    };
  }, []);
  return mode;
}

/**
 * Docs wrapper that re-themes the whole page (background, text, code, sidebar
 * chrome) to the active mode + the site's brand, and exposes `data-theme` so
 * any DS `var(--color-*)` inside the docs resolves to that mode and brand.
 */
function ThemedDocsContainer({
  context,
  children,
}: {
  context: ComponentProps<typeof DocsContainer>["context"];
  children: ReactNode;
}) {
  const { brand } = useMemo(readSiteTheme, []);
  const mode = useThemeMode(site.mode);
  const theme = useMemo(() => makeManagerTheme(mode, brand), [mode, brand]);
  // `display: contents` so this carrier of data-theme never affects the docs
  // layout; the attribute still cascades to descendants by DOM ancestry, and
  // the `site-brand` sheet's `:root [data-theme]` arm gives it the brand.
  const style: CSSProperties = { display: "contents" };

  return (
    <DocsContainer context={context} theme={theme}>
      <div data-theme={mode} style={style}>
        {children}
      </div>
    </DocsContainer>
  );
}

/**
 * The toolbar's direction, set the way an app sets it: `dir` on <html>, which
 * the logical stylesheets follow, and a `DirectionProvider`, which the
 * interactive components read for the direction they stamp on their parts.
 */
function DirectionRoot({ dir, children }: { dir: "ltr" | "rtl"; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.setAttribute("dir", dir);
  }, [dir]);
  return <DirectionProvider dir={dir}>{children}</DirectionProvider>;
}

const preview: Preview = {
  // Generate an Autodocs page for every component meta. Each page pulls its prop
  // table from the component's `.types.ts` JSDoc and its intro from the
  // `docs.description.component` set per meta.
  // https://storybook.js.org/docs/writing-docs/autodocs
  tags: ["autodocs"],
  decorators: [
    withThemeByDataAttribute({
      themes: {
        light: "light",
        dark: "dark",
      },
      defaultTheme: site.mode,
      attributeName: "data-theme",
    }),
    (Story) => (
      <IconProvider library="lucide" style="outline" strokeAdjustment={true}>
        <Story />
      </IconProvider>
    ),
    (Story, context) => (
      <DirectionRoot dir={context.globals.dir === "rtl" ? "rtl" : "ltr"}>
        <Story />
      </DirectionRoot>
    ),
  ],
  globalTypes: {
    dir: {
      description: "Writing direction",
      toolbar: {
        title: "Direction",
        icon: "transfer",
        items: [
          { value: "ltr", title: "Left to right" },
          { value: "rtl", title: "Right to left" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { dir: "ltr" },
  parameters: {
    backgrounds: { disabled: true },
    // The Figma-style Inspector panel is now the single place to drive a
    // component's props and see every variant, so the stock addon panels are
    // hidden (Storybook hides a panel when `parameters[paramKey].disable` is set).
    // Controls keeps its `matchers` so argTypes still infer color/date controls
    // for the Inspector to read — only its panel tab is hidden.
    controls: {
      disable: true,
      matchers: {
        color: /(background|color)$/i,
        date: /date$/i,
      },
    },
    actions: { disable: true },
    interactions: { disable: true },
    // Sidebar order: the docs pages first (Introduction, then Foundations),
    // then the component stories grouped into categories (Forms, Actions,
    // Navigation, Overlay, …); anything else falls in after.
    options: {
      storySort: {
        order: [
          "Introduction",
          "Foundations",
          ["Color"],
          "Components",
          [
            "Forms",
            "Actions",
            "Navigation",
            "Overlay",
            "Disclosure",
            "Feedback",
            "Data Display",
            "Chat",
            "Charts",
            "Layout",
            "Blocks",
            "App Blocks",
          ],
          "*",
        ],
      },
    },
    layout: "padded",
    // Show the "Code" panel (story source with args applied) for every story.
    // https://storybook.js.org/docs/writing-docs/code-panel
    docs: {
      codePanel: true,
      // Re-theme docs pages live with the toolbar / site theme (see above).
      container: ThemedDocsContainer,
      source: {
        // Keep the preview-only decorators (theme wrapper, IconProvider, and
        // per-story layout decorators like Navigation's NavSurface) out of the
        // Code panel / Autodocs snippets — they're scaffolding, not usage.
        // Multi-component "render" stories additionally pin a hand-curated
        // `source.code` snippet so the panel shows real component usage rather
        // than the demo layout wrappers.
        excludeDecorators: true,
      },
    },
  },
};

export default preview;
