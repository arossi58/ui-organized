import { useEffect, useRef, type ReactElement, type ReactNode, type RefObject } from "react";
import { Button, Icon } from "@ui-organized/react";
import {
  Footer,
  HeaderNav,
  type FooterColumn,
  type HeaderNavItem,
  type HeaderNavLink,
} from "@ui-organized/react-blocks";
import { useBuilderStore, type ExampleId } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import { COMPANY } from "../data";
import styles from "./SiteChrome.module.css";

/**
 * The header and footer the newer pages of mossway.co share: Contact, Get
 * started, Work, Events, Careers, the changelog and the page that wasn't
 * found. The landing page and About carry their own, since each has links
 * that move within the page.
 */

/** Every link the blocks render stays inside the preview: a host button, never an `href`. */
export const asButton = (): ReactElement => <button type="button" />;

/**
 * A DetailHeader's crumb that stays inside the preview. The block puts a
 * crumb's element on the page as it is given, with the breadcrumb's link
 * class, so a bare button would keep the browser's own border and fill.
 */
export const asCrumb = (): ReactElement => <button type="button" className={styles.crumb} />;

/**
 * For the two sections of a collection page, a CollectionHeader and the list
 * under it, which would otherwise each bring a section's padding to the same
 * gap. Give both `padding="sm"` and the list this class.
 */
export const underHeader = styles.underHeader;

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
type SitePage = Extract<
  ExampleId,
  "about" | "contact" | "get-started" | "work" | "events" | "careers" | "changelog"
>;

/**
 * Scrolls the app's own main area, never the builder around it, so `el` lands
 * just under the top edge.
 */
export function scrollIntoMain(el: HTMLElement | null, offset = 16) {
  const main = el?.closest("main");
  if (!el || !main) return;
  const top =
    main.scrollTop + el.getBoundingClientRect().top - main.getBoundingClientRect().top - offset;
  main.scrollTo({ top, behavior: "smooth" });
}

/**
 * A page that swaps a list for one of its entries, as Work does for a case
 * study, starts the new view at its top, the way a navigation would. Put the
 * ref on the page's root.
 */
export function useViewTop<T extends HTMLElement>(view: unknown): RefObject<T> {
  const ref = useRef<T>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    ref.current?.closest("main")?.scrollTo({ top: 0 });
  }, [view]);
  return ref;
}

export function SiteHeader({ current, actions }: { current?: SitePage; actions?: ReactNode }) {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);

  const link = (label: string, id: ExampleId): HeaderNavLink =>
    id === current ? { label, current: true } : { label, onClick: () => go(id) };

  // Five across is what fits beside the button at the preview's usual width,
  // so the company's pages share one menu and the reading shares another.
  const items: HeaderNavItem[] = [
    link("Product", "landing"),
    link("Shop", "store"),
    {
      label: "Company",
      links: [
        { ...link("About", "about"), description: "Who makes the Pod", icon: icon("users") },
        {
          ...link("Our work", "work"),
          description: "Gardens we built with others",
          icon: icon("image"),
        },
        { ...link("Careers", "careers"), description: "Ten open roles", icon: icon("bookmark") },
      ],
    },
    {
      label: "Learn",
      links: [
        { ...link("Journal", "blog"), description: "Guides and recipes", icon: icon("blog") },
        { ...link("Docs", "docs"), description: "Help and the API", icon: icon("docs") },
        {
          ...link("Events", "events"),
          description: "Workshops and open days",
          icon: icon("mapPin"),
        },
        {
          ...link("What's new", "changelog"),
          description: "Every release",
          icon: icon("archive"),
        },
      ],
    },
    link("Contact", "contact"),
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
        link("Events and workshops", "events"),
        link("Help centre", "docs"),
        link("What's new", "changelog"),
      ],
    },
    {
      title: "Company",
      links: [
        link("About", "about"),
        link("Our work", "work"),
        link("Careers", "careers"),
        link("Contact", "contact"),
        link("Journal", "blog"),
        link("Brand and press", "style-guide"),
        link("All our links", "links"),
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
