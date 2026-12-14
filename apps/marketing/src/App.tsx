import { Suspense, lazy } from "react";
import { BrowserRouter, Navigate, Routes, Route, useLocation } from "react-router-dom";
import { Agentation } from "agentation";
import { HomePage } from "./pages/HomePage";
import { ToolsPage } from "./pages/ToolsPage";
import { AboutPage } from "./pages/AboutPage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { TermsPage } from "./pages/TermsPage";
import { CookiePage } from "./pages/CookiePage";
import { NotFoundPage } from "./pages/NotFoundPage";
import { SiteNav } from "./components/chrome/SiteNav";
import { Grain } from "./components/gradient/Grain";
import { ThemeProvider } from "./theme/ThemeProvider";
import { initAnalytics } from "./lib/analytics";

// Load the Cloudflare Web Analytics beacon once, before first render. No-op
// unless VITE_CF_ANALYTICS_TOKEN is set, so dev/preview stay silent. The beacon
// is cookieless and tracks SPA route changes itself. See lib/analytics.
initAnalytics();

// Vite injects the deploy base (e.g. "/<repo>/" on GitHub Pages) as BASE_URL.
// React Router uses the same value so links resolve under that prefix.
const basename = import.meta.env.BASE_URL;

// The docs subtree pulls the Code Connect manifest, the scanner's latest-hashes
// artifact and all 45 Storybook CSF modules (which between them import most of
// the component library). Split out so none of that weight lands in the home
// page's chunk.
const DocsRoutes = lazy(() => import("./docs/DocsRoutes"));

// Dev-only editor for the homepage contributors grid; its backend is the
// contributors-manager Vite plugin, which exists only on the dev server.
const ContributorsManagerPage = import.meta.env.DEV
  ? lazy(() =>
      import("./pages/ContributorsManagerPage").then((m) => ({ default: m.ContributorsManagerPage })),
    )
  : null;

/**
 * A docs example on its own, full screen (`/docs/<component>/preview/<story>`,
 * see ComponentPreviewPage). It renders just the example, so the site's nav and
 * its grain stay off it. Matched here rather than imported from the docs, so
 * the home page's chunk doesn't take the docs registry with it.
 */
function isFullScreenPreview(pathname: string): boolean {
  return /^\/docs\/[^/]+\/preview\/[^/]+\/?$/.test(pathname);
}

function SiteGrain() {
  const { pathname } = useLocation();
  return isFullScreenPreview(pathname) ? null : <Grain />;
}

/**
 * Persistent app chrome: one SiteNav instance lives above the route outlet and
 * survives navigation, so its selected pill can morph continuously from the old
 * tab to the new one (rather than the nav remounting per page). The variant is
 * derived from the path — home floats the nav over its hero (overlay), content
 * pages keep it in flow (solid). Must live inside <BrowserRouter> for useLocation.
 */
function SiteChrome() {
  const { pathname } = useLocation();
  const variant = pathname === "/" ? "overlay" : "solid";

  return (
    <div className="site-chrome">
      {!isFullScreenPreview(pathname) && <SiteNav variant={variant} />}
      <Routes>
        <Route path="/" element={<HomePage />} />
        {/* Native docs — component pages render real @ui-organized/react
            components in this document. `/*` so the subtree owns its own
            routing (foundations pages, per-component Docs and Inspect views). */}
        <Route
          path="/docs/*"
          element={
            <Suspense fallback={null}>
              <DocsRoutes />
            </Suspense>
          }
        />
        {/* Tools gallery — the bare path shows the first tool; /tools/<id>
            selects a specific one (both render the same page). */}
        <Route path="/tools" element={<ToolsPage />} />
        <Route path="/tools/:toolId" element={<ToolsPage />} />
        <Route path="/about" element={<AboutPage />} />
        {ContributorsManagerPage && (
          <Route
            path="/contributors/manage"
            element={
              <Suspense fallback={null}>
                <ContributorsManagerPage />
              </Suspense>
            }
          />
        )}
        {/* The dashboard lives in the docs rail now (Foundations → Quality).
            /quality stays as a redirect because it is part of the deploy-path
            contract that scripts/assemble-site.mjs reserved, and the CI preview
            comment links to it. Its static placeholder is gone: a real file at
            _site/quality/ would shadow this route, since Workers serves a file
            in preference to the SPA fallback. */}
        <Route path="/quality" element={<Navigate to="/docs/foundations/quality" replace />} />
        {/* Legal pages — linked from the footer + contact form. */}
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/cookies" element={<CookiePage />} />
        {/* Catch-all. The host serves this shell for any unmatched path so that
            real routes return 200 rather than 404 — which means a wrong URL
            lands here too, and needs somewhere to land. */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </div>
  );
}

export function App() {
  return (
    // ThemeProvider applies the chosen brand + light/dark to <html>; the nav's
    // theme menu drives it (the whole site re-themes off the DS tokens).
    <ThemeProvider>
      <BrowserRouter basename={basename}>
        {/* Full-page grain, rendered once across every route (SITE.md §6) */}
        <SiteGrain />
        <SiteChrome />
        {/* Agentation — lets AI coding agents annotate the running UI. Dev-only:
            `import.meta.env.DEV` is statically false in production, so Rollup
            tree-shakes the component (and the dependency) out of the build. */}
        {import.meta.env.DEV && <Agentation />}
      </BrowserRouter>
    </ThemeProvider>
  );
}
