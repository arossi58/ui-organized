import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  IMAGE_CROPPER_WHEEL_REST_MS,
  readImageCropperArea,
  trackImageCropperArea,
  type ImageCropperArea,
  type ImageCropperAreaRoot,
} from "./imageCropperArea.js";

type Listener = (event: { target: unknown; touches?: { length: number } }) => void;

/** An event target that dispatches capture listeners only, which is all the tracker adds. */
function target() {
  const listeners = new Map<string, Set<Listener>>();
  return {
    addEventListener: (type: string, listener: Listener) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(listener);
    },
    removeEventListener: (type: string, listener: Listener) =>
      void listeners.get(type)?.delete(listener),
    fire: (type: string, event: { target: unknown; touches?: { length: number } }) =>
      listeners.get(type)?.forEach((listener) => listener(event)),
    count: () => [...listeners.values()].reduce((n, set) => n + set.size, 0),
  };
}

/**
 * A cropper as far as the tracker sees one: a root with an image and a crop box
 * in it, a window around it, and a machine whose area a test sets by hand.
 */
function fakeCropper({ loaded = false } = {}) {
  const win = target();
  const rootTarget = target();
  const image = {
    complete: loaded,
    naturalWidth: loaded ? 600 : 0,
    matches: (selector: string) => selector.includes('data-part="image"'),
  };
  const selection = { part: "selection" };
  const outside = { part: "a button elsewhere" };
  const root = {
    ...rootTarget,
    contains: (node: unknown) => node === image || node === selection,
    querySelector: (selector: string) => (selector.includes('data-part="image"') ? image : null),
    ownerDocument: { defaultView: win },
  };
  let area: ImageCropperArea | null = null;
  const reports: ImageCropperArea[] = [];
  return {
    root: root as unknown as ImageCropperAreaRoot,
    win,
    rootTarget,
    image,
    selection,
    outside,
    reports,
    set: (next: ImageCropperArea | null) => (area = next),
    read: () => area,
    report: (next: ImageCropperArea) => void reports.push(next),
    load() {
      image.complete = true;
      image.naturalWidth = 600;
      rootTarget.fire("load", { target: image });
    },
  };
}

const A = { x: 60, y: 40, width: 480, height: 320 };
const B = { x: 61, y: 40, width: 480, height: 320 };
const C = { x: 62, y: 40, width: 480, height: 320 };

