import { Button, useToastManager } from "@ui-organized/react";
import { LinkPage, type LinkPageItem, type LinkPageSocial } from "@ui-organized/react-blocks";
import { useBuilderStore, type ExampleId } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import { COMPANY } from "../data";
import { LANDING_PHOTOS } from "../photos";
import { asButton } from "./SiteChrome";
import styles from "./LinksPage.module.css";

/**
 * mossway.co/links: the one page Mossway's profiles point at, with everything
 * a visitor from one of them might be after.
 *
 * A LinkPage block and nothing round it, as a page like this stands alone.
 * Each link opens another of Mossway's pages in the app; the profiles are
 * Mossway's own channels, which say where they would lead.
 */
export function LinksPage() {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);
  const toast = useToastManager();

  // The block's links are addresses. Each carries the one it has on mossway.co,
  // and a button in its place that opens the app's page for it.
  const link = (
    label: string,
    href: string,
    page: ExampleId,
    rest: Partial<LinkPageItem> = {},
  ): LinkPageItem => ({ label, href, render: asButton(), onClick: () => go(page), ...rest });

  const links: LinkPageItem[] = [
    link("Meet Pod Max", "/pod-max", "landing", {
      description: "Six pods, a taller arm, and room for tomatoes",
      icon: icon("sparkles"),
      featured: true,
    }),
    link("Shop gardens and seed pods", "/store", "store", { icon: icon("cart") }),
    link("Read the Journal", "/journal", "blog", {
      description: "This week: basil all winter",
      icon: icon("blog"),
    }),
    link("Come to an event", "/events", "events", { icon: icon("mapPin") }),
    link("See what's new", "/changelog", "changelog", { icon: icon("archive") }),
    link("Work with us", "/careers", "careers", {
      description: "Ten open roles",
      icon: icon("users"),
    }),
    link("Get help with your garden", "/contact", "contact", { icon: icon("chat") }),
  ];

  const channel = (
    label: string,
    href: string,
    name: Parameters<typeof icon>[0],
  ): LinkPageSocial => ({
    label,
    href,
    icon: icon(name),
    render: asButton(),
    onClick: () =>
      toast.add({ title: label, description: `${COMPANY.domain}${href}`, type: "info" }),
  });

  return (
    <div className={styles.links}>
      <LinkPage
        className={styles.page}
        fill={false}
        tone="subtle"
        name={COMPANY.name}
        avatar={LANDING_PHOTOS.hero.src}
        description={`${COMPANY.tagline} Smart indoor gardens, made by six people in Leeds.`}
        links={links}
        linksLabel="Mossway's pages"
        socials={[
          channel("The Mossway newsletter", "/newsletter", "mail"),
          channel("Time-lapse films", "/films", "video"),
          channel("The growers' forum", "/forum", "chat"),
          channel("Podcast: The Windowsill", "/podcast", "play"),
        ]}
        socialsLabel="Mossway elsewhere"
        footer={
          <>
            © 2026 {COMPANY.name}.{" "}
            <Button intent="link-neutral" size="sm" onClick={() => go("landing")}>
              {COMPANY.domain}
            </Button>
          </>
        }
      />
    </div>
  );
}
