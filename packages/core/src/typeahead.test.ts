import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  TYPEAHEAD_TIMEOUT,
  createTypeaheadState,
  isTypeaheadKey,
  isTypingAhead,
  typeahead,
  type TypeaheadOptions,
} from "./typeahead.js";

interface Option {
  label: string;
  disabled?: boolean;
}

const COUNTRIES: Option[] = [{ label: "United States" }, { label: "Canada" }, { label: "Mexico" }];

/** Type each key into one search, from the item at `current`, and say what each found. */
function typeKeys(
  keys: string,
  items: readonly Option[],
  current: number,
  extra: Partial<TypeaheadOptions<Option>> = {},
) {
  const state = createTypeaheadState();
  const found: (string | undefined)[] = [];
  let at = current;
  for (const key of keys) {
    const item = typeahead(state, key, {
      items,
      current: at,
      text: (option) => option.label,
      disabled: (option) => !!option.disabled,
      ...extra,
    });
    found.push(item?.label);
    if (item) at = items.indexOf(item);
  }
  return found;
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("typeahead", () => {
  it("finds the next item starting with a letter, in either case, wrapping past the end", () => {
    // Issue 305: Canada chosen, U finds United States, which is before it.
    expect(typeKeys("u", COUNTRIES, 1)).toEqual(["United States"]);
    expect(typeKeys("M", COUNTRIES, 1)).toEqual(["Mexico"]);
    // With nothing current, the search starts at the top.
    expect(typeKeys("c", COUNTRIES, -1)).toEqual(["Canada"]);
  });

  it("finds nothing, rather than the current item, when only the current item matches", () => {
    expect(typeKeys("c", COUNTRIES, 1)).toEqual([undefined]);
    expect(typeKeys("z", COUNTRIES, 1)).toEqual([undefined]);
  });

  it("cycles through the items sharing a letter when the letter is typed again", () => {
    const items = [
      { label: "Apple" },
      { label: "Avocado" },
      { label: "Banana" },
      { label: "Apricot" },
    ];
    // "aa" and "aaa" search for "a", so each press moves on to the next A.
    expect(typeKeys("aaaa", items, -1)).toEqual(["Apple", "Avocado", "Apricot", "Apple"]);
  });

  it("spells out a longer prefix while the keys keep coming", () => {
    const items = [{ label: "Canada" }, { label: "Cameroon" }, { label: "Chile" }];
    expect(typeKeys("ch", items, -1)).toEqual(["Canada", "Chile"]);
    expect(typeKeys("cam", items, -1)).toEqual(["Canada", "Cameroon", "Cameroon"]);
  });

  it("skips disabled items", () => {
    const items = [{ label: "Apple" }, { label: "Avocado", disabled: true }, { label: "Apricot" }];
    expect(typeKeys("a", items, 0)).toEqual(["Apricot"]);
    // Every match disabled is a search that finds nothing.
    expect(typeKeys("v", [{ label: "Vine", disabled: true }], -1)).toEqual([undefined]);
  });

  it("starts again after a pause, timed from the last key", () => {
    const state = createTypeaheadState();
    const search = (key: string, current: number) =>
      typeahead(state, key, { items: COUNTRIES, current, text: (option) => option.label })?.label;

    expect(search("m", -1)).toBe("Mexico");
    vi.advanceTimersByTime(TYPEAHEAD_TIMEOUT - 1);
    // Still the same search: "mu" matches nothing.
    expect(search("u", 2)).toBeUndefined();
    expect(state.keysSoFar).toBe("mu");
    // The pause runs from the last key, so the first key's time is up and the
    // search is still alive.
    vi.advanceTimersByTime(TYPEAHEAD_TIMEOUT - 1);
    expect(isTypingAhead(state)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(isTypingAhead(state)).toBe(false);
    expect(search("u", 2)).toBe("United States");
  });

  it("keeps a key that matched nothing, so Space still belongs to the search", () => {
    const state = createTypeaheadState();
    expect(isTypingAhead(state)).toBe(false);
    typeahead(state, "z", { items: COUNTRIES, current: -1, text: (option) => option.label });
    expect(isTypingAhead(state)).toBe(true);
  });

  it("takes Space as part of a name while a search is in progress", () => {
    const items = [{ label: "La Paz" }, { label: "Lagos" }, { label: "Lima" }];
    // The list search tries the item after the current one first, so "la"
    // moves on to Lagos and "la " comes back round to La Paz.
    expect(typeKeys("la p", items, -1)).toEqual(["La Paz", "Lagos", "La Paz", "La Paz"]);
  });

  describe('match: "collection"', () => {
    it("tries the current item last, even when it still matches", () => {
      const items = [{ label: "Cat" }, { label: "Car" }];
      expect(typeKeys("ca", items, -1)).toEqual(["Cat", "Car"]);
    });

    it("compares plain lower case, so an accent is a different letter", () => {
      expect(typeKeys("e", [{ label: "École" }], -1)).toEqual([undefined]);
    });
  });

  describe('match: "dom"', () => {
    const dom = { match: "dom" } as const;

    it("tries the current item first while it still matches", () => {
      const items = [{ label: "Cat" }, { label: "Car" }];
      expect(typeKeys("ca", items, -1, dom)).toEqual(["Cat", "Cat"]);
    });

    it("still moves on from the current item for a single letter", () => {
      expect(typeKeys("u", COUNTRIES, 1, dom)).toEqual(["United States"]);
      expect(typeKeys("c", COUNTRIES, 1, dom)).toEqual([undefined]);
    });

    it("ignores accents and case, and the whitespace around the text", () => {
      const items = [{ label: "  École\n" }, { label: "Eagle" }];
      expect(typeKeys("e", items, -1, dom)).toEqual(["  École\n"]);
      expect(typeKeys("ECO", items, -1, dom)).toEqual(["  École\n", "  École\n", "  École\n"]);
    });
  });
});

describe("isTypeaheadKey", () => {
  const key = (value: string, mods: Partial<Record<"ctrl" | "meta" | "alt", boolean>> = {}) => ({
    key: value,
    ctrlKey: !!mods.ctrl,
    metaKey: !!mods.meta,
    altKey: !!mods.alt,
  });

  it("takes one printed character, Space included", () => {
    expect(isTypeaheadKey(key("a"))).toBe(true);
    expect(isTypeaheadKey(key("A"))).toBe(true);
    expect(isTypeaheadKey(key("é"))).toBe(true);
    expect(isTypeaheadKey(key(" "))).toBe(true);
  });

  it("refuses named keys and anything with Ctrl or Meta held", () => {
    expect(isTypeaheadKey(key("Enter"))).toBe(false);
    expect(isTypeaheadKey(key("ArrowDown"))).toBe(false);
    expect(isTypeaheadKey(key("a", { ctrl: true }))).toBe(false);
    expect(isTypeaheadKey(key("a", { meta: true }))).toBe(false);
  });

  it("allows Alt unless told not to, as zag's menu is", () => {
    expect(isTypeaheadKey(key("å", { alt: true }))).toBe(true);
    expect(isTypeaheadKey(key("å", { alt: true }), { alt: false })).toBe(false);
  });
});
