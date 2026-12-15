/**
 * The docs' two card grids.
 *
 * - `SectionCardGrid` (Introduction): ticket-shaped section cards from the
 *   Figma "card grid" frame, a tinted tile with a half-circle bite out of each
 *   side, a title and a motif. The bites are a mask on a background layer rather
 *   than circles painted in the page colour (as the Figma frame draws them), so
 *   they show whatever is behind the card in either theme, and the focus ring,
 *   which sits on the link itself, is not masked away with them.
 * - `PreviewCardGrid` (a section page): plain design-system cards, each a live
 *   preview of the component above its name.
 */
import type * as React from "react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Card } from "@ui-organized/react";
import { PreviewThumbnail } from "../components";
import { inspectStory, type DocsComponent, type DocsStory } from "../registry";
import { getDocsSections, sectionPath, type DocsSectionInfo, type DocsSectionLink } from "./sections";
import styles from "./section-cards.module.css";

/** Strip export-only attributes so several motifs can share a page. */
function motifMarkup(svg: string): string {
  return svg.replace(/\s(?:id|style)="[^"]*"/g, "");
}

function SectionCard({ section }: { section: DocsSectionInfo }) {
  return (
    <li className={styles.cell}>
      <Link to={sectionPath(section.slug)} className={styles.card} data-tone={section.tone}>
        <span className={styles.title}>{section.name}</span>
        <span
          className={styles.motif}
          data-motif={section.slug}
          aria-hidden="true"
          // Static SVG from this repo (Figma's export), never user content.
          dangerouslySetInnerHTML={{ __html: motifMarkup(section.motif) }}
        />
      </Link>
    </li>
  );
}

/** One card per sidebar section, in sidebar order. */
export function SectionCardGrid({ label = "Docs sections" }: { label?: string }) {
  const sections = getDocsSections();
  return (
    <ul className={styles.grid} aria-label={label}>
      {sections.map((section) => (
        <SectionCard key={section.slug} section={section} />
      ))}
    </ul>
  );
}

/**
 * True once the element has come within a screen of the viewport, and from then
 * on. A section page can hold 29 live components (Forms) or 26 charts; mounting
 * them as they near the screen keeps the first paint to the ones in view.
 */
function useNearViewport<T extends Element>() {
  const ref = useRef<T>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || near) return;
    if (typeof IntersectionObserver === "undefined") {
      setNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: "100% 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);
  return [ref, near] as const;
}

/**
 * The preview: the component's Inspect story, drawn small and made inert, so
 * it reads as a picture and every click and tab stop belongs to the card's
 * link. A page with a motif (everything in Foundations) shows that instead,
 * and one with neither shows its one-line description.
 */
/** The desktop width a full-page story (a block, the app shell) lays out at. */
const WIDE_STAGE = 1280;

/**
 * The scale a full-page story is drawn at: the card's width over a desktop
 * page's. Measured, because a card's width depends on the grid, and CSS can't
 * divide one length by another to get a scale.
 */
