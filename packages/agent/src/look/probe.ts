/**
 * What runs inside the page. Each function is sent as source, so it must be
 * self-contained: no imports, and nothing from outside its own body.
 */

export interface TextRun {
  where: string;
  text: string;
  color: string;
  opacity: number;
  size: number;
  large: boolean;
  /** In page coordinates. */
  rects: [number, number, number, number][];
}

export interface Found {
  rule: string;
  where: string;
  detail: string;
}

/** Scrolls through, so lazy images load and scroll reveals fire, then returns to the top. */
export async function settle(): Promise<number> {
  await document.fonts.ready;
  const height = (): number => document.documentElement.scrollHeight;
  for (let y = 0; y < Math.min(height(), 12000); y += innerHeight * 0.8) {
    scrollTo({ top: y, behavior: "instant" });
    await new Promise((r) => setTimeout(r, 40));
  }
  scrollTo({ top: 0, behavior: "instant" });
  await Promise.race([Promise.all([...document.images].map((i) => i.decode().catch(() => {}))), new Promise((r) => setTimeout(r, 1500))]);
  await new Promise((r) => setTimeout(r, 250));
  return height();
}

/** Sets, or with `on` false unsets, a dark theme kept behind a class or attribute such as `.dark` or `[data-theme=dark]`. */
export function setDark(theme: string, on: boolean): void {
  const [name, value] = theme.split("=") as [string, string | undefined];
  for (const el of [document.documentElement, document.body]) {
    if (value === undefined) el.classList.toggle(name, on);
    else if (el === document.documentElement || el.hasAttribute(name)) el.setAttribute(name, on ? "dark" : "light");
  }
}

/** Enough to tell whether two modes look different. */
export function look(): string {
  const of = (el: Element | null): string => (el ? `${getComputedStyle(el).backgroundColor}|${getComputedStyle(el).color}` : "");
  return [document.documentElement, document.body, ...document.querySelectorAll("main, header, section, article, h1, p")].slice(0, 60).map(of).join(";");
}