describe("trackImageCropperArea", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const track = (cropper: ReturnType<typeof fakeCropper>) =>
    trackImageCropperArea(cropper.root, { read: cropper.read, report: cropper.report });

  it("reports once the picture has loaded, after the load has been handled", () => {
    const cropper = fakeCropper();
    track(cropper);
    cropper.load();
    // The machine lays the crop out in its own load handler, after this one.
    cropper.set(A);
    expect(cropper.reports).toEqual([]);
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A]);
  });

  it("reports a picture whose crop is laid out after its load", () => {
    const cropper = fakeCropper();
    const tracker = track(cropper);
    cropper.load();
    vi.runAllTimers();
    expect(cropper.reports).toEqual([]);
    cropper.set(A);
    tracker.cropMoved();
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A]);
    // Once reported, a move waits for the end of its change.
    cropper.set(B);
    tracker.cropMoved();
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A]);
  });

  it("reports a picture that had loaded before it started", () => {
    const cropper = fakeCropper({ loaded: true });
    cropper.set(A);
    track(cropper);
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A]);
  });

  it("reports a new picture even when its area comes out the same", () => {
    const cropper = fakeCropper();
    track(cropper);
    cropper.set(A);
    cropper.load();
    vi.runAllTimers();
    cropper.load();
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A, A]);
  });

  it("waits for a picture: nothing before there is an area", () => {
    const cropper = fakeCropper();
    track(cropper);
    cropper.win.fire("keydown", { target: cropper.selection });
    vi.runAllTimers();
    expect(cropper.reports).toEqual([]);
  });

  it("reports a drag when it ends, not while it moves", () => {
    const cropper = fakeCropper({ loaded: true });
    cropper.set(A);
    track(cropper);
    vi.runAllTimers();
    cropper.win.fire("pointerdown", { target: cropper.selection });
    cropper.set(B);
    cropper.win.fire("pointermove", { target: cropper.selection });
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A]);
    cropper.set(C);
    // Released outside the cropper, as a drag often is.
    cropper.win.fire("pointerup", { target: cropper.outside });
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A, C]);
  });

  it("ignores a pointer that went down elsewhere", () => {
    const cropper = fakeCropper({ loaded: true });
    cropper.set(A);
    track(cropper);
    vi.runAllTimers();
    cropper.win.fire("pointerdown", { target: cropper.outside });
    cropper.set(B);
    cropper.win.fire("pointerup", { target: cropper.selection });
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A]);
  });

  it("reports nothing when the area did not change", () => {
    const cropper = fakeCropper({ loaded: true });
    cropper.set(A);
    track(cropper);
    vi.runAllTimers();
    cropper.win.fire("pointerdown", { target: cropper.selection });
    cropper.win.fire("pointerup", { target: cropper.selection });
    cropper.win.fire("keydown", { target: cropper.selection });
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A]);
  });

  it("reports each key press, and two quick ones as two areas", () => {
    const cropper = fakeCropper({ loaded: true });
    cropper.set(A);
    track(cropper);
    vi.runAllTimers();
    cropper.win.fire("keydown", { target: cropper.selection });
    cropper.set(B);
    // The second press arrives before the first one's check has run: that
    // check runs first, ahead of whatever the second press moves.
    cropper.win.fire("keydown", { target: cropper.selection });
    cropper.set(C);
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A, B, C]);
  });

  it("leaves a key pressed elsewhere alone", () => {
    const cropper = fakeCropper({ loaded: true });
    cropper.set(A);
    track(cropper);
    vi.runAllTimers();
    cropper.set(B);
    cropper.win.fire("keydown", { target: cropper.outside });
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A]);
  });

  it("reports a wheel zoom once the wheel has rested", () => {
    const cropper = fakeCropper({ loaded: true });
    cropper.set(A);
    track(cropper);
    vi.runAllTimers();
    cropper.win.fire("wheel", { target: cropper.image });
    cropper.set(B);
    vi.advanceTimersByTime(IMAGE_CROPPER_WHEEL_REST_MS - 50);
    cropper.win.fire("wheel", { target: cropper.image });
    cropper.set(C);
    vi.advanceTimersByTime(IMAGE_CROPPER_WHEEL_REST_MS - 1);
    expect(cropper.reports).toEqual([A]);
    vi.advanceTimersByTime(1);
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A, C]);
  });

  it("reports a resting wheel at once when a key press comes first", () => {
    const cropper = fakeCropper({ loaded: true });
    cropper.set(A);
    track(cropper);
    vi.runAllTimers();
    cropper.win.fire("wheel", { target: cropper.image });
    cropper.set(B);
    cropper.win.fire("keydown", { target: cropper.selection });
    expect(cropper.reports).toEqual([A, B]);
    cropper.set(C);
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A, B, C]);
  });

  it("reports a pinch when its fingers lift", () => {
    const cropper = fakeCropper({ loaded: true });
    cropper.set(A);
    track(cropper);
    vi.runAllTimers();
    cropper.win.fire("touchstart", { target: cropper.image, touches: { length: 2 } });
    cropper.set(B);
    cropper.win.fire("touchend", { target: cropper.image, touches: { length: 1 } });
    vi.runAllTimers();
    cropper.set(C);
    cropper.win.fire("touchend", { target: cropper.image, touches: { length: 0 } });
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A, B, C]);
    // Every finger is up: a later touch elsewhere is not the cropper's.
    cropper.set(A);
    cropper.win.fire("touchend", { target: cropper.outside, touches: { length: 0 } });
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A, B, C]);
  });

  it("reports a zoom the page set, once the machine has followed it", () => {
    const cropper = fakeCropper({ loaded: true });
    cropper.set(A);
    const tracker = track(cropper);
    vi.runAllTimers();
    tracker.changed();
    cropper.set(B);
    vi.runAllTimers();
    expect(cropper.reports).toEqual([A, B]);
  });

  it("waits as long as `defer` says", () => {
    const cropper = fakeCropper();
    const deferred: (() => void)[] = [];
    trackImageCropperArea(cropper.root, {
      read: cropper.read,
      report: cropper.report,
      defer: (check) => void deferred.push(check),
    });
    cropper.load();
    vi.runAllTimers();
    expect(cropper.reports).toEqual([]);
    cropper.set(A);
    deferred.shift()?.();
    expect(cropper.reports).toEqual([A]);
  });

  it("stops listening, and drops a check it owed", () => {
    const cropper = fakeCropper({ loaded: true });
    cropper.set(A);
    const tracker = track(cropper);
    tracker.stop();
    vi.runAllTimers();
    expect(cropper.reports).toEqual([]);
    expect(cropper.win.count() + cropper.rootTarget.count()).toBe(0);
  });
});

describe("readImageCropperArea", () => {
  const api = (natural: number, crop: number) => ({
    naturalSize: { width: natural, height: natural },
    crop: { width: crop, height: crop },
    getCropData: () => ({ ...A, corners: {}, rotate: 0 }),
  });

  it("reads the four numbers of zag's crop data", () => {
    expect(readImageCropperArea(api(600, 224))).toEqual(A);
  });

  it("reads nothing before the picture has loaded, or before there is a crop", () => {
    expect(readImageCropperArea(api(0, 224))).toBeNull();
    expect(readImageCropperArea(api(600, 0))).toBeNull();
  });
});
