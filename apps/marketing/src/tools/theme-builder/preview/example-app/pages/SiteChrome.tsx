import type { ReactElement, ReactNode } from "react";
import { Button, Icon } from "@ui-organized/react";
import {
  Footer,
  HeaderNav,
  type FooterColumn,
  type HeaderNavItem,
} from "@ui-organized/react-blocks";
import { useBuilderStore, type ExampleId } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import { COMPANY } from "../data";
import styles from "./SiteChrome.module.css";

/**
 * The header and footer the newer pages of mossway.co share: Contact, Get
 * started and the page that wasn't found. The landing page and About carry
 * their own, since each has links that move within the page.
 */

/** Every link the blocks render stays inside the preview: a host button, never an `href`. */
export const asButton = (): ReactElement => <button type="button" />;

export function Wordmark({ onClick }: { onClick: () => void }) {
  const icon = useAppIcon();
  return (
    <button
      type="button"
      className={styles.wordmark}
      onClick={onClick}
      aria-label={`${COMPANY.name}, home`}
    >
      <span className={styles.wordmarkMark} aria-hidden="true">
        <Icon name={icon("leaf")} size={16} />
      </span>
      <span className={styles.wordmarkText}>{COMPANY.name}</span>
    </button>
  );
}

/** The site's pages a header or footer link can be the current one of. */
type SitePage = Extract<ExampleId, "about" | "contact" | "get-started">;

export function SiteHeader({ current, actions }: { current?: SitePage; actions?: ReactNode }) {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);

  const link = (label: string, id: ExampleId): HeaderNavItem =>
    id === current ? { label, current: true } : { label, onClick: () => go(id) };

  const items: HeaderNavItem[] = [
    link("Product", "landing"),
    link("Shop", "store"),
    link("About", "about"),
    link("Contact", "contact"),
    link("Blog", "blog"),
    link("Docs", "docs"),
  ];

  return (
    <HeaderNav
      sticky
      brand={<Wordmark onClick={() => go("landing")} />}
      items={items}
      renderLink={asButton}
      actions={
        actions ?? (
          <Button size="sm" icon={icon("cart")} onClick={() => go("store")}>
            Shop now
          </Button>
        )
      }
    />
  );
}

export function SiteFooter({ current }: { current?: SitePage }) {
  const go = useBuilderStore((s) => s.setActiveExample);

  const link = (label: string, id: ExampleId) =>
    id === current ? { label, current: true } : { label, onClick: () => go(id) };

  const columns: FooterColumn[] = [
    {
      title: "Shop",
      links: [
        { label: "Pod Max", onClick: () => go("store") },
        { label: "Pod 2", onClick: () => go("store") },
        { label: "Seed pods", onClick: () => go("store") },
      ],
    },
    {
      title: "Learn",
      links: [
        link("Set up your Pod", "get-started"),
        link("Growing guides", "blog"),
        link("Help centre", "docs"),
      ],
    },
    {
      title: "Company",
      links: [
        link("About", "about"),
        link("Contact", "contact"),
        link("Journal", "blog"),
        link("Brand and press", "style-guide"),
      ],
    },
  ];

  return (
    <Footer
      tone="subtle"
      brand={<Wordmark onClick={() => go("landing")} />}
      tagline={COMPANY.tagline}
      columns={columns}
      renderLink={asButton}
      legal={`© 2026 ${COMPANY.name}. All rights reserved.`}
      social={<span className={styles.domain}>{COMPANY.domain}</span>}
    />
  );
}