export function inspect(touch: boolean): { found: Found[]; runs: TextRun[] } {
  const found: Found[] = [];
  const runs: TextRun[] = [];
  const name = (el: Element): string => {
    const id = el.id && !/\d{3}|^:/.test(el.id) ? `#${el.id}` : "";
    const cls = id ? "" : [...el.classList].filter((c) => /^[a-z][\w-]*$/i.test(c)).slice(0, 2).map((c) => `.${c}`).join("");
    const text = (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 32);
    return `${el.tagName.toLowerCase()}${id}${cls}${text ? ` "${text}"` : ""}`;
  };
  const visible = (el: Element): boolean => el.checkVisibility({ opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true });
  const add = (rule: string, el: Element, detail: string): void => void found.push({ rule, where: name(el), detail });
  const all = [...document.body.querySelectorAll("*")].filter((el) => !el.closest("svg *, noscript, script, style, template"));
  const width = document.documentElement.clientWidth;

  if (touch && !document.querySelector("meta[name=viewport]")) found.push({ rule: "page-overflow", where: "page", detail: `no viewport meta tag, so a phone lays it out ${width}px wide and shrinks it` });

  // Sideways scrolling, and what causes it: the innermost things past the edge that nothing clips.
  if (document.documentElement.scrollWidth > width + 1 && !/hidden|clip/.test(getComputedStyle(document.documentElement).overflowX + (getComputedStyle(document.body).overflowX === "hidden" ? "hidden" : ""))) {
    const past = all.filter((el) => {
      const r = el.getBoundingClientRect();
      if (r.right <= width + 1 || r.width === 0 || !visible(el)) return false;
      for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) if (getComputedStyle(p).overflowX !== "visible" && p.getBoundingClientRect().right <= width + 1) return false;
      return true;
    });
    const inner = past.filter((el) => ![...el.children].some((c) => past.includes(c)));
    for (const el of (inner.length ? inner : [document.body]).slice(0, 5)) add("page-overflow", el, `reaches ${Math.round(el.getBoundingClientRect().right)}px in a ${width}px window`);
  }

  /** Out of sight in a pane that scrolls, or behind a pinned bar. What's drawn there isn't its background. */
  const behind = (el: Element, r: DOMRect): boolean => [r.top + 2, r.top + r.height / 2, r.bottom - 2].some((y) => {
    const x = r.left + r.width / 2;
    for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
      if (getComputedStyle(p).overflow === "visible") continue;
      const c = p.getBoundingClientRect();
      if (x < c.left || x > c.right || y < c.top || y > c.bottom) return true;
    }
    for (let p = document.elementFromPoint(x, y); p && !p.contains(el); p = p.parentElement) if (/fixed|sticky/.test(getComputedStyle(p).position)) return true;
    return false;
  });
  for (const el of all) {
    const style = getComputedStyle(el);
    // Clipped words, unless an ellipsis or line clamp says it's on purpose.
    const words = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
    if (words && el.clientWidth > 2 && /hidden|clip/.test(style.overflowX) && style.textOverflow === "clip" && style.webkitLineClamp === "none" && (el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 6) && visible(el))
      add("clipped-text", el, `${el.scrollWidth}×${el.scrollHeight}px of content in ${el.clientWidth}×${el.clientHeight}px`);
    if (el instanceof HTMLImageElement && el.complete && !el.naturalWidth && el.currentSrc && visible(el)) found.push({ rule: "broken-image", where: `img "${el.alt.slice(0, 32)}"`, detail: "didn't load" });

    if (words && visible(el) && !el.closest("[aria-hidden=true], :disabled, [aria-disabled=true], option")) {
      const rects: TextRun["rects"] = [];
      let chars = 0;
      for (const node of el.childNodes) {
        if (node.nodeType !== 3 || !node.textContent!.trim()) continue;
        chars += node.textContent!.trim().length;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) if (r.width > 2 && r.height > 2 && r.left >= 0 && r.right <= width + 1 && r.top + scrollY >= 0 && !behind(el, r)) rects.push([r.left, r.top + scrollY, r.width, r.height]);
      }
      // Screen-reader-only text sits in a 1px box.
      const box = el.getBoundingClientRect();
      if (!rects.length || (box.width <= 2 && box.height <= 2)) continue;
      const size = parseFloat(style.fontSize);
      let opacity = 1;
      for (let p: Element | null = el; p; p = p.parentElement) opacity *= parseFloat(getComputedStyle(p).opacity);
      const fill = style.webkitTextFillColor || style.color;
      if (style.backgroundClip !== "text") runs.push({ where: name(el), text: "", color: fill, opacity, size, large: size >= 24 || (size >= 18.66 && parseInt(style.fontWeight) >= 700), rects: rects.slice(0, 6) });
      if (size < 11) add("tiny-text", el, `${+size.toFixed(1)}px`);
      const lines = new Set(rects.map((r) => Math.round(r[1]))).size;
      if (lines > 2 && chars / lines > 95) add("long-lines", el, `about ${Math.round(chars / lines)} characters a line`);
    }
    if ((el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) && el.placeholder && !el.value && !el.disabled && visible(el)) {
      const r = el.getBoundingClientRect();
      const size = parseFloat(style.fontSize);
      const inset = parseFloat(style.paddingLeft) + 2;
      runs.push({ where: `placeholder "${el.placeholder.slice(0, 32)}"`, text: "", color: getComputedStyle(el, "::placeholder").color, opacity: 1, size, large: false, rects: [[r.left + inset, r.top + scrollY + r.height / 4, Math.min(40, r.width / 2), r.height / 2]] });
    }
  }

  /** Kept for screen readers in a 1px box, or clipped away. */
  const forReaders = (el: Element): boolean => {
    for (let p: Element | null = el; p && p !== document.body; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.position !== "absolute" && s.position !== "fixed") continue;
      if ((p.clientWidth <= 2 && p.clientHeight <= 2) || /inset\((?:50|100)%|rect\((?:0|1)px/.test(s.clipPath + s.clip)) return true;
    }
    return false;
  };
  // Words on top of words, and drawing labels cut off by the edge of their drawing.
  const lines = [...document.body.querySelectorAll("h1,h2,h3,h4,h5,h6,p,a,button,li,td,th,dt,dd,label,span,strong,b,div,small,summary,figcaption,text")].flatMap((el) => {
    if (el.closest("[aria-hidden=true], [inert]") || !visible(el) || forReaders(el)) return [];
    const style = getComputedStyle(el);
    if (style.position === "fixed" || style.position === "sticky") return [];
    if (el instanceof SVGTextElement) {
      const [t, s] = [el.getBoundingClientRect(), el.ownerSVGElement!.getBoundingClientRect()];
      const out = Math.max(s.left - t.left, t.right - s.right, s.top - t.top, t.bottom - s.bottom);
      if (t.width > 4 && s.width > 24 && out > 4 && getComputedStyle(el.ownerSVGElement!).overflow !== "visible") add("clipped-text", el, `${Math.round(out)}px past the edge of its drawing`);
      return [];
    }
    return [...el.childNodes].flatMap((n) => {
      if (n.nodeType !== 3 || !n.textContent!.trim()) return [];
      const range = document.createRange();
      range.selectNodeContents(n);
      const size = parseFloat(style.fontSize);
      // The line box includes leading, which may overlap harmlessly. Compare the letters.
      return [...range.getClientRects()].filter((r) => r.width > 4 && r.height > 4).map((r) => {
        const seen = { el, left: r.left, right: r.right, top: r.top + (r.height - size * 0.7) / 2, bottom: r.bottom - (r.height - size * 0.7) / 2 };
        // Only what a scroll area is showing.
        for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
          if (getComputedStyle(p).overflow === "visible") continue;
          const c = p.getBoundingClientRect();
          seen.left = Math.max(seen.left, c.left);
          seen.right = Math.min(seen.right, c.right);
          seen.top = Math.max(seen.top, c.top);
          seen.bottom = Math.min(seen.bottom, c.bottom);
        }
        return seen;
      }).filter((r) => r.right - r.left > 4 && r.bottom - r.top > 3);
    });
  });
  const layer = (el: Element): Element | null => {
    for (let p: Element | null = el; p; p = p.parentElement) if (/fixed|sticky/.test(getComputedStyle(p).position) || p.matches("dialog, [popover]")) return p;
    return null;
  };
  /** Whether one sits in a solid box laid over the other, which hides it cleanly. */
  const covers = (a: Element, b: Element): boolean => {
    for (let p: Element | null = a; p && !p.contains(b); p = p.parentElement) {
      const s = getComputedStyle(p);
      if (s.position !== "static" && s.opacity === "1" && s.backgroundColor !== "transparent" && !/(?:, |\/ )0?(?:\.\d+)?\)$/.test(s.backgroundColor.replace(/^rgb\(.*/, ""))) return true;
    }
    return false;
  };
  lines.sort((a, b) => a.top - b.top);
  for (let i = 0, told = 0; i < lines.length && told < 5; i++) {
    const a = lines[i]!;
    for (let j = i + 1; j < lines.length && lines[j]!.top < a.bottom; j++) {
      const b = lines[j]!;
      if (a.el === b.el || Math.min(a.right, b.right) - Math.max(a.left, b.left) < 4 || Math.min(a.bottom, b.bottom) - b.top < 3) continue;
      if (layer(a.el) !== layer(b.el) || covers(a.el, b.el) || covers(b.el, a.el)) continue;
      add("text-overlap", a.el, `overlaps ${name(b.el)}`);
      told++;
      break;
    }
  }

  // Targets, measured as what responds to a finger: a label counts with its box.
  if (touch) {
    const controls = document.body.querySelectorAll<HTMLElement>("a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=tab], [role=menuitem], [role=switch], [role=checkbox], [role=radio]");
    for (const el of controls) {
      if (!visible(el) || el.closest(":disabled, [aria-hidden=true], [inert]")) continue;
      const place = el.getBoundingClientRect();
      // Parked off the page until the keyboard reaches it, as skip links are.
      if (place.bottom + scrollY <= 0 || place.right + scrollX <= 0) continue;
      let { width: w, height: h } = place;
      for (const label of (el as HTMLInputElement).labels ?? []) {
        const l = label.getBoundingClientRect();
        [w, h] = [Math.max(w, l.width), Math.max(h, l.height)];
      }
      if (w <= 2 || h <= 2) continue;
      // Links inside a sentence are exempt.
      const inline = el.tagName === "A" && getComputedStyle(el).display === "inline" && [...(el.parentElement?.childNodes ?? [])].some((n) => n.nodeType === 3 && n.textContent!.trim().length > 2);
      if (inline) continue;
      const size = `${Math.round(w)}×${Math.round(h)}px`;
      if (Math.min(w, h) < 23.5) add("small-target", el, `${size}, under 24px`);
      else if (Math.min(w, h) < 39.5) add("tight-target", el, `${size}, under the 44px a thumb wants`);
    }
  }
  return { found, runs };
}

