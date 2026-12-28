import { describe, expect, it } from "vitest";
import {
  UNMEASURED_MARQUEE_COPIES,
  createMarqueeFill,
  initialMarqueeFill,
  marqueeMultiplier,
  nextMarqueeFill,
  type MarqueeReading,
} from "./marqueeFill.js";

describe("marqueeMultiplier", () => {
  /**
   * zag's own numbers, read from a running `@ark-ui/react` Marquee at 1280px:
   * the root's and the first copy's `clientWidth`, and the copies it drew.
   */
  it("reproduces zag's copy count", () => {
    for (const [rootSize, contentSize, copies] of [
      [1264, 172, 9],
      [1264, 252, 7],
      [1264, 68, 20],
      // Content wider than the root covers it alone.
      [1264, 1514, 2],
    ] as const) {
      expect(marqueeMultiplier(rootSize, contentSize, true) + 1).toBe(copies);
    }
  });

  it("is one copy without autoFill, or with content it could not measure", () => {
    expect(marqueeMultiplier(1264, 20, false)).toBe(1);
    expect(marqueeMultiplier(1264, 0, true)).toBe(1);
  });
});

/** A reading of 150px copies, the viewport well wider than them unless `fitted`. */
const reading = (over: Partial<MarqueeReading> = {}): MarqueeReading => ({
  rootSize: 1264,
  contentSize: 150,
  copies: 2,
  fitted: false,
  ...over,
});

describe("nextMarqueeFill", () => {
  it("counts from the latest reading, up and down", () => {
    let state = nextMarqueeFill(initialMarqueeFill(), reading());
    expect(state.count).toBe(10);
    state = nextMarqueeFill(state, reading({ rootSize: 1904, copies: 10 }));
    expect(state.count).toBe(14);
    state = nextMarqueeFill(state, reading({ rootSize: 624, copies: 14 }));
    expect(state.count).toBe(6);
    // Wider content needs fewer copies.
    state = nextMarqueeFill(state, reading({ rootSize: 624, contentSize: 320, copies: 6 }));
    expect(state.count).toBe(3);
  });

  it("ignores a reading with nothing laid out", () => {
    const before = nextMarqueeFill(initialMarqueeFill(), reading());
    expect(nextMarqueeFill(before, reading({ rootSize: 0, copies: 10 }))).toBe(before);
    expect(nextMarqueeFill(before, reading({ contentSize: 0, copies: 10 }))).toBe(before);
  });

  it("stops growing once two readings with different copies find the viewport as wide as them", () => {
    // Two 150px copies in a root that shrinks to fit them: zag's count, three.
    let state = nextMarqueeFill(
      initialMarqueeFill(),
      reading({ rootSize: 300, copies: 2, fitted: true }),
    );
    expect(state).toMatchObject({ count: 3, sizedByCopies: false });
    // Three copies make it 450px wide, and the formula asks for a fourth...
    expect(marqueeMultiplier(450, 150, true) + 1).toBe(4);
    // ...which would make it 600px wide and ask for a fifth. It is held instead.
    state = nextMarqueeFill(state, reading({ rootSize: 450, copies: 3, fitted: true }));
    expect(state).toMatchObject({ count: 3, sizedByCopies: true });
    state = nextMarqueeFill(state, reading({ rootSize: 450, copies: 3, fitted: true }));
    expect(state).toMatchObject({ count: 3, sizedByCopies: true });
  });

  it("can still shrink while it is held", () => {
    let state = nextMarqueeFill(
      initialMarqueeFill(),
      reading({ rootSize: 300, copies: 2, fitted: true }),
    );
    state = nextMarqueeFill(state, reading({ rootSize: 450, copies: 3, fitted: true }));
    // Content three times as wide fits the same root twice over.
    state = nextMarqueeFill(
      state,
      reading({ rootSize: 450, contentSize: 450, copies: 3, fitted: true }),
    );
    expect(state).toMatchObject({ count: 2, sizedByCopies: true });
  });

  it("counts again once the viewport and its copies part", () => {
    let state = nextMarqueeFill(
      initialMarqueeFill(),
      reading({ rootSize: 300, copies: 2, fitted: true }),
    );
    state = nextMarqueeFill(state, reading({ rootSize: 450, copies: 3, fitted: true }));
    expect(state.sizedByCopies).toBe(true);
    // The container now sets the width, wider than the copies.
    state = nextMarqueeFill(state, reading({ rootSize: 1000, copies: 3 }));
    expect(state).toMatchObject({ count: 8, sizedByCopies: false });
  });

  it("is not held by a viewport that is as wide as its copies once, by chance", () => {
    // A container exactly two copies wide.
    let state = nextMarqueeFill(
      initialMarqueeFill(),
      reading({ rootSize: 300, copies: 2, fitted: true }),
    );
    expect(state.count).toBe(3);
    // The third copy runs past it, as copies in a container do.
    state = nextMarqueeFill(state, reading({ rootSize: 300, copies: 3 }));
    expect(state.sizedByCopies).toBe(false);
    // And the container widening is followed.
    state = nextMarqueeFill(state, reading({ rootSize: 600, copies: 3 }));
    expect(state.count).toBe(5);
  });

  it("needs a different number of copies to tell, not the same reading twice", () => {
    let state = nextMarqueeFill(
      initialMarqueeFill(3),
      reading({ rootSize: 450, copies: 3, fitted: true }),
    );
    state = nextMarqueeFill(state, reading({ rootSize: 450, copies: 3, fitted: true }));
    expect(state.sizedByCopies).toBe(false);
  });
});

