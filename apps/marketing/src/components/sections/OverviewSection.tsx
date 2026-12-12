import { useEffect, useRef } from "react";
import { SectionHeader } from "@ui-organized/react";
import { Section } from "@ui-organized/react-blocks";
import { Reveal } from "../Reveal";
import { OverviewPanel } from "./OverviewPanel";
import { OverviewBlueprint } from "./overview/OverviewBlueprint";
import { PILLARS } from "./overview/pillars";
import "./overview-section.css";

/**
 * Keep keyboard focus out from under the next card.
 *
 * A link in a stuck card can sit beneath the card stacked over it while still
 * inside the viewport, so the browser sees no reason to scroll to it and the
 * focus ring is hidden (WCAG 2.4.11). When that happens, scroll back to where
 * the focused card has just stuck, before the next one reaches it: there the
 * whole card is in view.
 */
function revealFocus(stack: HTMLElement, target: EventTarget | null) {
  if (!(target instanceof HTMLElement) || !target.matches(":focus-visible")) return;

  const panels = Array.from(stack.querySelectorAll<HTMLElement>(":scope > .ov-panel"));
  const index = panels.findIndex((panel) => panel.contains(target));
  const panel = panels[index];
  const next = panels[index + 1];
  if (!panel || !next) return;

  const style = getComputedStyle(panel);
  if (style.position !== "sticky") return;
  if (target.getBoundingClientRect().bottom <= next.getBoundingClientRect().top) return;

  // Where this card sits in the page before sticking: the stack's top plus the
  // cards and gaps above it. Heights don't change when a card sticks.
  const gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
  const above = panels
    .slice(0, index)
    .reduce((sum, card) => sum + card.offsetHeight + gap, 0);
  const naturalTop = stack.getBoundingClientRect().top + window.scrollY + above;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  window.scrollTo({
    top: naturalTop - parseFloat(style.top),
    behavior: reduced ? "instant" : "smooth",
  });
}

/**
 * Overview: the three pillars of UI Organized (Design, Tools, Code), each a
 * card that sticks below the nav as the next one stacks over it, over a
 * blueprint of the section's own construction (OverviewBlueprint).
 */
export function OverviewSection() {
  const stackRef = useRef<HTMLDivElement>(null);

  // A native listener: the stack only watches focus pass through it, so it is
  // not an interactive element.
  useEffect(() => {
    const stack = stackRef.current;
    if (!stack) return;
    const onFocusIn = (event: FocusEvent) => revealFocus(stack, event.target);
    stack.addEventListener("focusin", onFocusIn);
    return () => stack.removeEventListener("focusin", onFocusIn);
  }, []);

  return (
    <Section tone="none" className="site-section overview" id="overview">
      <OverviewBlueprint />
      <Reveal>
        <SectionHeader className="overview__head" title="An open source design system" />
      </Reveal>

      <div className="overview__stack" ref={stackRef}>
        {PILLARS.map((pillar, index) => (
          <OverviewPanel key={pillar.id} pillar={pillar} index={index} />
        ))}
      </div>
    </Section>
  );
}