function useWideScale(ref: React.RefObject<HTMLDivElement | null>, wide: boolean) {
  const [scale, setScale] = useState<number>();
  useEffect(() => {
    const node = ref.current;
    if (!wide || !node || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setScale(entry.contentRect.width / WIDE_STAGE);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, wide]);
  return scale;
}

/** The most a control is drawn at: small, but still a believable size. */
const MAX_SCALE = 0.6;

/** Room left between an anchored overlay and the window's edge, in screen px. */
const OVERLAY_MARGIN = 8;

/**
 * The scale that fits a story's whole height in the window, never above
 * MAX_SCALE. A chart is a 240px plot under a caption and a legend, taller than
 * the window at 60%, and centred it lost its top and bottom both. Measured on
 * the stage's layout height, which the transform doesn't change; only the
 * height, since a fluid story (a chart) widens as the scale drops, which would
 * chase its own tail if width were fitted too.
 */
function useFitScale(ref: React.RefObject<HTMLDivElement | null>, active: boolean) {
  const [scale, setScale] = useState<number>();
  const [shift, setShift] = useState(0);
  useEffect(() => {
    const node = ref.current;
    const stage = node?.querySelector<HTMLElement>("[data-preview-stage]");
    const frame = stage?.parentElement;
    if (!active || !node || !stage || !frame || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const pad = Number.parseFloat(getComputedStyle(frame).paddingBlockStart) || 0;
      const needed = stage.offsetHeight + pad * 2;
      if (!needed) return;
      const height = node.clientHeight;
      let next = Math.min(MAX_SCALE, height / needed);

      // An anchored overlay (a menu, a popover) hangs off its trigger outside
      // the stage's box, so the stage's height doesn't count it. Fit the stage
      // and its overlays together, and shift the lot so that span is centred:
      // a menu that drops below a centred trigger would otherwise need twice
      // the room. Measured in unscaled pixels from the window's centre, with
      // the current shift taken back out. Only overlays placed by the
      // positioner (`--x`/`--y`); a dialog or sheet is sized to the window and
      // fits at any scale.
      const style = getComputedStyle(frame);
      const current = Number.parseFloat(style.getPropertyValue("--preview-scale")) || MAX_SCALE;
      const shifted = Number.parseFloat(style.getPropertyValue("--preview-shift")) || 0;
      const box = node.getBoundingClientRect();
      const centre = box.top + box.height / 2 + shifted;
      const stageBox = stage.getBoundingClientRect();
      let top = (stageBox.top - centre) / current;
      let bottom = (stageBox.bottom - centre) / current;
      let anchored = false;
      for (const positioner of frame.querySelectorAll<HTMLElement>('[data-part="positioner"]')) {
        if (!positioner.style.transform.includes("var(--x")) continue;
        const rect = positioner.getBoundingClientRect();
        if (!rect.height || rect.top < box.top - box.height) continue; // still parked off-screen
        anchored = true;
        top = Math.min(top, (rect.top - centre) / current);
        bottom = Math.max(bottom, (rect.bottom - centre) / current);
      }
      let shift = 0;
      if (anchored) {
        next = Math.min(next, (height - OVERLAY_MARGIN * 2) / (bottom - top));
        shift = (-(top + bottom) / 2) * next;
      }
      setShift((prev) => (Math.abs(prev - shift) < 0.5 ? prev : shift));

      setScale((prev) => (prev !== undefined && Math.abs(prev - next) < 0.005 ? prev : next));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    observer.observe(stage);
    // Overlays are placed after mount, a frame or two later, by rewriting the
    // positioner's style; nothing resizes, so watch for that.
    const placed = new MutationObserver(measure);
    placed.observe(frame, { subtree: true, attributes: true, attributeFilter: ["style", "data-state"] });
    return () => {
      observer.disconnect();
      placed.disconnect();
    };
  }, [ref, active]);
  return { scale, shift };
}

/**
 * Widths for stories that fill their container: centred in a card's window
 * they shrink to nothing (a signature pad is `width: 100%`), so they get the
 * width they'd have in a form.
 */
const PREVIEW_WIDTHS: Record<string, number> = {
  "signature-pad": 360,
};

/**
 * Overlays whose Inspect story can't simply be opened: the command menu's
 * trigger holds its own `open` state, and the tour starts from a click. Each
 * has a story that renders already open.
 */
const OPEN_STORIES: Record<string, string> = {
  "command-menu": "Open",
  tour: "AnchoredStep",
};

/**
 * The story a card shows. An overlay's trigger alone says nothing about it, so
 * an overlay is shown open: `open` on its Inspect story's root, controlled and
 * with no `onOpenChange`, so it stays open (a tooltip would otherwise close on
 * the first scroll). That's safe in a card because `PreviewThumbnail` contains
 * overlays (in place, in the card's window, with no focus trap or scroll lock).
 */
function previewStory(component: DocsComponent): { story: DocsStory; args: DocsStory["args"] } | undefined {
  const named = OPEN_STORIES[component.slug];
  const open = named && component.stories.find((s) => s.exportName === named);
  if (open) return { story: open, args: open.args };
  const story = inspectStory(component);
  if (!story) return undefined;
  if (component.category !== "Overlay") return { story, args: story.args };
  return { story, args: { ...story.args, open: true } };
}

function CardPreview({ link }: { link: DocsSectionLink }) {
  const [ref, near] = useNearViewport<HTMLDivElement>();
  const preview = !link.motif && link.component ? previewStory(link.component) : undefined;
  const story = preview?.story;
  // Blocks and the app shell are pages, not controls: laid out at a phone's
  // worth of width they collapse into a column of single words.
  const wide = story?.layout === "fullscreen";
  const wideScale = useWideScale(ref, wide);
  const fit = useFitScale(ref, Boolean(story) && !wide && near);
  const scale = wide ? wideScale : fit.scale;
  const shift = wide ? 0 : fit.shift;

  // React 18 has no `inert` prop; set the attribute directly.
  useEffect(() => {
    ref.current?.setAttribute("inert", "");
  }, [ref]);

  // A context menu opens where it was right-clicked, so `open` alone
  // parks it off-screen with no point to anchor to. Right-click its area once,
  // near the top left, so the menu drops into the card's window.
  useEffect(() => {
    if (!near || !story) return;
    const frame = window.setTimeout(() => {
      const trigger = ref.current?.querySelector<HTMLElement>('[data-part="context-trigger"]');
      if (!trigger) return;
      const box = trigger.getBoundingClientRect();
      trigger.dispatchEvent(
        new MouseEvent("contextmenu", {
          bubbles: true,
          cancelable: true,
          clientX: box.left + box.width * 0.3,
          clientY: box.top + box.height * 0.15,
        }),
      );
    }, 50);
    return () => window.clearTimeout(frame);
  }, [near, story, ref]);

  return (
    <div className={styles.preview} ref={ref} aria-hidden="true">
      {story ? (
        <div
          className={styles.previewScale}
          data-wide={wide || undefined}
          style={
            scale
              ? ({ "--preview-scale": scale, "--preview-shift": `${shift}px` } as React.CSSProperties)
              : undefined
          }
        >
          {near && (!wide || scale) && (
            <PreviewThumbnail label={link.name}>
              {link.component && PREVIEW_WIDTHS[link.component.slug] ? (
                <div style={{ inlineSize: PREVIEW_WIDTHS[link.component.slug] }}>
                  <story.Story args={preview!.args} />
                </div>
              ) : (
                <story.Story args={preview!.args} />
              )}
            </PreviewThumbnail>
          )}
        </div>
      ) : link.motif ? (
        <span
          className={`${styles.motif} ${styles.previewMotif}`}
          // Static SVG from this repo (Figma's export), never user content.
          dangerouslySetInnerHTML={{ __html: motifMarkup(link.motif) }}
        />
      ) : (
        <p className={styles.previewText}>{link.description}</p>
      )}
    </div>
  );
}

/** A section page's cards: a live preview of each component above its name. */
export function PreviewCardGrid({ links, label }: { links: DocsSectionLink[]; label: string }) {
  return (
    <ul className={`${styles.grid} ${styles.previewGrid}`} aria-label={label}>
      {links.map((link) => (
        <li key={link.to}>
          <Card padding="none" className={styles.previewCard}>
            <CardPreview link={link} />
            {/* The link is the title; its ::after stretches over the card, so the
                whole card is the click target without a block-level <a>
                wrapping a live component's own markup. */}
            <Link to={link.to} className={styles.previewTitle}>
              {link.name}
            </Link>
          </Card>
        </li>
      ))}
    </ul>
  );
}
