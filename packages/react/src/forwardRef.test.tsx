// @vitest-environment jsdom
/**
 * Every component whose props type accepts `ref` hands it to an element.
 *
 * The props of these components extend `ComponentPropsWithRef<…>`, so `ref`
 * type-checks. Under React 18, which this package supports and its apps run,
 * a plain function component never receives `ref`: React strips it, warns, and
 * leaves the caller's ref null. So a caller could not focus a TextArea (a
 * composer) or a SearchInput (a `/` shortcut), or measure a Button, though the
 * types said they could. The last test keeps a new component from making the
 * same promise without keeping it.
 */
import { act, createRef, type ReactNode, type RefObject } from "react";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createRoot, type Root } from "react-dom/client";
import { describe, it, expect, beforeAll, afterEach, vi } from "vitest";
import {
  Breadcrumb,
  Button,
  DateInput,
  DateTimeInput,
  FloatingPanel,
  FloatingPanelBody,
  FloatingPanelClose,
  FloatingPanelContent,
  FloatingPanelHeader,
  FloatingPanelTitle,
  FloatingPanelTrigger,
  Input,
  NavItem,
  NavSubItem,
  Pagination,
  PasswordInput,
  SearchInput,
  TextArea,
} from "./index.js";
import * as library from "./index.js";
import { registerIconSet } from "./icons/registry.js";

beforeAll(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  registerIconSet({
    library: "lucide",
    outline: new Proxy({}, { get: () => () => null }),
    svgProps: () => ({}),
  });
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
  globalThis.matchMedia ??= ((query: string) => ({
    matches: false,
    media: query,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
    onchange: null,
    dispatchEvent: () => false,
  })) as unknown as typeof matchMedia;
});

const mounted: Array<{ root: Root; host: HTMLElement }> = [];
function mount(ui: ReactNode) {
  const host = document.createElement("div");
  document.body.appendChild(host);
  const root = createRoot(host);
  act(() => root.render(ui));
  mounted.push({ root, host });
}
afterEach(() => {
  for (const { root, host } of mounted.splice(0)) {
    act(() => root.unmount());
    host.remove();
  }
  vi.restoreAllMocks();
});

/** Mounts `ui` and returns what `ref` was given, failing on React's ref warning. */
function refOf<T>(make: (ref: RefObject<T>) => ReactNode): T | null {
  const error = vi.spyOn(console, "error");
  const ref = createRef<T>();
  mount(make(ref));
  const warnings = error.mock.calls.filter((call) =>
    String(call[0]).includes("cannot be given refs"),
  );
  expect(warnings, "React dropped the ref").toEqual([]);
  return ref.current;
}

