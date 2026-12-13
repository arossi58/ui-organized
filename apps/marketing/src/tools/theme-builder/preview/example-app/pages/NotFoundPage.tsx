import { Button } from "@ui-organized/react";
import { StatusPage } from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../state/themeState";
import { LIFESTYLE_PHOTOS } from "../photos";
import { SiteFooter, SiteHeader, asButton } from "./SiteChrome";
import styles from "./NotFoundPage.module.css";

/**
 * mossway.co's "page not found": what any address the site doesn't have
 * answers with, and what the app itself falls back to for a page id it has no
 * page for (`ExampleApp.tsx`). A StatusPage under the site's own header and
 * footer, with the ways back a lost visitor wants.
 */
export function NotFoundPage() {
  const go = useBuilderStore((s) => s.setActiveExample);
  const sprout = LIFESTYLE_PHOTOS[0]!;

  return (
    <div className={styles.notFound}>
      <SiteHeader />

      <StatusPage
        className={styles.status}
        status="not-found"
        layout="split"
        code="404"
        title="Nothing has grown here yet"
        description="The page you asked for has moved, been harvested or never sprouted. The rest of the garden is doing fine."
        actions={[
          { label: "Back to the home page", onClick: () => go("landing") },
          { label: "Visit the shop", onClick: () => go("store") },
        ]}
        renderLink={asButton}
        media={
          <img
            className={styles.photo}
            src={sprout.src}
            alt={sprout.alt}
            width={sprout.width}
            height={sprout.height}
            decoding="async"
          />
        }
      >
        <p className={styles.more}>
          Followed a link of ours to get here?{" "}
          <Button intent="link" size="sm" onClick={() => go("contact")}>
            Tell us where it was
          </Button>{" "}
          and we'll fix it.
        </p>
      </StatusPage>

      <SiteFooter />
    </div>
  );
}