/** What's still moving for someone who asked for less motion. */
/** The spacing WCAG 1.4.12 says people must be able to set without losing anything. */
export const WIDE_TEXT = "*:not(svg *){line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}";

/** Words that no longer fit their box. Compared before and after, so only what the spacing broke counts. */
export function cut(): Found[] {
  const found: Found[] = [];
  for (const el of document.body.querySelectorAll("*")) {
    if (el.closest("svg, [aria-hidden=true]") || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) continue;
    const style = getComputedStyle(el);
    if (el.clientWidth <= 2 || style.textOverflow !== "clip" || style.webkitLineClamp !== "none" || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    // What hides it may be the box itself, or one around it.
    const range = document.createRange();
    range.selectNodeContents(el);
    const words = range.getBoundingClientRect();
    for (let box: Element | null = el; box && box !== document.body; box = box.parentElement) {
      const s = getComputedStyle(box);
      const r = box.getBoundingClientRect();
      if (r.width <= 2) break;
      const [x, y] = [/hidden|clip/.test(s.overflowX), /hidden|clip/.test(s.overflowY)];
      if (/auto|scroll/.test(s.overflowX + s.overflowY)) break;
      if ((x && words.right - r.right > 3) || (y && words.bottom - r.bottom > 6)) {
        found.push({ rule: "text-spacing", where: `${el.tagName.toLowerCase()}${[...el.classList].slice(0, 2).map((c) => `.${c}`).join("")} "${(el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 32)}"`, detail: "cut off when someone widens the text spacing" });
        break;
      }
    }
  }
  return found;
}

/** What the page really wears, for comparing with the project's tokens. */
export function worn(): { role: "text" | "surface" | "border" | "radius" | "font-size"; value: string; count: number; where: string }[] {
  const seen = new Map<string, { role: "text" | "surface" | "border" | "radius" | "font-size"; value: string; count: number; where: string }>();
  for (const el of document.body.querySelectorAll("*")) {
    if (el.closest("svg, iframe, [aria-hidden=true]") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const s = getComputedStyle(el);
    const put = (role: "text" | "surface" | "border" | "radius" | "font-size", value: string): void => {
      const key = `${role}|${value}`;
      const before = seen.get(key);
      if (before) before.count++;
      else seen.set(key, { role, value, count: 1, where: `${el.tagName.toLowerCase()}${[...el.classList].filter((c) => /^[a-z][\w-]*$/i.test(c)).slice(0, 2).map((c) => `.${c}`).join("")}` });
    };
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) {
      put("text", s.color);
      put("font-size", s.fontSize);
    }
    if (!/^rgba\(.*, 0\)$|^transparent$/.test(s.backgroundColor)) put("surface", s.backgroundColor);
    if (parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== "none") put("border", s.borderTopColor);
    if (/^\d+(?:\.\d+)?px$/.test(s.borderRadius) && parseFloat(s.borderRadius) > 0 && parseFloat(s.borderRadius) < 100) put("radius", s.borderRadius);
  }
  return [...seen.values()];
}

export function moving(): Found[] {
  return document.getAnimations().flatMap((a) => {
    const effect = a.effect as KeyframeEffect | null;
    const el = effect?.target;
    if (!el || a.playState !== "running" || effect.getTiming().iterations !== Infinity) return [];
    const props = new Set(effect.getKeyframes().flatMap((k) => Object.keys(k)));
    return ["transform", "translate", "scale", "rotate", "left", "top", "backgroundPosition"].some((p) => props.has(p))
      ? [{ rule: "motion-not-reduced", where: el.tagName.toLowerCase() + [...el.classList].slice(0, 2).map((c) => `.${c}`).join(""), detail: `${(a as CSSAnimation).animationName ?? "an animation"} loops with reduced motion on` }]
      : [];
  });
}

/** Words that can be seen once the page has been scrolled through. */
export function shown(): string[] {
  const out = new Set<string>();
  for (const el of document.body.querySelectorAll("*"))
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim().length > 2) && !el.closest("svg, script, style, noscript") && el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) out.add(`${el.tagName} ${el.textContent!.replace(/\s+/g, " ").trim().slice(0, 80)}`);
  return [...out].slice(0, 2000);
}