// ─── createMarqueeFill ─────────────────────────────────────────────────────

/** The marquee's CSS animation, or with `animationName: undefined` a transition. */
class FakeAnimation {
  startTime: number | null = null;
  currentTime: number | null = 0;
  playState = "running";
  animationName: string | undefined = "marquee-scroll-x";
  constructor(over: Partial<FakeAnimation> = {}) {
    Object.assign(this, over);
  }
}

/** One copy, laid out after the ones before it, at the track's copy width. */
class FakeCopy {
  animations: FakeAnimation[] = [];
  constructor(
    readonly track: FakeTrack,
    readonly index: number,
  ) {}
  get clientWidth() {
    return Math.round(this.track.copyWidth);
  }
  get offsetWidth() {
    return Math.round(this.track.copyWidth);
  }
  get offsetLeft() {
    return Math.round(this.index * this.track.copyWidth);
  }
  getAnimations() {
    return this.animations;
  }
}

/**
 * A viewport with whole-pixel measurements, as the browser rounds them. In a
 * container it is `width` wide; shrinking to fit, it is as wide as its copies.
 */
class FakeTrack {
  copyWidth = 149.75;
  width = 1264;
  shrinksToFit = false;
  children: FakeCopy[] = [];
  get clientWidth() {
    return this.shrinksToFit ? Math.round(this.children.length * this.copyWidth) : this.width;
  }
  /** What a library does with a new count: keeps the copies it has, adds or drops at the end. */
  render(count: number) {
    this.children = Array.from(
      { length: count },
      (_, i) => this.children[i] ?? new FakeCopy(this, i),
    );
  }
}

class FakeObserver {
  static instances: FakeObserver[] = [];
  observed: unknown[] = [];
  constructor(readonly callback: () => void) {
    FakeObserver.instances.push(this);
  }
  observe(target: unknown) {
    this.observed.push(target);
  }
  disconnect() {
    this.observed = [];
  }
  fire() {
    this.callback();
  }
}

/**
 * A marquee, rendered the way the libraries render it: two copies first, then
 * whatever the fill reports, with the mutation observer told and, when the
 * root's width moved, the resize observer too, as the browser would.
 */
function setup(track = new FakeTrack(), padding = 0) {
  FakeObserver.instances = [];
  if (track.children.length === 0) track.render(UNMEASURED_MARQUEE_COPIES);
  const root = {
    get clientWidth() {
      return track.clientWidth + padding;
    },
  };
  const counts: number[] = [];
  const frames: (() => void)[] = [];
  let seen = root.clientWidth;
  const fill = createMarqueeFill({
    root,
    track,
    onChange: (count) => {
      counts.push(count);
      track.render(count);
      // The first count arrives while the fill is still being made.
      const [resizes, mutations] = FakeObserver.instances;
      mutations?.fire();
      if (root.clientWidth !== seen) resizes?.fire();
    },
    ResizeObserver: FakeObserver,
    MutationObserver: FakeObserver,
    requestAnimationFrame: (callback) => frames.push(callback),
    cancelAnimationFrame: () => {},
  });
  const [resize, mutation] = FakeObserver.instances;
  /** The window or the content changed size: the observer fires, and a frame passes. */
  const resized = () => {
    seen = root.clientWidth;
    resize!.fire();
    return settle();
  };
  /** Frames until nothing more is asked for, and how many that took. */
  const settle = (limit = 100) => {
    let ran = 0;
    while (frames.length > 0 && ran < limit) {
      seen = root.clientWidth;
      frames.splice(0).forEach((callback) => callback());
      ran++;
    }
    return ran;
  };
  return {
    fill,
    root,
    track,
    counts,
    frames,
    settle,
    resized,
    resize: resize!,
    mutation: mutation!,
  };
}

