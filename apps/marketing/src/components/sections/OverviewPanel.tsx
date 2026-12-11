import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Button, Icon, Tag } from "@ui-organized/react";
import { ArrowRight } from "lucide-react";
import { DOC_FRAMEWORKS, FRAMEWORK_INFO, type DocFramework } from "@ui-organized/code-connect/browser";
// The state module directly, not the frameworks barrel, which would pull the
// lazily loaded docs code into the homepage.
import { FRAMEWORK_PARAM } from "../../docs/frameworks/frameworkState";
import { FrameworkLogo } from "../FrameworkLogo";
import { OverviewArtScene } from "./overview/OverviewArtScene";
import type { Pillar, PillarCta, PillarLink } from "./overview/pillars";
import { LINKS } from "../../lib/links";
import { trackEvent } from "../../lib/analytics";

/**
 * GA4 conversion events for the outbound buttons: the "leaving the site to try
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
 * The library `Button`, rendered as a router `Link` in-site or a real `<a>`
 * elsewhere through its `render` prop.
 */
function Cta({ cta }: { cta: PillarCta }) {
  const render = cta.external ? (
    // Button supplies `cta.label` as the children at runtime.
    // eslint-disable-next-line jsx-a11y/anchor-has-content
    <a href={cta.href} target="_blank" rel="noreferrer" onClick={() => trackOutbound(cta.href)} />
  ) : (
    <Link to={cta.href} />
  );
  return (
    <Button render={render} intent={cta.primary ? "primary" : "secondary"}>
      {cta.label}
    </Button>
  );
}

function InfoCard({ link }: { link: PillarLink }) {
  return (
    <li>
      <Link className="ov-panel__link" to={link.to}>
        <span className="ov-panel__link-icon">
          <Icon name={link.icon} size={20} />
        </span>
        <span className="ov-panel__link-text">
          <span className="ov-panel__link-title">
            {link.title}
            {link.badge && (
              <Tag variant="info" size="sm" emphasized={false}>
                {link.badge}
              </Tag>
            )}
          </span>
          <span className="ov-panel__link-desc">{link.desc}</span>
        </span>
        <Icon name={ArrowRight} size={16} className="ov-panel__link-arrow" />
      </Link>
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

interface OverviewPanelProps {
  pillar: Pillar;
  /** Position in the stack; each card sticks a little lower than the last. */
  index: number;
}

/**
 * One pillar of the overview: a card that sticks below the nav while the next
 * slides up over it. Copy, features, links and buttons sit on the left and the
 * pillar's animation on the right, which plays once as the card scrolls in.
 */
export function OverviewPanel({ pillar, index }: OverviewPanelProps) {
  const headingId = `overview-${pillar.id}-heading`;

  return (
    <article
      className="ov-panel"
      aria-labelledby={headingId}
      style={{ "--ov-index": index } as CSSProperties}
    >
      <div className="ov-panel__body">
        <p className="ov-panel__eyebrow">{pillar.eyebrow}</p>
        <h3 className="ov-panel__heading" id={headingId}>
          {pillar.heading}
        </h3>
        <p className="ov-panel__lead">{pillar.lead}</p>

        {pillar.features.length > 0 && (
          <ul className="ov-panel__features">
            {pillar.features.map((feature) => (
              <li key={feature.title} className="ov-panel__feature">
                <span className="ov-panel__feature-icon">
                  <Icon name={feature.icon} size={18} />
                </span>
                <span>
                  <span className="ov-panel__feature-title">{feature.title}</span>{" "}
                  <span className="ov-panel__feature-desc">{feature.desc}</span>
                </span>
              </li>
            ))}
          </ul>
        )}

        <div className="ov-panel__ctas">
          {pillar.ctas.map((cta) => (
            <Cta key={cta.label} cta={cta} />
          ))}
        </div>

        {pillar.links.length > 0 && (
          <ul className="ov-panel__links">
            {pillar.links.map((link) => (
              <InfoCard key={link.to} link={link} />
            ))}
          </ul>
        )}

        {pillar.frameworks && <FrameworkCards labelId={`overview-${pillar.id}-frameworks`} />}
      </div>

      <div className="ov-panel__stage">
        <OverviewArtScene file={pillar.art} selected />
      </div>
    </article>
  );
}
