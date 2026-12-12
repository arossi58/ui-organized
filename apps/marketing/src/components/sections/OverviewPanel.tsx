import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Icon, Tag } from "@ui-organized/react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { DOC_FRAMEWORKS, FRAMEWORK_INFO, type DocFramework } from "@ui-organized/code-connect/browser";
// The state module directly, not the frameworks barrel, which would pull the
// lazily loaded docs code into the homepage.
import { FRAMEWORK_PARAM } from "../../docs/frameworks/frameworkState";
import { FrameworkLogo } from "../FrameworkLogo";
import { OverviewArtScene } from "./overview/OverviewArtScene";
import type { Pillar, PillarLink } from "./overview/pillars";
import { LINKS } from "../../lib/links";
import { trackEvent } from "../../lib/analytics";

/**
 * GA4 conversion events for the outbound cards: the "leaving the site to try
 * it" clicks that page views can't infer. Keyed by the exact LINKS value so
 * every place a destination appears reports the same event.
 */
const OUTBOUND_EVENTS: Record<string, string> = {
  [LINKS.npmReact]: "view_npm_package",
  [LINKS.figmaLibrary]: "view_figma_library",
  [LINKS.githubFigmaPlugin]: "view_figma_plugin",
  [LINKS.figmaProfile]: "view_figma_plugin",
  [LINKS.github]: "view_github",
};

function trackOutbound(href: string): void {
  const name = OUTBOUND_EVENTS[href];
  if (name) trackEvent(name, { location: "overview" });
}

/** Get started, opened on one library: the docs read `?framework=` and keep it. */
function getStartedPath(framework: DocFramework): string {
  return `/docs/get-started?${FRAMEWORK_PARAM}=${framework}`;
}

/**
 * A link card: a router `Link` for a page on this site, or a real `<a>` that
 * opens a new tab (with its own arrow, and said so to a screen reader).
 */
function InfoCard({ link }: { link: PillarLink }) {
  const content = (
    <>
      <span className="ov-panel__link-icon">
        <Icon name={link.icon} size={20} />
      </span>
      <span className="ov-panel__link-title">
        {link.title}
        {link.badge && (
          <Tag variant="info" size="sm" emphasized={false}>
            {link.badge}
          </Tag>
        )}
      </span>
      <Icon
        name={"to" in link ? ArrowRight : ArrowUpRight}
        size={16}
        className="ov-panel__link-arrow"
      />
    </>
  );
  return (
    <li className={link.wide ? "ov-panel__link-item--wide" : undefined}>
      {"to" in link ? (
        <Link className="ov-panel__link" to={link.to}>
          {content}
        </Link>
      ) : (
        <a
          className="ov-panel__link"
          href={link.href}
          target="_blank"
          rel="noreferrer"
          onClick={() => trackOutbound(link.href)}
        >
          {content}
          <span className="ov-panel__sr">(opens in a new tab)</span>
        </a>
      )}
    </li>
  );
}

function FrameworkCards({ labelId }: { labelId: string }) {
  return (
    <div className="ov-panel__frameworks">
      <p className="ov-panel__frameworks-label" id={labelId}>
        Get started with
      </p>
      <ul className="ov-panel__framework-list" aria-labelledby={labelId}>
        {DOC_FRAMEWORKS.map((framework) => {
          const { label } = FRAMEWORK_INFO[framework];
          return (
            <li key={framework}>
              <Link
                className="ov-panel__framework"
                to={getStartedPath(framework)}
                aria-label={`Get started with ${label}`}
              >
                <FrameworkLogo framework={framework} size={30} />
                <span className="ov-panel__framework-name">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The selection box's handles: corners and edge midpoints. */
const HANDLES = ["nw", "n", "ne", "e", "se", "s", "sw", "w"] as const;

interface OverviewPanelProps {
  pillar: Pillar;
  /** Position in the stack; each card sticks a little lower than the last. */
  index: number;
}

/**
 * One pillar of the overview: a frame that sticks below the nav while the next
 * slides up over it. Copy and link cards sit on the left and the pillar's
 * animation on the right, which plays once as the frame scrolls in.
 */
export function OverviewPanel({ pillar, index }: OverviewPanelProps) {
  const headingId = `overview-${pillar.id}-heading`;

  return (
    <article
      className="ov-panel"
      aria-labelledby={headingId}
      style={{ "--ov-index": index } as CSSProperties}
    >
      {/* A selection box, shown while the frame is on top of the stack
          (overview-section.css). Decorative. */}
      <span className="ov-panel__select" aria-hidden="true">
        {HANDLES.map((handle) => (
          <i key={handle} className={`ov-panel__handle ov-panel__handle--${handle}`} />
        ))}
      </span>

      <div className="ov-panel__body">
        <h3 className="ov-panel__heading" id={headingId}>
          {pillar.heading}
        </h3>
        <p className="ov-panel__lead">{pillar.lead}</p>

        {pillar.frameworks && <FrameworkCards labelId={`overview-${pillar.id}-frameworks`} />}

        {pillar.links.length > 0 && (
          <ul className="ov-panel__links">
            {pillar.links.map((link) => (
              <InfoCard key={"to" in link ? link.to : link.href} link={link} />
            ))}
          </ul>
        )}
      </div>

      <div className="ov-panel__stage">
        <OverviewArtScene file={pillar.art} selected />
      </div>
    </article>
  );
}