/** With reduced motion on: words that never arrive, and what a script moves anyway. */
export async function quiet(shown: string[]): Promise<Found[]> {
  const found: Found[] = [];
  const wait = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
  const name = (el: Element): string => {
    const cls = [...el.classList].filter((c) => /^[a-z][\w-]*$/i.test(c)).slice(0, 2).map((c) => `.${c}`).join("");
    const text = (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 32);
    return `${el.tagName.toLowerCase()}${cls}${text ? ` "${text}"` : ""}`;
  };
  const visible = (el: Element): boolean => el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  const key = (el: Element): string => `${el.tagName} ${el.textContent!.replace(/\s+/g, " ").trim().slice(0, 80)}`;
  await wait(900);
  const worded = [...document.body.querySelectorAll("*")].filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim().length > 2) && !el.closest("svg, script, style, noscript"));
  const here = new Set(worded.filter(visible).map(key));
  const wanted = new Set(shown);
  // Laid out but see-through. `display: none` is a choice, such as a pause button with nothing to pause.
  const lost = worded.filter((el) => !visible(el) && el.checkVisibility() && !el.closest("[aria-hidden=true], [inert]") && wanted.has(key(el)) && !here.has(key(el)));
  let said = 0;
  for (const el of lost.slice(0, 40)) {
    if (said >= 5) break;
    el.scrollIntoView({ block: "center", behavior: "instant" });
    await wait(400);
    if (visible(el)) continue;
    // A slide waiting its turn has another one showing in its place.
    const r = el.getBoundingClientRect();
    if (worded.some((o) => { const b = o.getBoundingClientRect(); return visible(o) && !o.contains(el) && b.left < r.right - 4 && b.right > r.left + 4 && b.top < r.bottom - 4 && b.bottom > r.top + 4; })) continue;
    found.push({ rule: "lost-without-motion", where: name(el), detail: "shows with motion, and is invisible without it" });
    said++;
  }

  scrollTo({ top: 0, behavior: "instant" });
  await wait(700);
  const running = new Set(document.getAnimations().map((a) => (a.effect as KeyframeEffect | null)?.target));
  const all = [...document.body.querySelectorAll("*")].filter((el) => visible(el)).slice(0, 4000);
  const pose = (el: Element): [number, number, number, number] => {
    const s = getComputedStyle(el);
    const m = new DOMMatrixReadOnly(s.transform === "none" ? "" : s.transform);
    const [x = 0, y = 0] = s.translate === "none" ? [] : s.translate.split(" ").map((v) => (v.endsWith("%") ? 0 : parseFloat(v)));
    return [m.e + x, m.f + y, m.b, el.scrollLeft];
  };
  const differs = (a: number[], b: number[]): boolean => a.some((v, i) => Math.abs(v - b[i]!) > (i === 2 ? 0.01 : 0.5));
  const still = async (): Promise<Map<Element, number[]>> => new Map(all.map((el) => [el, pose(el)]));
  const times = [await still()];
  for (let i = 0; i < 3; i++) {
    await wait(250);
    times.push(await still());
  }
  const loops = all.filter((el) => !running.has(el) && times.slice(1).every((t, i) => differs(t.get(el)!, times[i]!.get(el)!)));
  for (const el of loops.slice(0, 4)) found.push({ rule: "motion-not-reduced", where: name(el), detail: "a script keeps moving it with reduced motion on" });

  const step = Math.round(innerHeight / 3);
  const steps = Math.min(5, Math.floor((document.documentElement.scrollHeight - innerHeight) / step));
  if (steps >= 3) {
    const places = [await still()];
    for (let i = 1; i <= steps; i++) {
      scrollTo({ top: i * step, behavior: "instant" });
      await wait(150);
      places.push(await still());
    }
    // Back at the same place it should look the same. If not, it was time that moved it, such as a counter.
    scrollTo({ top: 2 * step, behavior: "instant" });
    await wait(700);
    const again = await still();
    scrollTo({ top: 0, behavior: "instant" });
    const drift = all.filter((el) => !loops.includes(el) && Math.abs(again.get(el)![0]! - places[2]!.get(el)![0]!) + Math.abs(again.get(el)![1]! - places[2]!.get(el)![1]!) < 4 && places.slice(1).filter((p, i) => {
      const [a, b] = [places[i]!.get(el)!, p.get(el)!];
      // Moved by exactly the scroll, it's being held in place, like a sticky header or a long list's rows.
      return differs(a.slice(0, 3), b.slice(0, 3)) && Math.abs(b[1]! - a[1]! - step) > 2;
    }).length >= 3);
    for (const el of drift.slice(0, 4)) found.push({ rule: "motion-not-reduced", where: name(el), detail: "drifts as the page scrolls, with reduced motion on" });
  }
  return found;
}

