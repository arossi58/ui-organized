import { describe, expect, it } from "vitest";
import { RULES } from "../src/scan/rules.js";
import { audit } from "../src/scan/audit.js";
import { buildProfile } from "../src/scan/profile.js";
import { findings, project, THEME } from "./helpers.js";

const base = { "theme.css": THEME, "package.json": { dependencies: { react: "19", "@mui/material": "7" } } };
const tsx = (jsx: string) => ({ ...base, "src/A.tsx": `export const A = () => (${jsx});` });
const css = (text: string) => ({ ...base, "src/a.css": text });
const tw = (jsx: string) => ({ ...base, "package.json": { dependencies: { react: "19", tailwindcss: "4" } }, "src/A.tsx": `export const A = () => (${jsx});` });

const ts = (text: string) => ({ ...base, "src/A.tsx": text });
const swift = (text: string) => ({ ...base, "a.swift": text });
const kt = (text: string) => ({ ...base, "a.kt": text });
const manifest = (text: string) => ({ "app/src/main/AndroidManifest.xml": `<manifest>${text}</manifest>` });

const uio = { "package.json": { dependencies: { "@ui-organized/react": "6" } }, "src/main.tsx": `registerIcons({ Moon, "chevron-down": Down })` };

/** Each rule: something it must catch, and the nearest thing it must leave alone. */
const CASES: Record<string, { bad: Record<string, string | object>[]; good: Record<string, string | object>[] }> = {
  "clickable-element": {
    bad: [tsx(`<div onClick={open}>Open</div>`), { ...base, "a.vue": `<template><span @click="open">Open</span></template>` }, { ...base, "a.component.html": `<div (click)="open()">Open</div>` }, { ...base, "A.svelte": `<div onclick={open}>Open</div>` }, tsx(`<a onClick={go}>Go</a>`), { ...base, "a.swift": `Image(systemName: on ? "checkmark" : "square")\n  .font(.body)\n  .onTapGesture { on.toggle() }` }],
    good: [tsx(`<div role="button" tabIndex={0} onClick={open}>Open</div>`), tsx(`<div onClick={(e) => e.stopPropagation()}>x</div>`), tsx(`<div {...props} onClick={open}>x</div>`), tsx(`<a href="/x" onClick={track}>Go</a>`), { ...base, "a.swift": `Image("a").onTapGesture { go() }.accessibilityAddTraits(.isButton)\nText("b")\nVStack {}.onTapGesture { hideKeyboard() }` }],
  },
  "unnamed-control": {
    bad: [tsx(`<IconButton onClick={close}><CloseIcon /></IconButton>`), tsx(`<Button icon="x" />`), { ...base, "a.dart": `IconButton(icon: Icon(Icons.close), onPressed: close)` }, { ...base, "a.swift": `Button { close() } label: { Image(systemName: "xmark") }` }],
    good: [tsx(`<IconButton aria-label="Close"><CloseIcon /></IconButton>`), tsx(`<Button icon="x">Close</Button>`), tsx(`<Button><XIcon />{label}</Button>`), tsx(`<Button><XIcon /><span className="sr-only">Close</span></Button>`), tsx(`<Trigger render={<Button icon="x" />}>Open</Trigger>`), { ...base, "a.dart": `IconButton(icon: Icon(Icons.close), tooltip: "Close", onPressed: close)` }, { ...base, "a.swift": `Button { close() } label: { Image(systemName: "xmark") }.accessibilityLabel("Close")` }],
  },
  "unregistered-icon": {
    bad: [
      { ...uio, "src/A.tsx": `<Button icon="trash">Remove</Button>` },
      { ...uio, "src/A.tsx": `<Icon name="trash" />` },
      { ...uio, "a.component.html": `<button uioButton icon="trash">Remove</button>` },
    ],
    good: [
      { ...uio, "src/A.tsx": `<><Button icon="moon">Dark</Button><Icon name="chevron-down" /><Icon name={which} /></>` },
      { ...uio, "src/main.tsx": `registerIcons({ ...all, Moon })`, "src/A.tsx": `<Button icon="trash">Remove</Button>` },
      { "package.json": uio["package.json"], "src/A.tsx": `<Button icon="trash">Remove</Button>` },
      { ...base, "src/main.tsx": `registerIcons({ Moon })`, "src/A.tsx": `<Button icon="trash">Remove</Button>` },
    ],
  },
  "image-alt": { bad: [tsx(`<img src="a.png" />`)], good: [tsx(`<img src="a.png" alt="" />`), { ...base, "a.vue": `<template><img :alt="name" :src="url"></template>` }] },
  "low-contrast": {
    bad: [css(`.a { color: #999; background: #fff }`), css(`.a { color: var(--color-content-primary); background: #ffffff }`), css(`.b:hover { background: #eee } .b--danger { color: #fff; background: #a00 }`)],
    good: [css(`.b:hover { background: #eee } .b--danger { color: #fff; background: #a00 } .b--danger:hover { background: #800 }`), css(`.b:hover { background: #333 } .b--danger { color: #fff; background: #a00 }`), css(`.a { color: var(--color-content-primary); background: var(--color-surface-base) }`), css(`.a:disabled { color: #999; background: #fff }`), css(`.a { color: #888; background: #fff; font-size: 32px }`)],
  },
  "focus-hidden": { bad: [css(`.a { outline: none }`)], good: [css(`.a { outline: none } .a:focus-visible { outline: 2px solid }`), css(`.a:focus:not(:focus-visible) { outline: none }`)] },
  "zoom-blocked": { bad: [{ ...base, "index.html": `<meta name="viewport" content="width=device-width, maximum-scale=1">` }], good: [{ ...base, "index.html": `<meta name="viewport" content="width=device-width, initial-scale=1">` }] },
  "unlabelled-field": { bad: [tsx(`<input placeholder="Email" />`)], good: [tsx(`<label>Email<input /></label>`), tsx(`<input id="email" />`), tsx(`<input type="hidden" />`), tsx(`<input aria-label="Search" />`)] },
  "positive-tabindex": { bad: [tsx(`<p tabIndex={3}>x</p>`)], good: [tsx(`<p tabIndex={-1}>x</p>`)] },
  "small-target": { bad: [css(`.icon-button { width: 20px; height: 20px }`)], good: [css(`.icon-button { width: 20px; height: 20px; padding: 12px }`), css(`.button-icon { width: 16px; height: 16px }`)] },
  "raw-color": {
    bad: [css(`.a { color: #123456 }`), tsx(`<p style={{ color: "#123456" }}>x</p>`), { ...base, "a.dart": `Text("x", style: TextStyle(color: Color(0xFF123456)))` }, { ...base, "a.kt": `Text("x", color = Color(0xFF123456))` }, { ...base, "a.swift": `VStack {}.background(Color.white)` }, { ...base, "a.swift": `VStack {}.background(.white)` }],
    good: [css(`.a { color: var(--color-brand, #123456) }`), css(`.a { box-shadow: 0 1px 2px rgba(0,0,0,.2) }`), { ...base, "src/theme/colors.ts": `export const c = { color: "#123456" }` }, tsx(`<Chart data={[{ color: "#123456" }]} />`), css(`/* .a { color: #123456 } */`), { ...base, "a.swift": `Text("x").foregroundStyle(.white).background(Color.black.opacity(0.4))` }],
  },
  "raw-size": { bad: [css(`.a { padding: 13px }`), css(`.a { border-radius: 8px }`)], good: [css(`.a { padding: 0 1px }`), css(`.a { padding: calc(100% - 13px) }`), css(`.a { width: 13px }`)] },
  "unknown-token": {
    bad: [css(`.a { padding: var(--spacing-24) }`)],
    good: [css(`.a { padding: var(--spacing-24, 4px) }`), css(`.a { width: var(--available-width) }`), { ...css(`.a { padding: var(--spacing-24) }`), "src/A.tsx": `<p style={{ "--spacing-24": x }} />` }],
  },
  "palette-class": { bad: [tw(`<p className="text-gray-500 dark:text-gray-400">x</p>`)], good: [tw(`<p className="text-muted-foreground">x</p>`), tsx(`<p className="text-gray-500">x</p>`)] },
  "arbitrary-value": { bad: [tw(`<p className="p-[13px]">x</p>`)], good: [tw(`<p className="p-4 w-[calc(100%-1rem)]">x</p>`)] },
  "tiny-text": { bad: [css(`.a { font-size: 10px }`)], good: [css(`.a { font-size: 0.75rem }`)] },
  "native-control": {
    bad: [tsx(`<button>Save</button>`)],
    good: [tsx(`<Button>Save</Button>`), { ...base, "src/components/ui/thing.tsx": `<button>x</button>` }, { "package.json": {}, "src/A.tsx": `<button>x</button>` }, { "package.json": { dependencies: { "@ui-organized/angular": "6" } }, "a.component.html": `<button uioButton>Save</button>` }],
  },
  "mixed-systems": { bad: [{ ...base, "src/A.tsx": `import { Button } from "antd";` }], good: [{ ...base, "src/A.tsx": `import { Button } from "@mui/material/Button";` }] },
  important: { bad: [css(`.a { color: red !important }`)], good: [css(`@media (prefers-reduced-motion: reduce) { * { animation: none !important } }`)] },
  "magic-z-index": { bad: [css(`.a { z-index: 9999 }`)], good: [css(`.a { z-index: 1 } .b { z-index: var(--z-dialog, 5) }`)] },
  "fixed-width": { bad: [css(`.a { width: 600px }`)], good: [css(`.a { max-width: 600px }`), css(`@media (min-width: 60rem) { .a { width: 600px } }`), css(`.a { width: 600px; max-width: 100% }`)] },
  "viewport-height": { bad: [css(`.a { height: 100vh }`)], good: [css(`.a { height: 100vh; height: 100dvh }`)] },
  "physical-direction": { bad: [{ ...css(`.a { margin-left: 4px }`), "index.html": `<html dir="rtl">` }], good: [css(`.a { margin-left: 4px }`), { ...css(`.a { margin-inline-start: 4px }`), "index.html": `<html dir="rtl">` }] },
  "transition-all": { bad: [css(`.a { transition: all 0.2s }`)], good: [css(`.a { transition: opacity 0.2s }`)] },
  "layout-animation": { bad: [css(`.a { transition: opacity 0.1s, width 0.2s }`), ts(`gsap.timeline().to(a, { duration: 0.3, height: 200 });`)], good: [css(`.a { transition: border-width 0.2s }`), ts(`gsap.to(a, { x: 20, scrollTrigger: { start: "top top", end: "bottom top" } });`), ts(`const o = new Builder().to(a, { width: 3 });`)] },
  "slow-motion": { bad: [css(`.a { transition: opacity 0.8s }`)], good: [css(`.a { transition: opacity 200ms }`), css(`.a { transition: color 5000s }`)] },
  "no-reduced-motion": { bad: [css(`@keyframes x { to { transform: none } }`)], good: [css(`@keyframes x { to { transform: none } } @media (prefers-reduced-motion: reduce) { .a { animation: none } }`), ts(`import { MotionConfig } from "motion/react"; export const A = () => <MotionConfig reducedMotion="user"><B /></MotionConfig>;`)] },
  "motion-leak": {
    bad: [
      ts(`import gsap from "gsap"; export function A() { useEffect(() => { gsap.to(".a", { x: 10, repeat: -1 }); }, []); return null; }`),
      ts(`export function A() { useEffect(() => { const ctx = gsap.context(() => { ScrollTrigger.create({ trigger: r.current }); }, r); }, []); return null; }`),
      { ...base, "a.vue": `<script setup>onMounted(() => { const tl = gsap.timeline(); tl.to(el.value, { x: 1 }) })</script><template><p>x</p></template>` },
      ts(`export class A { ngAfterViewInit() { gsap.from(this.el, { autoAlpha: 0 }); } }`),
    ],
    good: [
      ts(`export function A() { useGSAP(() => { gsap.to(".a", { x: 10 }); }, { scope: r }); return null; }`),
      ts(`export function A() { useEffect(() => { const ctx = gsap.context(() => { gsap.to(".a", { x: 10 }); }, r); return () => ctx.revert(); }, []); return null; }`),
      ts(`export function A() { useEffect(() => { load(); }, []); return <Button onClick={() => gsap.to(r.current, { x: 4 })}>Go</Button>; }`),
      { ...base, "a.svelte": `<script>onMount(() => { const t = gsap.to(el, { x: 1 }); return () => t.kill(); })</script>` },
    ],
  },
  "scroll-motion": {
    bad: [
      ts(`window.addEventListener("scroll", () => { hero.style.transform = \`translateY(\${scrollY / 2}px)\`; });`),
      ts(`const move = () => { el.style.opacity = String(1 - scrollY / 300); };\nwindow.addEventListener("scroll", move, { passive: true });`),
      ts(`window.addEventListener("wheel", (e) => { e.preventDefault(); go(e.deltaY > 0 ? 1 : -1); }, { passive: false });`),
    ],
    good: [
      ts(`window.addEventListener("scroll", () => { header.classList.toggle("stuck", scrollY > 8); });`),
      ts(`window.addEventListener("scroll", save); const other = () => { el.style.opacity = "0"; };`),
      ts(`canvas.addEventListener("wheel", (e) => { e.preventDefault(); pan(e.deltaX, e.deltaY); });`),
      ts(`window.addEventListener("wheel", (e) => { if (e.ctrlKey) e.preventDefault(); });`),
    ],
  },
  "debug-markers": { bad: [ts(`ScrollTrigger.create({ trigger: a, markers: true });`), ts(`import { gsap } from "gsap"; GSDevTools.create();`)], good: [ts(`ScrollTrigger.create({ trigger: a, markers: false });`), ts(`const chart = { markers: true };`)] },
  "vague-label": { bad: [tsx(`<Button>Submit</Button>`), tsx(`<a href="/x">Click here</a>`), swift(`v.alert("Error", isPresented: $failed)`), swift(`v.alert("Delete Trip?", isPresented: $ask) {\n  Button("Yes", role: .destructive) { delete() }\n}`), kt(`TextButton(onClick = { go() }) { Text("Yes") }`)], good: [swift(`v.alert("Delete Trip?", isPresented: $ask) {\n  Button("Delete", role: .destructive) { delete() }\n  Button("Cancel", role: .cancel) {}\n}\nButton("No") { answer(false) }`), tsx(`<Button>Save changes</Button>`), tsx(`<Button aria-label="Submit form">OK</Button>`)] },
  "placeholder-copy": { bad: [tsx(`<p>Lorem ipsum dolor</p>`), { ...base, "index.html": `<html lang="en"><head><title>Vite + React + TS</title></head></html>` }, ts(`export const metadata = { title: "Create Next App", description: "x" };`)], good: [tsx(`<p>Hello</p>`), { ...base, "index.html": `<html lang="en"><head><title>Document templates</title></head></html>` }] },
  "fixed-type": {
    bad: [swift(`Text("x").font(.system(size: 13))`), swift(`Text("x").font(.custom("Inter", fixedSize: 17))`), { "app/src/main/res/layout/a.xml": `<TextView android:textSize="16dp" />` }],
    good: [swift(`Text("x").font(.body)`), swift(`Text("x").font(.custom("Inter", size: 17, relativeTo: .body))`), { "app/src/main/res/layout/a.xml": `<TextView android:textSize="16sp" />` }],
  },
  "plain-password": { bad: [swift(`TextField("Password", text: $p)`)], good: [swift(`SecureField("Password", text: $p)`), swift(`if show { TextField("Password", text: $p) } else { SecureField("Password", text: $p) }`), swift(`TextField("Email", text: $p)`)] },
  "store-button": {
    bad: [swift(`Button("Buy with Apple Pay") { pay() }`), swift(`PayWithApplePayButton(.buy) { pay() }\n  .frame(height: 44)\n  .disabled(size == nil)`), swift(`Button { go() } label: { Label { Text("Continue with Apple") } icon: { Image(systemName: "apple.logo") } }`)],
    good: [swift(`PayWithApplePayButton(.buy) { pay() }\n  .frame(height: 44)\n\nButton("Next") { go() }.disabled(true)`), swift(`Text("Runs on Mac")\nImage(systemName: "apple.logo")`), swift(`SignInWithAppleButton(.signIn, onRequest: r, onCompletion: c)`)],
  },
  "back-ignored": { bad: [kt(`override fun onBackPressed() { finish() }`), manifest(`<application android:enableOnBackInvokedCallback="false">`)], good: [kt(`BackHandler { finish() }`), manifest(`<application android:enableOnBackInvokedCallback="true">`)] },
  "fixed-screen": {
    bad: [swift(`Text("x").frame(width: UIScreen.main.bounds.width - 32)`), kt(`requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT`), manifest(`<activity android:screenOrientation="portrait" />`), manifest(`<activity android:resizeableActivity="false" />`)],
    good: [swift(`let w = window?.bounds ?? UIScreen.main.bounds`), kt(`requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED`), manifest(`<activity android:screenOrientation="unspecified" />`), manifest(`<application android:appCategory="game"><activity android:screenOrientation="landscape" /></application>`), { "config/pom.xml": `<a android:screenOrientation="portrait" />` }],
  },
  "system-bars": { bad: [swift(`List {}.toolbarBackground(Color.brand, for: .navigationBar)`), { "app/src/main/res/values/styles.xml": `<item name="android:windowOptOutEdgeToEdgeEnforcement">true</item>` }], good: [swift(`List {}.toolbarBackground(.hidden, for: .navigationBar)`)] },
  "color-role": { bad: [kt(`Icon(x, "Add", tint = MaterialTheme.colorScheme.primaryContainer)`)], good: [kt(`Icon(x, "Add", tint = MaterialTheme.colorScheme.onPrimaryContainer)`), kt(`Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)) {}`)] },
  "outdated-native": { bad: [kt(`import androidx.compose.material.Button`), kt(`LargeTopAppBar(title = {})`)], good: [kt(`import androidx.compose.material3.Button\nimport androidx.compose.material.icons.Icons`), kt(`LargeFlexibleTopAppBar(title = {})\nFlexibleBottomAppBar {}`)] },
  "redundant-name": {
    bad: [tsx(`<IconButton aria-label="Close button"><CloseIcon /></IconButton>`), kt(`Icon(x, contentDescription = "Submit button")`), swift(`Image("a").accessibilityLabel("Share icon")`)],
    good: [tsx(`<IconButton aria-label="Close"><CloseIcon /></IconButton>`), tsx(`<Button aria-label="Add link">x</Button>`), tsx(`<Button aria-label="Add button">x</Button>`), kt(`Icon(x, contentDescription = "Submit")`)],
  },
  "emoji-icon": {
    bad: [tsx(`<Button aria-label="Delete">🗑️</Button>`), tsx(`<span className="card-icon">🚀</span>`), { ...base, "src/A.tsx": `const f = [{ icon: "⚡", title: "Fast" }]; export const A = () => <p>x</p>;` }],
    good: [tsx(`<Button>✓</Button>`), tsx(`<p>🎉 Done</p>`), tsx(`<Button>Delete</Button>`), { ...base, "src/A.tsx": `const f = [{ icon: "trash" }]; export const A = () => <p>x</p>;` }],
  },
};

