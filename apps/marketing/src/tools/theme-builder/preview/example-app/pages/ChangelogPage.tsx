import type { MouseEvent, ReactElement } from "react";
import { Alert, Button, useToastManager } from "@ui-organized/react";
import { Changelog, type ChangelogRelease, type RenderLink } from "@ui-organized/react-blocks";
import { useBuilderStore, type ExampleId } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import { LANDING_PHOTOS } from "../photos";
import { SiteFooter, SiteHeader, scrollIntoMain } from "./SiteChrome";
import styles from "./ChangelogPage.module.css";

/**
 * mossway.co/changelog: what changed in the Pod's firmware, the app and the
 * API, newest first.
 *
 * One Changelog block, on its rail, is the whole page. A change's link opens
 * another of Mossway's pages in the app, and a version's own link scrolls to
 * its release inside the preview instead of changing the builder's address.
 */

/** Where a change's link leads: a path on mossway.co, and the app's page for it. */
const ROUTES: Record<string, ExampleId> = {
  "/docs": "docs",
  "/store": "store",
  "/journal": "blog",
  "/start": "get-started",
};

const sunrise = LANDING_PHOTOS.monitor;

const RELEASES: Omit<ChangelogRelease, "content">[] = [
  {
    id: "v4-2-0",
    version: "4.2.0",
    date: "24 November 2026",
    dateTime: "2026-11-24",
    badge: "Latest",
    title: "A sunrise that follows yours",
    summary:
      "Your Pod's day now starts with your own. Give it a postcode and it moves the light with the seasons, so the kitchen is never lit up at four in the morning in June.",
    changes: [
      { type: "added", text: "Follow-sunrise schedules for Pod 2 and Pod Max.", href: "/docs" },
      {
        type: "added",
        text: "Holiday mode: a shorter day and slower pump for up to three weeks away.",
      },
      {
        type: "changed",
        text: "The light now ramps over 30 minutes at each end of the day, not 10.",
      },
      { type: "fixed", text: "Soil Sensor readings no longer stop after a router restart." },
      { type: "fixed", text: "The tank alert fired twice when two phones shared a garden." },
    ],
  },
  {
    id: "v4-1-2",
    version: "4.1.2",
    date: "12 November 2026",
    dateTime: "2026-11-12",
    summary: "A small release that every Pod should take. It installs itself overnight.",
    changes: [
      { type: "security", text: "Pods now refuse any firmware that Mossway has not signed." },
      { type: "fixed", text: "A Pod could lose its schedule if the power failed mid-update." },
      {
        type: "fixed",
        text: "Chili pods were offered the basil schedule on first setup.",
        href: "/start",
      },
    ],
  },
  {
    id: "v4-1-0",
    version: "4.1.0",
    date: "3 November 2026",
    dateTime: "2026-11-03",
    title: "Ready for Pod Max",
    summary: "Six pods, a taller arm and a four-litre tank, all of which the app now knows about.",
    changes: [
      {
        type: "added",
        text: "Pod Max support, with a schedule for each half of the garden.",
        href: "/store",
      },
      { type: "added", text: "A sixteen-hour schedule for chili and tomato pods." },
      { type: "added", text: "Tank estimates in days, worked out from what is planted." },
      { type: "changed", text: "Readings refresh every ten minutes, down from thirty." },
    ],
  },
  {
    id: "v4-0-0",
    version: "4.0.0",
    date: "6 October 2026",
    dateTime: "2026-10-06",
    badge: "Major",
    title: "A new app, and an API for the rest",
    summary:
      "The app was rebuilt around the garden instead of the device, and everything it can read is now open to your own code.",
    changes: [
      { type: "added", text: "An open API for readings, schedules and alerts.", href: "/docs" },
      { type: "added", text: "Shared gardens: invite the people you live with." },
      { type: "changed", text: "One home screen per garden, with what to do today at the top." },
      {
        type: "removed",
        text: "The pink light preset. Full-spectrum white grows as well and looks like a kitchen.",
        href: "/journal",
      },
      {
        type: "removed",
        text: "Support for the first Pod's Bluetooth setup. It now pairs over Wi-Fi like the rest.",
      },
    ],
  },
  {
    id: "v3-9-1",
    version: "3.9.1",
    date: "15 September 2026",
    dateTime: "2026-09-15",
    changes: [
      { type: "fixed", text: "The pump could run dry for a minute after a tank refill." },
      { type: "fixed", text: "Notifications arrived in English whatever the phone's language." },
      { text: "Thank you to the 212 growers who sent logs for the pump fix." },
    ],
  },
];

export function ChangelogPage() {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);
  const toast = useToastManager();

  // A change carries an address and nothing else, so the page turns it into a
  // button that opens the app's own page for that address.
  const renderLink: RenderLink = (link): ReactElement | undefined => {
    const page = link.href ? ROUTES[link.href] : undefined;
    return page ? <button type="button" onClick={() => go(page)} /> : undefined;
  };

  // A version is a real `#` link to its own release. Followed, it would write
  // to the builder's address bar, so the page scrolls its own main area instead.
  const followAnchor = (event: MouseEvent<HTMLDivElement>) => {
    const anchor = (event.target as HTMLElement).closest("a.block-changelog__anchor");
    if (!anchor) return;
    event.preventDefault();
    scrollIntoMain(anchor.closest("article"), 88);
  };

  const releases: ChangelogRelease[] = RELEASES.map((release) =>
    release.id === "v4-2-0"
      ? {
          ...release,
          content: (
            <div className={styles.story}>
              <img
                className={styles.storyPhoto}
                src={sunrise.src}
                alt={sunrise.alt}
                width={sunrise.width}
                height={sunrise.height}
                loading="lazy"
                decoding="async"
              />
              <Alert variant="info" title="Updating takes about four minutes">
                The light blinks twice when it starts and once when it is done. Leave the Pod
                plugged in until then.
              </Alert>
              <Button intent="secondary" size="sm" icon={icon("blog")} onClick={() => go("blog")}>
                Read how we built it in the Journal
              </Button>
            </div>
          ),
        }
      : release,
  );

  return (
    // The handler only catches clicks on the block's own version links as they
    // bubble; the div is not itself a control.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div className={styles.changelog} onClick={followAnchor}>
      <SiteHeader current="changelog" />

      <Changelog
        className={styles.main}
        headingLevel={1}
        eyebrow="Changelog"
        title="What's new in Mossway"
        description="Firmware, the app and the API, newest first. Pods update themselves overnight, so you are probably on the latest already."
        actions={
          <Button
            intent="secondary"
            icon={icon("notifications")}
            onClick={() =>
              toast.add({
                title: "You're subscribed",
                description: "We'll email you when the next release ships.",
                type: "success",
              })
            }
          >
            Email me new releases
          </Button>
        }
        releases={releases}
        changeLinkLabel="Read more"
        renderLink={renderLink}
        footer={
          <p className={styles.older}>
            Looking for 3.8 and earlier?{" "}
            <Button intent="link" size="sm" onClick={() => go("docs")}>
              The firmware archive is in the docs
            </Button>
            .
          </p>
        }
      />

      <SiteFooter current="changelog" />
    </div>
  );
}