/** Phone and email links that don't go to what they show. */
export function contacts(): Found[] {
  const found: Found[] = [];
  for (const a of document.querySelectorAll<HTMLAnchorElement>("a[href^='tel:'], a[href^='mailto:']")) {
    const text = (a.textContent ?? "").replace(/\s+/g, " ").trim();
    const goes = decodeURIComponent(a.getAttribute("href")!.replace(/^\w+:(?:\/\/)?/, "").split(/[?;,]/)[0]!).trim();
    let ok = true;
    if (a.protocol === "mailto:") {
      const shown = text.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g);
      ok = !shown || shown.some((s) => s.toLowerCase() === goes.toLowerCase());
    } else {
      // National or international, with or without the 0 a country drops: the shorter has to end the longer.
      const bare = (s: string): string => s.replace(/\(0\)/, "").replace(/\D/g, "").replace(/^0+/, "");
      const shown = (text.replace(/\b(?:ext|x)\b.*$/i, "").match(/[+(\d][\d\s().\/-]{5,}\d/g) ?? []).map(bare).filter((s) => s.length >= 7);
      ok = !shown.length || shown.some((s) => bare(goes).endsWith(s) || (bare(goes).length >= 7 && s.endsWith(bare(goes))));
    }
    if (!ok) found.push({ rule: "link-mismatch", where: `a "${text.slice(0, 40)}"`, detail: `goes to ${goes}` });
  }
  return found;
}