it("has a case for every rule", () => expect(Object.keys(CASES).sort()).toEqual(RULES.map((r) => r.id).sort()));

describe.each(Object.entries(CASES))("%s", (rule, { bad, good }) => {
  it.each(bad.map((files, i) => [i, files] as const))("catches %i", (_, files) => {
    expect(findings(files).filter((f) => f.startsWith(`${rule} `))).not.toEqual([]);
  });
  it.each(good.map((files, i) => [i, files] as const))("leaves %i alone", (_, files) => {
    expect(findings(files).filter((f) => f.startsWith(`${rule} `))).toEqual([]);
  });
});

it("points at the right line", () => {
  expect(findings(css("/* a\n b */\n.a {\n  z-index: 999;\n}"))).toContain("magic-z-index src/a.css:4");
});

it("honours design-ignore for the rule it names, on the line or the one above", () => {
  const found = findings(css(".a { z-index: 999; } /* design-ignore magic-z-index: chat widget */\n/* design-ignore raw-size */\n.b { z-index: 999; }"));
  expect(found.filter((f) => f.startsWith("magic-z-index"))).toEqual(["magic-z-index src/a.css:3"]);
});

it("doesn't let design-ignore after one line of code hide the next line", () => {
  const found = findings(css(".a { z-index: 999; } /* design-ignore magic-z-index: chat widget */\n.b { z-index: 999; }"));
  expect(found.filter((f) => f.startsWith("magic-z-index"))).toEqual(["magic-z-index src/a.css:2"]);
  const jsx = findings({ "package.json": {}, "src/a.tsx": `export const A = () => (\n  <div>\n    {/* design-ignore magic-z-index: chat widget */}\n    <p style={{ zIndex: 9999 }}>x</p>\n  </div>\n);` });
  expect(jsx.filter((f) => f.startsWith("magic-z-index"))).toEqual([]);
});

