import { useRef } from "react";
import { Button, useToastManager } from "@ui-organized/react";
import {
  CallToAction,
  Careers,
  CollectionHeader,
  type CareersJob,
} from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import { TEAM } from "../data";
import { SiteFooter, SiteHeader, asButton, scrollIntoMain } from "./SiteChrome";
import styles from "./CareersPage.module.css";

/**
 * mossway.co/careers: the roles Mossway is hiring for, by team.
 *
 * Built from blocks: a CollectionHeader for the page's heading and a Careers
 * block that groups the openings by department under its own tabs, with a
 * CallToAction for everyone the list has nothing for. Nothing is sent
 * anywhere: opening a role starts a pretend application and says so.
 */

const DEPARTMENTS = [
  { id: "engineering", label: "Hardware and firmware" },
  { id: "design", label: "Design" },
  { id: "operations", label: "Workshop and operations" },
  { id: "grow-line", label: "Grow line" },
];

type Opening = Omit<CareersJob, "title"> & { title: string };

const OPENINGS: Opening[] = [
  {
    id: "firmware",
    title: "Embedded firmware engineer",
    department: "engineering",
    location: "Leeds or remote, UK",
    type: "Full-time",
    description:
      "Own the light and pump schedules on every Pod, and the over-the-air updates that carry them.",
    tags: ["New"],
  },
  {
    id: "electronics",
    title: "Electronics engineer, lighting",
    department: "engineering",
    location: "Leeds",
    type: "Full-time",
    description: "Design the next Light Bar: more light for a leaf, less of it in your eyes.",
  },
  {
    id: "ios",
    title: "iOS engineer",
    department: "engineering",
    location: "Remote, Europe",
    type: "Full-time",
    description: "Build the app that tells forty eight thousand kitchens when to top up the tank.",
  },
  {
    id: "product-designer",
    title: "Product designer, app",
    department: "design",
    location: "Leeds or remote, UK",
    type: "Full-time",
    description: "Make a garden's first week obvious to someone who has never kept a plant alive.",
  },
  {
    id: "packaging",
    title: "Packaging designer",
    department: "design",
    location: "Leeds",
    type: "Contract, 6 months",
    description:
      "Take the last of the plastic out of the seed pod box without crushing a seedling.",
    tags: ["Contract"],
  },
  {
    id: "fulfilment",
    title: "Fulfilment lead",
    department: "operations",
    location: "Leeds workshop",
    type: "Full-time",
    description: "Run the floor that gets every order out before the 2pm courier.",
  },
  {
    id: "seed-tech",
    title: "Seed pod technician",
    department: "operations",
    location: "Leeds workshop",
    type: "Part-time",
    description: "Seed, test and pack the pods. Forty varieties, each with its own opinions.",
    tags: ["New"],
  },
  {
    id: "advisor-weekend",
    title: "Grow line advisor, weekends",
    department: "grow-line",
    location: "Remote, UK",
    type: "Part-time",
    description:
      "Answer the grow line on Saturdays and Sundays, when most basil emergencies happen.",
  },
  {
    id: "advisor-german",
    title: "Grow line advisor, German speaking",
    department: "grow-line",
    location: "Remote, Europe",
    type: "Full-time",
    description: "Help our growers in Germany and Austria, in German, by chat, email and phone.",
  },
  {
    // A department the list does not name: the block files it under `otherLabel`.
    id: "open",
    title: "Something we have not thought of",
    department: "open",
    location: "Anywhere",
    type: "Any",
    description: "Tell us what you would do here. We read every one of these.",
  },
];

export function CareersPage() {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);
  const toast = useToastManager();
  const rolesRef = useRef<HTMLDivElement>(null);

  const jobs: CareersJob[] = OPENINGS.map((job) => ({
    ...job,
    render: asButton(),
    // A real site opens the posting. Here the toast says what would happen.
    onClick: () =>
      toast.add({
        title: "Application started",
        description: `${job.title}. We saved your place and emailed you the next step.`,
        type: "success",
      }),
  }));

  return (
    <div className={styles.careers}>
      <SiteHeader current="careers" />

      <div className={styles.main}>
        <CollectionHeader
          eyebrow="Careers"
          title="Help more kitchens grow something"
          description={`${TEAM.length} of us make the Pod, in a workshop in Leeds and at a few kitchen tables around Europe. Everyone grows on one at home, and everyone takes a turn on the grow line.`}
          actions={
            <>
              <Button
                icon={icon("arrowRight")}
                iconPosition="right"
                onClick={() => scrollIntoMain(rolesRef.current, 72)}
              >
                See open roles
              </Button>
              <Button intent="secondary" icon={icon("users")} onClick={() => go("about")}>
                Meet the team
              </Button>
            </>
          }
        />

        <div ref={rolesRef}>
          <Careers
            tone="subtle"
            // The CollectionHeader above is the page's heading, so the list has a name and no title.
            aria-label="Open roles"
            jobs={jobs}
            departments={DEPARTMENTS}
            allLabel="All teams"
            filterLabel="Team"
            otherLabel="Everything else"
            resultsLabel="{count} roles"
            openingsLabel="{count} open roles"
            noJobs={
              <p className={styles.empty}>
                Nothing open on this team right now. Roles come up most often in spring.
              </p>
            }
            footer={
              <p className={styles.note}>
                Every role comes with a Pod Max, seed pods for life and a four-day week from June to
                August. We answer every application within a week, and we pay for your time if we
                ask for a work sample.
              </p>
            }
          />
        </div>

        <CallToAction
          title="Not ready to apply?"
          description="Come to an open day at the workshop, meet the people and eat the lunch that grows there."
          actions={
            <>
              <Button size="lg" onClick={() => go("events")}>
                See upcoming events
              </Button>
              <Button size="lg" intent="secondary" onClick={() => go("contact")}>
                Ask us something
              </Button>
            </>
          }
        />
      </div>

      <SiteFooter current="careers" />
    </div>
  );
}
