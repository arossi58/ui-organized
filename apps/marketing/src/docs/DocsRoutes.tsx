/**
 * The docs subtree.
 *
 * Kept as one module so React Router's `/docs/*` route can be a single
 * `React.lazy` boundary: this chunk pulls the Code Connect manifest, the
 * latest-hashes artifact and every story module (which between them import most
 * of the component library), and none of that belongs in the home page's bundle.
 */
import { useRef, type RefObject } from "react";
import { Route, Routes } from "react-router-dom";
import { DocsLayout } from "./components";
import { DocsFrameworkProvider } from "./frameworks";
import { DocsIntroPage } from "./pages/DocsIntroPage";
import { GetStartedPage } from "./pages/GetStartedPage";
import { UseWithAiPage } from "./pages/UseWithAiPage";
import { ThemingPage } from "./pages/ThemingPage";
import { FoundationsColorPage } from "./pages/FoundationsColorPage";
import { FoundationsTypographyPage } from "./pages/FoundationsTypographyPage";
import { FoundationsDirectionPage } from "./pages/FoundationsDirectionPage";
import { FoundationsChangelogPage } from "./pages/FoundationsChangelogPage";
import { FoundationsQualityPage } from "./pages/FoundationsQualityPage";
import { ComponentDocsPage } from "./pages/ComponentDocsPage";
import { ComponentUsagePage } from "./pages/ComponentUsagePage";
import { ComponentInspectPage } from "./pages/ComponentInspectPage";
import { ComponentPreviewPage } from "./pages/ComponentPreviewPage";
import { DocsNotFound } from "./pages/DocsNotFound";
import { DocsSectionPage } from "./pages/DocsSectionPage";
import "./docs.css";

export default function DocsRoutes() {
  return (
    // Above everything, so the selected framework survives navigating between
    // component pages rather than resetting on each one.
    <DocsFrameworkProvider>
      <Routes>
        {/* A story alone, full screen: outside the docs frame and its nav, which
            is the point of it (App.tsx drops the site nav for it too). */}
        <Route path=":slug/preview/:story" element={<ComponentPreviewPage />} />
        <Route path="*" element={<DocsShell />} />
      </Routes>
    </DocsFrameworkProvider>
  );
}

function DocsShell() {
  const overlayHost = useRef<HTMLDivElement>(null);

  return (
    <div className="docs-page">
      <div className="docs-page__stage">
        <div className="docs-page__frame">
          <DocsRouteTree overlayHost={overlayHost} />
        </div>
      </div>
      {/* Zero-height; it exists only to give the compact nav sheet somewhere to
          portal to. Inside `.docs-page`, whose `isolation: isolate` scopes the
          sheet's z-index below the site nav's — so the nav pill stays on top and
          the docs nav never takes the primary navigation's place. Outside the
          frame and the stage, because both clip, and a preview surface deeper in
          uses `contain: paint` (which does trap `position: fixed`). */}
      <div className="docs-page__overlays" ref={overlayHost} />
    </div>
  );
}

function DocsRouteTree({ overlayHost }: { overlayHost: RefObject<HTMLDivElement | null> }) {
  return (
    <DocsLayout overlayHost={overlayHost}>
      <Routes>
        <Route index element={<DocsIntroPage />} />
        <Route path="get-started" element={<GetStartedPage />} />
        <Route path="use-with-ai" element={<UseWithAiPage />} />
        <Route path="theming" element={<ThemingPage />} />
        <Route path="foundations/color" element={<FoundationsColorPage />} />
        <Route path="foundations/typography" element={<FoundationsTypographyPage />} />
        <Route path="foundations/right-to-left" element={<FoundationsDirectionPage />} />
        <Route path="foundations/changelog" element={<FoundationsChangelogPage />} />
        <Route path="foundations/quality" element={<FoundationsQualityPage />} />
        {/* One page per sidebar section, reached from Get started's card grid. */}
        <Route path="components/:section" element={<DocsSectionPage />} />
        {/* Every component view is a real route so they're linkable and the
            browser's back button works — the thing the old iframe couldn't do. */}
        <Route path=":slug" element={<ComponentDocsPage />} />
        <Route path=":slug/usage" element={<ComponentUsagePage />} />
        <Route path=":slug/inspect" element={<ComponentInspectPage />} />
        <Route path="*" element={<DocsNotFound />} />
      </Routes>
    </DocsLayout>
  );
}