/** What's wrong with how the page introduces itself, if anything. */
export function head(): string | null {
  const wrong: string[] = [];
  if (/^(Vite App|Vite \+ \w+( \+ TS)?|React App|Create Next App|Svelte app|Document|Untitled)$/i.test(document.title.trim())) wrong.push(`the title is still "${document.title.trim()}"`);
  const image = document.querySelector("meta[property='og:image'], meta[name='og:image']")?.getAttribute("content");
  if (image !== null && image !== undefined && !/^https?:\/\//.test(image)) wrong.push(`og:image is "${image.slice(0, 60)}", which other sites can't open`);
  return wrong.join(", ") || null;
}

/**
 * How the page fits its window: how much of it is pinned, whether everything can be
 * reached, what covers the end, and what scrolls inside what. Leaves the page at the top.
 */
export async function frame(): Promise<Found[]> {
  const found: Found[] = [];
  const name = (el: Element): string => {
    const id = el.id && !/\d{3}|^:/.test(el.id) ? `#${el.id}` : "";
    const cls = id ? "" : [...el.classList].filter((c) => /^[a-z][\w-]*$/i.test(c)).slice(0, 2).map((c) => `.${c}`).join("");
    const text = (el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 32);
    return `${el.tagName.toLowerCase()}${id}${cls}${text ? ` "${text}"` : ""}`;
  };
  const add = (rule: string, el: Element, detail: string): void => void found.push({ rule, where: name(el), detail });
  const visible = (el: Element): boolean => el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && !el.closest("[inert], [aria-hidden=true]");
  const paint = (): Promise<void> => new Promise((r) => setTimeout(r, 60));
  // An open dialog is judged by itself, not as part of the page.
  if (document.querySelector("dialog[open], [aria-modal=true]") && visible(document.querySelector("dialog[open], [aria-modal=true]")!)) return found;
  const [w, h] = [document.documentElement.clientWidth, innerHeight];
  const root = document.scrollingElement as HTMLElement;
  const all = [...document.body.querySelectorAll<HTMLElement>("*")].filter((el) => !el.closest("svg *, noscript, script, style, template"));
  const css = new Map(all.map((el) => [el, getComputedStyle(el)]));
  const scrolls = (el: Element): boolean => /auto|scroll/.test(css.get(el as HTMLElement)?.overflowY ?? "") && el.scrollHeight > el.clientHeight + 8;
  const locked = /hidden|clip/.test(getComputedStyle(document.documentElement).overflowY) || (/hidden|clip/.test(getComputedStyle(document.body).overflowY) && getComputedStyle(document.documentElement).overflowY === "visible");
  const pageScrolls = !locked && root.scrollHeight > h + 8;
  const things = all.filter((el) => (el.matches("a[href], button, input:not([type=hidden]), select, textarea, summary") || [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim())) && visible(el) && el.getBoundingClientRect().height > 4 && el.getBoundingClientRect().width > 4);

  // Below the window, with nothing between here and there that scrolls.
  const lost = things.filter((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < h - 4) return false;
    let cut = false;
    for (let p: HTMLElement | null = el; p && p !== document.body; p = p.parentElement) {
      if (scrolls(p)) return false;
      if (p !== el && /hidden|clip/.test(css.get(p)!.overflowY) && p.getBoundingClientRect().bottom <= r.top + 4 && p.clientHeight >= h * 0.5) cut = true;
      if (css.get(p)!.position === "fixed") return p.getBoundingClientRect().top < h;
    }
    return locked || cut;
  });
  if (lost.length) add("cut-off", lost[0]!, `and ${lost.length - 1} more below a ${h}px high window, where nothing scrolls to them`);

  // The page scrolls, and most of the window is a second thing that scrolls too.
  if (pageScrolls) {
    for (const el of all) {
      if (!scrolls(el) || el.tagName === "TEXTAREA" || !visible(el)) continue;
      const r = el.getBoundingClientRect();
      let pinned = false;
      for (let p: HTMLElement | null = el; p; p = p.parentElement) if (/fixed|sticky/.test(getComputedStyle(p).position)) pinned = true;
      if (!pinned && r.height > h * 0.6 && r.width > w * 0.6) {
        add("scroll-trap", el, `${Math.round(r.height)}px high and scrolls, on a page that scrolls`);
        break;
      }
    }
  }

  // What stays put, seen from the middle of the page and from its end.
  const pins = all.filter((el) => /fixed|sticky/.test(css.get(el)!.position) && visible(el));
  const bars = (): HTMLElement[] => pins.filter((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < w * 0.6 || r.height < 8 || r.height > h * 0.9 || r.bottom <= 0 || r.top >= h) return false;
    if (css.get(el)!.position === "fixed") return true;
    // Sticky, and stuck right now.
    const s = css.get(el)!;
    return (s.top !== "auto" && Math.abs(r.top - parseFloat(s.top)) < 2) || (s.bottom !== "auto" && Math.abs(h - r.bottom - parseFloat(s.bottom)) < 2);
  });
  if (pageScrolls && pins.length) {
    root.scrollTo({ top: (root.scrollHeight - h) / 2, behavior: "instant" });
    await paint();
    const rows = new Set<number>();
    const stuck = bars();
    for (const el of stuck) {
      const r = el.getBoundingClientRect();
      for (let y = Math.max(0, Math.round(r.top)); y < Math.min(h, r.bottom); y++) rows.add(y);
    }
    if (rows.size > h * 0.35) add("pinned-space", stuck.sort((a, b) => b.offsetHeight - a.offsetHeight)[0]!, `${stuck.length > 1 ? `${stuck.length} pinned bars take` : "takes"} ${Math.round((rows.size / h) * 100)}% of a ${h}px high window`);
    root.scrollTo({ top: root.scrollHeight, behavior: "instant" });
    await paint();
    for (const bar of bars()) {
      const b = bar.getBoundingClientRect();
      if (b.bottom < h - 40 || css.get(bar)!.position !== "fixed" || css.get(bar)!.pointerEvents === "none") continue;
      const under = things.find((el) => {
        const r = el.getBoundingClientRect();
        if (bar.contains(el) || el.contains(bar) || pins.some((p) => p.contains(el))) return false;
        return r.top > b.top - r.height / 2 && r.top < h && r.right > b.left && r.left < b.right;
      });
      if (under) add("end-covered", under, `under ${name(bar)}, with the page scrolled to its end`);
    }
  }
  root.scrollTo({ top: 0, behavior: "instant" });

  if (w >= 1024) for (const el of all) {
    if (!el.matches("button, select, input:not([type=hidden], [type=range], [type=checkbox], [type=radio], [type=file], [type=search])") || el.closest("[role=search], [role=grid], table") || !visible(el)) continue;
    const width = el.getBoundingClientRect().width;
    // A row that opens is a button too, and it's meant to be wide.
    if (width > 860 && (el.tagName !== "BUTTON" || (el.textContent ?? "").trim().length < 28 && !el.hasAttribute("aria-expanded"))) add("stretched", el, `${Math.round(width)}px wide`);
  }
  return found;
}

export const HIDE_TEXT = "*,*::before,*::after,*::placeholder{color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important;text-decoration-color:transparent!important}";
/** Finishes entrances and stops loops, so two pictures of the same thing match. */
export const HOLD_STILL = "*,*::before,*::after{transition:none!important;animation-duration:1ms!important;animation-delay:0s!important;animation-iteration-count:1!important;animation-fill-mode:both!important;animation-timeline:auto!important;caret-color:transparent!important;scroll-behavior:auto!important}";

export function addStyle(css: string, id: string): void {
  const style = document.createElement("style");
  style.id = id;
  style.textContent = css;
  document.head.append(style);
}

export function dropStyle(id: string): void {
  document.getElementById(id)?.remove();
}

export interface Stop {
  where: string;
  /** The same element keeps its number, so a second lap is noticed. */
  id: number;
  clip: { x: number; y: number; width: number; height: number };
  hidden: boolean;
  covered: string | null;
}

/**
 * Makes the next Tab start from the top of the page, or of the dialog that's open.
 * Otherwise it carries on from an autofocused field, or in some Chromium versions
 * from whatever was last scrolled into view, and everything before that is missed.
 */
export function fromTop(): void {
  const top = document.querySelector<HTMLElement>("dialog:modal") ?? document.body;
  const had = top.getAttribute("tabindex");
  top.tabIndex = -1;
  top.focus({ preventScroll: true });
  if (had === null) top.removeAttribute("tabindex");
  else top.setAttribute("tabindex", had);
  scrollTo(0, 0);
}

