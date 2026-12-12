import type { ComponentType, CSSProperties } from "react";
import { Icon } from "@ui-organized/react";
import {
  Braces,
  CodeXml,
  Hash,
  Layers,
  Palette,
  PenTool,
  Shapes,
  Terminal,
  Type,
  Variable,
} from "lucide-react";
import "./hero-burst.css";

type LucideIcon = ComponentType<Record<string, unknown>>;

interface Tile {
  icon: LucideIcon;
  /** Which side of the heading it flanks: code on the left, design on the right. */
  side: "left" | "right";
  /** How far out from the heading's edge it lands, in px. */
  off: number;
  /** How high it lands, from just over the mockup (0) to just under the nav (1). */
  lift: number;
  /** Tilt it settles at, in degrees. */
  rot: number;
  /** The spot it fills, in px; the glyph is three quarters of it. */
  size: number;
  /** Stagger, in ms. */
  delay: number;
}

/**
 * Code and design symbols, landing in a loose cluster either side of the
 * heading. hero-burst.css measures `off` from the heading's own edge, so they
 * hug it at every width.
 */
const TILES: Tile[] = [
  { icon: CodeXml, side: "left", off: 4, lift: 0.62, rot: -12, size: 36, delay: 0 },
  { icon: Braces, side: "left", off: 56, lift: 0.08, rot: 9, size: 30, delay: 90 },
  { icon: Terminal, side: "left", off: 74, lift: 0.95, rot: 14, size: 32, delay: 40 },
  {
    icon: Variable,
    side: "left",
    off: 118,
    lift: 0.4,
    rot: -8,
    size: 30,
    delay: 140,
  },
  {
    icon: Hash,
    side: "left",
    off: 150,
    lift: 0.88,
    rot: -16,
    size: 26,
    delay: 190,
  },
  { icon: PenTool, side: "right", off: 4, lift: 0.08, rot: 10, size: 32, delay: 60 },
  {
    icon: Palette,
    side: "right",
    off: 30,
    lift: 0.9,
    rot: -10,
    size: 36,
    delay: 20,
  },
  {
    icon: Layers,
    side: "right",
    off: 84,
    lift: 0.45,
    rot: 8,
    size: 30,
    delay: 110,
  },
  {
    icon: Shapes,
    side: "right",
    off: 128,
    lift: 0.05,
    rot: -14,
    size: 28,
    delay: 170,
  },
  { icon: Type, side: "right", off: 140, lift: 0.82, rot: 16, size: 26, delay: 220 },
];

/**
 * What rises from behind the hero mockup while the heading or its button is
 * hovered or focused: a brand-coloured sunset glow under the heading, rising
 * over the window's top edge, and code and design symbols (bare glyphs in the
 * brand colour) that pop up round it.
 *
 * Rendered inside the stage beneath the mockup (z-index -1 in hero-burst.css),
 * so everything waits hidden behind the window and only shows once it clears
 * the edge. Purely decorative and click-through. HeroShowcase sets
 * `data-cta-lit` on the sticky, which is all that drives it.
 */
export function HeroBurst() {
  return (
    <div className="hero-burst" aria-hidden="true">
      <span className="hero-burst__sky" />
      {TILES.map((tile) => (
        <span
          key={`${tile.side}-${tile.off}`}
          className={`hero-burst__tile hero-burst__tile--${tile.side}`}
          style={
            {
              "--off": `${tile.off}px`,
              "--lift": tile.lift,
              "--rot": `${tile.rot}deg`,
              "--s": `${tile.size}px`,
              "--delay": `${tile.delay}ms`,
            } as CSSProperties
          }
        >
          <span className="hero-burst__face">
            <Icon name={tile.icon} size={Math.round(tile.size * 0.75)} />
          </span>
        </span>
      ))}
    </div>
  );
}
