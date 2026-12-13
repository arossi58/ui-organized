import { useState } from "react";
import { Button } from "@ui-organized/react";
import {
  CallToAction,
  CollectionHeader,
  DetailHeader,
  Portfolio,
  Prose,
  Section,
  type PortfolioItem,
} from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import { SiteFooter, SiteHeader, asButton, asCrumb, underHeader, useViewTop } from "./SiteChrome";
import { CASE_STUDIES, WORK_CATEGORIES, type CaseStudy } from "./WorkPage.data";
import styles from "./WorkPage.module.css";

/**
 * mossway.co/work: the gardens Mossway has built with restaurants, schools,
 * offices and one family in Glasgow, and a case study for each.
 *
 * Built from blocks: a CollectionHeader over a Portfolio that filters by the
 * kind of place, and, for a case study, a `split` DetailHeader with its facts,
 * the story in Prose, more work in a second Portfolio and a CallToAction.
 * Opening a project swaps the list for its case study inside the page; no
 * link leaves the preview.
 */

const CATEGORY_LABEL: Record<string, string> = Object.fromEntries(
  WORK_CATEGORIES.map((c) => [c.id, c.label]),
);

export function WorkPage() {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);
  const [open, setOpen] = useState<string | null>(null);
  // The page's own, so the filter is where it was left after a case study.
  const [category, setCategory] = useState<string | null>(null);
  const rootRef = useViewTop<HTMLDivElement>(open);

  const study = open ? CASE_STUDIES.find((s) => s.id === open) : undefined;

  const item = (s: CaseStudy): PortfolioItem => ({
    id: s.id,
    title: s.title,
    description: s.summary,
    image: { src: s.photo.src, alt: s.photo.alt, width: s.photo.width, height: s.photo.height },
    categories: s.categories,
    tags: [s.client, s.location],
    render: asButton(),
    onClick: () => setOpen(s.id),
  });

  return (
    <div ref={rootRef} className={styles.work}>
      <SiteHeader current={study ? undefined : "work"} />

      <div className={styles.main}>
        {study ? (
          <CaseStudyView
            study={study}
            more={CASE_STUDIES.filter((s) => s.id !== study.id)
              .sort(
                (a, b) =>
                  Number(b.categories.some((c) => study.categories.includes(c))) -
                  Number(a.categories.some((c) => study.categories.includes(c))),
              )
              .slice(0, 3)
              .map(item)}
            onBack={() => setOpen(null)}
          />
        ) : (
          <>
            <CollectionHeader
              padding="sm"
              eyebrow="Our work"
              title="Gardens we have built with other people"
              description="Kitchens that cut to order, classrooms that eat their homework, and one studio that has not killed a plant since January."
              actions={
                <Button icon={icon("chat")} onClick={() => go("contact")}>
                  Start a project
                </Button>
              }
            />

            <Portfolio
              className={underHeader}
              padding="sm"
              aria-label="Projects"
              items={CASE_STUDIES.map(item)}
              filter={{ categories: [...WORK_CATEGORIES], allLabel: "All work" }}
              filterLabel="Kind of place"
              resultsLabel="{count} projects"
              category={category}
              onCategoryChange={setCategory}
              noResults={
                <p className={styles.empty}>Nothing here yet. Yours could be the first.</p>
              }
            />

            <CallToAction
              tone="subtle"
              title="Growing for more than one kitchen?"
              description="Tell us about the room and who eats there. We will plan the gardens, the schedule and the top-ups with you."
              actions={
                <>
                  <Button size="lg" onClick={() => go("contact")}>
                    Talk to us
                  </Button>
                  <Button size="lg" intent="secondary" onClick={() => go("store")}>
                    See the gardens
                  </Button>
                </>
              }
            />
          </>
        )}
      </div>

      <SiteFooter current={study ? undefined : "work"} />
    </div>
  );
}

// ─── A case study ─────────────────────────────────────────────────────────────

function CaseStudyView({
  study,
  more,
  onBack,
}: {
  study: CaseStudy;
  more: PortfolioItem[];
  onBack: () => void;
}) {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);

  return (
    <article>
      <DetailHeader
        layout="split"
        breadcrumbs={[
          { label: "Work", render: asCrumb(), onClick: onBack },
          { label: study.client },
        ]}
        tags={study.categories.map((c) => CATEGORY_LABEL[c] ?? c)}
        eyebrow="Case study"
        title={study.title}
        description={study.summary}
        meta={[
          { label: "Client", value: study.client },
          { label: "Where", value: study.location },
          { label: "Installed", value: study.installed },
          {
            label: "Gardens",
            value: study.gardens,
            // The one fact that leads somewhere: the gardens are in the shop.
            render: asButton(),
            onClick: () => go("store"),
          },
          { label: "Harvest", value: study.harvest },
        ]}
        actions={
          <Button icon={icon("chat")} onClick={() => go("contact")}>
            Plan a garden like this
          </Button>
        }
        media={
          <img
            className={styles.photo}
            src={study.photo.src}
            alt={study.photo.alt}
            width={study.photo.width}
            height={study.photo.height}
            decoding="async"
          />
        }
      />

      <Section width="sm" padding="sm">
        <Prose size="lg">
          <h2>The brief</h2>
          <p>{study.brief}</p>
          <h2>What we built</h2>
          <p>{study.built}</p>
          <blockquote>
            <p>{study.quote.text}</p>
            <footer>{study.quote.by}</footer>
          </blockquote>
          <h2>A season on</h2>
          <p>{study.result}</p>
        </Prose>
      </Section>

      <Portfolio
        tone="subtle"
        title="More work"
        description="Other rooms, other harvests."
        items={more}
        actions={
          <Button intent="secondary" size="sm" onClick={onBack}>
            All work
          </Button>
        }
      />
    </article>
  );
}