describe("components that take a ref", () => {
  it.each([
    [
      "Input",
      () => refOf<HTMLInputElement>((ref) => <Input ref={ref} label="Name" />),
      HTMLInputElement,
    ],
    [
      "Input with a text add-on",
      () =>
        refOf<HTMLInputElement>((ref) => <Input ref={ref} label="Site" startAddon="https://" />),
      HTMLInputElement,
    ],
    [
      "TextArea",
      () => refOf<HTMLTextAreaElement>((ref) => <TextArea ref={ref} label="Message" />),
      HTMLTextAreaElement,
    ],
    [
      "SearchInput",
      () => refOf<HTMLInputElement>((ref) => <SearchInput ref={ref} label="Search" />),
      HTMLInputElement,
    ],
    [
      "PasswordInput",
      () => refOf<HTMLInputElement>((ref) => <PasswordInput ref={ref} label="Password" />),
      HTMLInputElement,
    ],
    [
      "DateInput",
      () => refOf<HTMLInputElement>((ref) => <DateInput ref={ref} label="Date" />),
      HTMLInputElement,
    ],
    [
      "DateTimeInput",
      () => refOf<HTMLInputElement>((ref) => <DateTimeInput ref={ref} label="When" />),
      HTMLInputElement,
    ],
    [
      "Button",
      () => refOf<HTMLButtonElement>((ref) => <Button ref={ref}>Save</Button>),
      HTMLButtonElement,
    ],
    [
      "Button with href",
      () =>
        refOf<HTMLButtonElement>((ref) => (
          <Button ref={ref} href="/docs">
            Docs
          </Button>
        )),
      HTMLAnchorElement,
    ],
    [
      "Button with render",
      // The anchor's own text is replaced by the Button's content.
      () =>
        refOf<HTMLButtonElement>((ref) => (
          <Button ref={ref} render={<a href="/docs">Docs</a>}>
            Docs
          </Button>
        )),
      HTMLAnchorElement,
    ],
    [
      "Breadcrumb",
      () =>
        refOf<HTMLElement>((ref) => (
          <Breadcrumb ref={ref} items={[{ label: "Home", href: "/" }]} />
        )),
      HTMLElement,
    ],
    [
      "Pagination",
      () =>
        refOf<HTMLElement>((ref) => (
          <Pagination ref={ref} page={1} count={3} onPageChange={() => {}} />
        )),
      HTMLElement,
    ],
    [
      "NavItem",
      () => refOf<HTMLButtonElement>((ref) => <NavItem ref={ref} label="Home" />),
      HTMLButtonElement,
    ],
    [
      "NavSubItem",
      () => refOf<HTMLButtonElement>((ref) => <NavSubItem ref={ref} label="Inbox" />),
      HTMLButtonElement,
    ],
    [
      "FloatingPanelTrigger",
      () =>
        refOf<HTMLButtonElement>((ref) => (
          <FloatingPanel>
            <FloatingPanelTrigger ref={ref}>Open</FloatingPanelTrigger>
          </FloatingPanel>
        )),
      HTMLButtonElement,
    ],
  ])("%s", (_name, run, type) => {
    expect(run()).toBeInstanceOf(type);
  });

  it("FloatingPanel's header, title, body and close", () => {
    const header = createRef<HTMLDivElement>();
    const title = createRef<HTMLHeadingElement>();
    const body = createRef<HTMLDivElement>();
    const close = createRef<HTMLButtonElement>();
    mount(
      <FloatingPanel defaultOpen>
        <FloatingPanelContent>
          <FloatingPanelHeader ref={header}>
            <FloatingPanelTitle ref={title}>Notes</FloatingPanelTitle>
            <FloatingPanelClose ref={close} />
          </FloatingPanelHeader>
          <FloatingPanelBody ref={body}>Text</FloatingPanelBody>
        </FloatingPanelContent>
      </FloatingPanel>,
    );
    expect(header.current?.dataset.part).toBe("header");
    expect(title.current?.dataset.part).toBe("title");
    expect(body.current?.dataset.part).toBe("body");
    expect(close.current?.dataset.part).toBe("close-trigger");
  });

  it("keeps a render element's own ref beside the Button's", () => {
    const ref = createRef<HTMLButtonElement>();
    const own = createRef<HTMLAnchorElement>();
    mount(
      <Button
        ref={ref}
        render={
          <a ref={own} href="/docs">
            Docs
          </a>
        }
      >
        Docs
      </Button>,
    );
    expect(own.current).toBeInstanceOf(HTMLAnchorElement);
    expect(ref.current).toBe(own.current);
  });

  it("keeps a component's own ref working beside the caller's", () => {
    // SearchInput clears through its own ref to the input.
    const ref = createRef<HTMLInputElement>();
    const onClear = vi.fn();
    mount(<SearchInput ref={ref} label="Search" defaultValue="shoes" onClear={onClear} />);
    const clear = document.querySelector<HTMLButtonElement>('[aria-label="Clear search"]')!;
    act(() => clear.click());
    expect(onClear).toHaveBeenCalled();
    expect(ref.current?.value).toBe("");
  });
});