/** Where Tab has landed. */
export function focused(): Stop | null {
  let el = document.activeElement as HTMLElement | null;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement as HTMLElement;
  if (!el || el === document.body || el === document.documentElement || el.tagName === "IFRAME") return null;
  const w = window as unknown as { __stops?: Element[] };
  const stops = (w.__stops ??= []);
  if (!stops.includes(el)) stops.push(el);
  // A visually hidden input shows its focus on the label drawn for it.
  let shown: Element = el;
  let r = el.getBoundingClientRect();
  if (r.width < 6 || r.height < 6 || getComputedStyle(el).opacity === "0") {
    shown = (el as HTMLInputElement).labels?.[0] ?? el.parentElement ?? el;
    r = shown.getBoundingClientRect();
  }
  const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  const text = (el.getAttribute("aria-label") ?? el.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 32);
  const describe = (x: Element): string => `${x.tagName.toLowerCase()}${x.id ? `#${x.id}` : [...x.classList].slice(0, 2).map((c) => `.${c}`).join("")}`;
  const pad = 8;
  return {
    where: `${describe(el)}${text ? ` "${text}"` : ""}`,
    id: stops.indexOf(el),
    clip: { x: Math.max(0, r.left + scrollX - pad), y: Math.max(0, r.top + scrollY - pad), width: Math.min(r.width, 1400) + pad * 2, height: Math.min(r.height, 900) + pad * 2 },
    hidden: r.width < 2 || r.height < 2 || r.right <= 0 || r.bottom <= 0 || r.left >= innerWidth || !shown.checkVisibility({ visibilityProperty: true }),
    covered: top && top !== shown && !shown.contains(top) && !top.contains(shown) && !(top.closest("label") && (el as HTMLInputElement).labels?.length) ? describe(top) : null,
  };
}

