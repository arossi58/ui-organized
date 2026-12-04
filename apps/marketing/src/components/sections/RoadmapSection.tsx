import { SectionHeader } from "@ui-organized/react";
import { Section } from "@ui-organized/react-blocks";
import { Reveal } from "../Reveal";
import { RoadmapBoard } from "../roadmap/RoadmapBoard";
import { SyncStatus } from "../roadmap/SyncStatus";
import { useRoadmap } from "../../hooks/useRoadmap";
import { isRoadmapEmpty } from "../../lib/roadmap";
import "./roadmap-section.css";

/**
 * Roadmap as a homepage section (SITE.md §7) — the public, read-only kanban
 * that mirrors the GitHub Projects board, styled with the design system's own
 * surfaces, status badges, and tokens (the Branding "What we're working on"
 * mockup). The header pairs the editorial title + invite copy with a live
 * "last updated" status badge; the board renders from the load state machine.
 */
export function RoadmapSection() {
  const roadmap = useRoadmap();
  const hasData = roadmap.status === "ready" && roadmap.data && !isRoadmapEmpty(roadmap.data);

  return (
    <Section tone="none" padding="none" className="site-section roadmap-section" id="roadmap">
      <Reveal>
        <SectionHeader
          className="roadmap-section__head"
          title="What we’re working on"
          description={
            <>
              What we have in progress, pulled from our GitHub board. If you
              want to help with something here, or have an idea that
              isn&rsquo;t on it,{" "}
              <a className="roadmap-section__link" href="#contact">
                tell us below.
              </a>
            </>
          }
          actions={
            hasData && roadmap.data ? (
              <SyncStatus data={roadmap.data} fromFixture={roadmap.fromFixture} />
            ) : undefined
          }
        />
      </Reveal>

      <div className="roadmap-section__board">
        <RoadmapBoard state={roadmap} />
      </div>
    </Section>
  );
}