describe("every props type that accepts a ref", () => {
  /**
   * `export function X(` in a component file whose props extend
   * `ComponentPropsWithRef`, directly or through another props interface
   * (DateInputProps extends DateFieldProps, which extends it).
   */
  it("belongs to a component that forwards it", () => {
    const root = "src/components";
    const heads = new Map<string, string>();
    for (const dir of readdirSync(root)) {
      for (const file of readdirSync(join(root, dir))) {
        if (!file.endsWith(".types.ts")) continue;
        const src = readFileSync(join(root, dir, file), "utf8");
        for (const m of src.matchAll(/export interface (\w+Props)\b([^{]*)\{/g))
          heads.set(m[1]!, m[2]!);
      }
    }
    const withRef = new Set(
      [...heads].filter(([, head]) => head.includes("ComponentPropsWithRef")).map(([n]) => n),
    );
    for (let grew = true; grew; ) {
      grew = false;
      for (const [name, head] of heads) {
        if (withRef.has(name)) continue;
        if ([...withRef].some((parent) => new RegExp(`\\b${parent}\\b`).test(head))) {
          withRef.add(name);
          grew = true;
        }
      }
    }
    const typed = new Set([...withRef].map((name) => name.replace(/Props$/, "")));
    const plain: string[] = [];
    for (const dir of readdirSync(root)) {
      for (const file of readdirSync(join(root, dir))) {
        if (!file.endsWith(".tsx") || file.includes(".test.") || file.includes(".stories."))
          continue;
        const src = readFileSync(join(root, dir, file), "utf8");
        for (const m of src.matchAll(/^export function (\w+)\(/gm)) {
          if (typed.has(m[1]!)) plain.push(`${dir}/${file}: ${m[1]}`);
        }
      }
    }
    expect(typed.size).toBeGreaterThan(0);
    expect(plain, "wrap these in forwardRef, or type their props WithoutRef").toEqual([]);
  });
});

describe("forwardRef components", () => {
  /**
   * A `forwardRef` object has no function name, so without a `displayName` the
   * docs registry cannot tell which component a story is about (it fell back to
   * the story's title, and Navigation's story stopped resolving to NavItem), and
   * DevTools shows `ForwardRef` in a minified build.
   */
  it("each carries its export name as its displayName", () => {
    const FORWARD_REF = Symbol.for("react.forward_ref");
    const unnamed = Object.entries(library)
      .filter(([, value]) => (value as { $$typeof?: symbol } | null)?.$$typeof === FORWARD_REF)
      .filter(([name, value]) => (value as { displayName?: string }).displayName !== name)
      .map(([name]) => name);
    expect(unnamed).toEqual([]);
  });

  /**
   * A statement at the top of a module that a bundler can't prove is pure
   * keeps its component, and everything that component imports, in every app
   * that imports anything from this package. `Button.displayName = "Button"`
   * after a `forwardRef` was one: DateFieldBase's brought the whole Calendar
   * into a page of marketing blocks. So each is a `forwardRefNamed` call,
   * annotated `@__PURE__`, which names the component inside the call.
   */
  it("are defined in one pure call, with no statement after it", () => {
    const root = "src/components";
    const found: string[] = [];
    for (const dir of readdirSync(root)) {
      for (const file of readdirSync(join(root, dir))) {
        if (!file.endsWith(".tsx") || file.includes(".test.") || file.includes(".stories."))
          continue;
        const src = readFileSync(join(root, dir, file), "utf8");
        for (const m of src.matchAll(/^(\w+)\.displayName = /gm))
          found.push(`${dir}/${file}: ${m[1]}.displayName`);
        for (const m of src.matchAll(
          /^export const (\w+) = (?!\/\* @__PURE__ \*\/ )\w*forwardRef/gm,
        ))
          found.push(`${dir}/${file}: ${m[1]} is not annotated @__PURE__`);
      }
    }
    expect(found, "use /* @__PURE__ */ forwardRefNamed(name, render)").toEqual([]);
  });
});