/** One control of each look, since a hundred rows of the same button hover the same way. */
export function hoverable(): number {
  const seen = new Set<string>();
  const w = window as unknown as { __hover?: Element[] };
  const kept: Element[] = (w.__hover = []);
  for (const el of document.querySelectorAll("a[href], button, summary, [role=button], [role=tab], [role=menuitem], tr, li")) {
    const style = getComputedStyle(el);
    const key = `${el.tagName}|${el.className}|${el.getAttribute("aria-pressed") ?? el.getAttribute("aria-selected") ?? el.getAttribute("aria-current")}|${style.color}|${style.backgroundColor}`;
    const r = el.getBoundingClientRect();
    if (seen.has(key) || kept.length >= 24 || r.width < 8 || r.height < 8 || el.matches(":disabled") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    seen.add(key);
    kept.push(el);
  }
  return kept.length;
}

/** Where to point to hover it, once it's in view. */
export function aim(i: number): { x: number; y: number } | null {
  const el = (window as unknown as { __hover: Element[] }).__hover[i]!;
  if (!el.isConnected) return null;
  el.scrollIntoView({ block: "center", behavior: "instant" });
  const r = el.getBoundingClientRect();
  const at = { x: r.left + Math.min(r.width / 2, 200), y: r.top + r.height / 2 };
  const top = document.elementFromPoint(at.x, at.y);
  return top && (el.contains(top) || top.contains(el)) ? at : null;
}

/** The words in a hovered control, placed inside a picture of just that control. */
export function hovered(i: number): { clip: { x: number; y: number; width: number; height: number }; runs: TextRun[] } {
  const el = (window as unknown as { __hover: Element[] }).__hover[i]!;
  const box = el.getBoundingClientRect();
  const runs: TextRun[] = [];
  const forReaders = (from: Element): boolean => {
    for (let p: Element | null = from; p && p !== el; p = p.parentElement) if ((p.clientWidth <= 2 && p.clientHeight <= 2 && getComputedStyle(p).position === "absolute") || /inset\((?:50|100)%/.test(getComputedStyle(p).clipPath)) return true;
    return false;
  };
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let node = walk.nextNode(); node && runs.length < 8; node = walk.nextNode()) {
    const parent = node.parentElement!;
    if (!node.textContent!.trim() || parent.closest("[aria-hidden=true], :disabled") || forReaders(parent) || !parent.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    const rects = [...range.getClientRects()].filter((r) => r.width > 2 && r.height > 2).map((r): [number, number, number, number] => [r.left - box.left, r.top - box.top, r.width, r.height]);
    const style = getComputedStyle(parent);
    const size = parseFloat(style.fontSize);
    if (rects.length && !(box.width <= 2)) runs.push({ where: `${el.tagName.toLowerCase()}${[...el.classList].slice(0, 2).map((c) => `.${c}`).join("")} "${node.textContent!.trim().slice(0, 32)}"`, text: "", color: style.webkitTextFillColor || style.color, opacity: 1, size, large: size >= 24 || (size >= 18.66 && parseInt(style.fontWeight) >= 700), rects });
  }
  return { clip: { x: box.left + scrollX, y: box.top + scrollY, width: Math.max(1, box.width), height: Math.max(1, Math.min(box.height, 400)) }, runs };
}

export function refocus(id: number): void {
  ((window as unknown as { __stops: HTMLElement[] }).__stops[id] as HTMLElement & { focus(o: object): void }).focus({ focusVisible: true });
}

export function unfocus(): void {
  let el = document.activeElement as HTMLElement | null;
  while (el?.shadowRoot?.activeElement) el = el.shadowRoot.activeElement as HTMLElement;
  el?.blur();
}

/**
 * Runs in a blank tab. Reads text contrast against the pixels actually behind it,
 * so photos, gradients and translucent layers count, not only declared colours.
 */
export async function measure(png: string, runs: TextRun[]): Promise<{ i: number; ratio: number; fg: string; bg: string }[]> {
  const canvas = document.createElement("canvas");
  const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
  [canvas.width, canvas.height] = [image.width, image.height];
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(image, 0, 0);
  const swatch = document.createElement("canvas");
  swatch.width = swatch.height = 1;
  const sctx = swatch.getContext("2d", { willReadFrequently: true })!;
  const rgba = (css: string): number[] => {
    sctx.clearRect(0, 0, 1, 1);
    sctx.fillStyle = css;
    sctx.fillRect(0, 0, 1, 1);
    return [...sctx.getImageData(0, 0, 1, 1).data];
  };
  const lum = (c: number[]): number => {
    const f = (n: number): number => ((n /= 255) <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(c[0]!) + 0.7152 * f(c[1]!) + 0.0722 * f(c[2]!);
  };
  const hex = (c: number[]): string => `#${c.slice(0, 3).map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")}`;
  return runs.flatMap((run, i) => {
    const color = rgba(run.color);
    const alpha = (color[3]! / 255) * run.opacity;
    if (alpha < 0.05) return [];
    const samples: { ratio: number; fg: number[]; bg: number[] }[] = [];
    for (const [x, y, w, h] of run.rects) {
      if (y + h > canvas.height) continue;
      // Where the letters are, not the leading above and below them.
      for (let a = 0; a < 12; a++)
        for (let b = 0; b < 4; b++) {
          const bg = [...ctx.getImageData(Math.min(canvas.width - 1, Math.floor(x + ((a + 0.5) * w) / 12)), Math.floor(y + h * (0.2 + (b + 0.5) * 0.15)), 1, 1).data];
          const fg = [0, 1, 2].map((k) => color[k]! * alpha + bg[k]! * (1 - alpha));
          const [p, q] = [lum(fg), lum(bg)];
          samples.push({ ratio: (Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05), fg, bg });
        }
    }
    if (!samples.length) return [];
    samples.sort((p, q) => p.ratio - q.ratio);
    // The bad tenth, so one stray pixel doesn't decide it.
    const low = samples[Math.floor(samples.length / 10)]!;
    return [{ i, ratio: Math.floor(low.ratio * 100) / 100, fg: hex(low.fg), bg: hex(low.bg) }];
  });
}

/** Also in the blank tab. Where two pictures of the same view differ, marked on a faded copy of the later one. */
export async function compared(before: string, after: string): Promise<{ share: number; box: [number, number, number, number]; size: string; marked: string } | null> {
  const load = async (png: string): Promise<ImageBitmap> => createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
  const [a, b] = await Promise.all([load(before), load(after)]);
  const [width, height] = [Math.max(a.width, b.width), Math.max(a.height, b.height)];
  const draw = (image: ImageBitmap): ImageData => {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, width, height);
  };
  const [p, q] = [draw(a), draw(b)];
  let [count, left, top, right, bottom] = [0, width, height, 0, 0];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const off = Math.abs(p.data[i]! - q.data[i]!) + Math.abs(p.data[i + 1]! - q.data[i + 1]!) + Math.abs(p.data[i + 2]! - q.data[i + 2]!) + Math.abs(p.data[i + 3]! - q.data[i + 3]!);
      // Under this is a glyph's edge drawn a hair differently, which nobody sees.
      if (off > 36) {
        count++;
        [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x), Math.max(bottom, y)];
        q.data.set([255, 0, 110, 255], i);
      } else for (let k = 0; k < 3; k++) q.data[i + k] = 255 - (255 - q.data[i + k]!) * 0.35;
    }
  if (!count) return null;
  const canvas = new OffscreenCanvas(width, height);
  canvas.getContext("2d")!.putImageData(q, 0, 0);
  const bytes = new Uint8Array(await (await canvas.convertToBlob({ type: "image/png" })).arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
  return { share: count / (width * height), box: [left, top, right - left + 1, bottom - top + 1], size: a.height === b.height ? "" : `${a.height} to ${b.height}px tall`, marked: btoa(binary) };
}

/** Also in the blank tab. How strongly two pictures differ: 1 is not at all. */
export async function difference(before: string, after: string): Promise<{ ratio: number; pixels: number }> {
  const read = async (png: string): Promise<ImageData> => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob());
    const canvas = new OffscreenCanvas(image.width, image.height);
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0);
    return ctx.getImageData(0, 0, image.width, image.height);
  };
  const [a, b] = [await read(before), await read(after)];
  const lum = (d: Uint8ClampedArray, i: number): number => {
    const f = (n: number): number => ((n /= 255) <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4);
    return 0.2126 * f(d[i]!) + 0.7152 * f(d[i + 1]!) + 0.0722 * f(d[i + 2]!);
  };
  const ratios: number[] = [];
  for (let i = 0; i < Math.min(a.data.length, b.data.length); i += 4) {
    if (Math.abs(a.data[i]! - b.data[i]!) + Math.abs(a.data[i + 1]! - b.data[i + 1]!) + Math.abs(a.data[i + 2]! - b.data[i + 2]!) < 12) continue;
    const [p, q] = [lum(a.data, i), lum(b.data, i)];
    ratios.push((Math.max(p, q) + 0.05) / (Math.min(p, q) + 0.05));
  }
  ratios.sort((p, q) => q - p);
  return { pixels: ratios.length, ratio: Math.round((ratios[Math.floor(ratios.length / 4)] ?? 1) * 100) / 100 };
}