describe("createMarqueeFill", () => {
  it("counts its first reading synchronously, before anything is painted", () => {
    const { counts, fill } = setup();
    // 1264px over 150px copies: nine cover it, and a tenth comes in behind.
    expect(counts).toEqual([10]);
    expect(fill.count).toBe(10);
  });

  it("says nothing when the copies on screen are already right", () => {
    const track = new FakeTrack();
    track.copyWidth = 1514;
    const { counts, fill } = setup(track);
    expect(counts).toEqual([]);
    expect(fill.count).toBe(2);
  });

  it("starts from the copies already on screen, not from two", () => {
    const track = new FakeTrack();
    track.render(10);
    expect(setup(track).counts).toEqual([]);
  });

  it("recounts when the root changes width, and only says so when the count changes", () => {
    const { track, counts, resized } = setup();
    track.width = 1904;
    resized();
    expect(counts).toEqual([10, 14]);
    // Wider, but by less than a copy's worth of new room.
    track.width = 1910;
    resized();
    expect(counts).toEqual([10, 14]);
    track.width = 624;
    resized();
    expect(counts).toEqual([10, 14, 6]);
  });

  it("recounts when the content changes width, as a web font arriving does", () => {
    const { track, counts, resized } = setup();
    track.copyWidth = 200;
    resized();
    expect(counts).toEqual([10, 8]);
  });

  it("never measures inside the observer's callback, only in the frame after it", () => {
    const { track, counts, resize, frames, settle } = setup();
    track.width = 1904;
    resize.fire();
    resize.fire();
    // Two notifications, one frame, and no reading yet.
    expect(frames).toHaveLength(1);
    expect(counts).toEqual([10]);
    settle();
    expect(counts).toEqual([10, 14]);
  });

  /**
   * The guard. Each reading of a root that is as wide as its copies asks for one
   * more, so without it this would never settle: a frame, a copy, another frame.
   */
  it("holds a root that shrinks to fit its copies at the first reading's count", () => {
    const track = new FakeTrack();
    track.shrinksToFit = true;
    const { counts, fill, settle, resized } = setup(track);
    settle();
    expect(counts).toEqual([3]);
    for (let i = 0; i < 50; i++) resized();
    expect(fill.count).toBe(3);
    expect(track.children).toHaveLength(3);
  });

  it("holds it with the root's own padding round the copies", () => {
    const track = new FakeTrack();
    track.shrinksToFit = true;
    const { counts, settle, resized } = setup(track, 32);
    settle();
    for (let i = 0; i < 50; i++) resized();
    // 332px over 150 asks for four; four are 631px wide with the padding, and
    // the count stays there.
    expect(counts).toEqual([4]);
  });

  it("follows the container again once the container sets the width", () => {
    const track = new FakeTrack();
    track.shrinksToFit = true;
    const { counts, settle, resized } = setup(track);
    settle();
    track.shrinksToFit = false;
    track.width = 1000;
    resized();
    expect(counts).toEqual([3, 8]);
  });

  it("is not held by a container that is exactly as wide as two copies", () => {
    const track = new FakeTrack();
    track.width = 300;
    track.copyWidth = 150;
    const { counts, settle, resized } = setup(track);
    settle();
    expect(counts).toEqual([3]);
    track.width = 600;
    resized();
    expect(counts).toEqual([3, 5]);
  });

  it("watches the root and the first copy, and a first copy that replaces it", () => {
    const { root, track, resize, mutation } = setup();
    expect(resize.observed).toEqual([root, track.children[0]]);
    track.children = [];
    track.render(10);
    mutation.fire();
    expect(resize.observed).toEqual([root, track.children[0]]);
  });

  it("puts a copy that arrives at the point the first one has reached", () => {
    const track = new FakeTrack();
    track.width = 300;
    const { mutation } = setup(track);
    track.children[0]!.animations = [
      new FakeAnimation({ startTime: 1000, currentTime: 5000 }),
      new FakeAnimation({ startTime: 1200, currentTime: 300, animationName: undefined }),
    ];
    track.render(5);
    for (const copy of track.children.slice(1)) {
      copy.animations = [new FakeAnimation(), new FakeAnimation({ animationName: undefined })];
    }
    mutation.fire();
    for (const copy of track.children.slice(1)) {
      // By start time, so it starts in step rather than a frame behind.
      expect(copy.animations[0]!.startTime).toBe(1000);
      // A transition is not the marquee's, and has no name to match.
      expect(copy.animations[1]!.startTime).toBeNull();
    }
  });

  it("puts a copy that arrives paused where the first one stopped, and leaves it paused", () => {
    const track = new FakeTrack();
    track.width = 300;
    const { mutation } = setup(track);
    track.children[0]!.animations = [new FakeAnimation({ currentTime: 4200, playState: "paused" })];
    track.render(5);
    for (const copy of track.children.slice(1)) {
      copy.animations = [new FakeAnimation({ playState: "paused" })];
    }
    mutation.fire();
    for (const copy of track.children.slice(1)) {
      expect(copy.animations[0]).toMatchObject({ startTime: null, currentTime: 4200 });
    }
  });

  it("stops watching once destroyed", () => {
    const { fill, track, counts, resize, frames } = setup();
    track.width = 1904;
    resize.fire();
    fill.destroy();
    frames.splice(0).forEach((callback) => callback());
    fill.update();
    expect(counts).toEqual([10]);
    expect(resize.observed).toEqual([]);
  });
});