it("skips tests, stories, generated and minified files", () => {
  const bad = `export const A = () => <img src="a" />;`;
  expect(findings({ "package.json": {}, "src/a.test.tsx": bad, "src/a.stories.tsx": bad, "dist/a.tsx": bad, "node_modules/x/a.tsx": bad, "src/b.min.css": ".a{z-index:999}" })).toEqual([]);
});

it("doesn't call tokens unknown while an imported stylesheet is missing", () => {
  const files = { ...css(`.a { padding: var(--spacing-24) }`), "package.json": { dependencies: { "@acme/theme": "1" } }, "src/main.ts": `import "@acme/theme/all.css";` };
  expect(findings(files).filter((f) => f.startsWith("unknown-token"))).toEqual([]);
});

it("doesn't suggest the page's own colour for a hover", () => {
  const files = { "theme.css": ":root { --color-surface-base: #f5f5f5; --color-surface-secondary: #f0f0f0; --color-surface-raised: #ffffff; --color-text: #111111; }", "src/a.css": ".row:hover { background: #f5f5f5 }" };
  const { findings: found } = audit(buildProfile(project(files)), { paths: [], changed: false, rules: ["raw-color"] });
  expect(found[0]!.detail).toContain("--color-surface-secondary");
  expect(found[0]!.detail).not.toContain("--color-surface-base");
});

it("includes a component's own stylesheet when asked about the component", () => {
  const profile = buildProfile(project({ ...base, "src/A.tsx": `import "./a.css";`, "src/a.css": ".a { z-index: 999 }", "src/b.css": ".b { z-index: 999 }" }));
  expect(audit(profile, { paths: ["src/A.tsx"], changed: false, rules: ["magic-z-index"] }).findings.map((f) => f.path)).toEqual(["src/a.css"]);
});
