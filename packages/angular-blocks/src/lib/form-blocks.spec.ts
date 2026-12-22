/**
 * Contact, ContactDialog, Locations, Wizard, CookieConsent, StatusPage and
 * Reviews in jsdom, from the built package, for the reason blocks.spec.ts
 * gives.
 *
 * The parity cases compare each block's markup with React's element for
 * element; these cover what they don't: defaults and every value of each
 * input, slots coming and going, the link overrides, the state each block
 * keeps (a form's values and errors, the topic, the step, the consent, the
 * selected place), its outputs, what only happens once the block is on the
 * page, and how a caller names a section.
 */
import {
  Component,
  provideZonelessChangeDetection,
  signal,
  type WritableSignal,
} from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UioButton, registerIconSet, registerLibraryIcons } from "@ui-organized/angular";
import {
  blockContactStyles,
  blockCookieConsentStyles,
  blockLocationsStyles,
  blockReviewsStyles,
  blockStatusPageStyles,
  blockWizardStyles,
} from "@ui-organized/blocks-core";
import {
  UioBlockLink,
  UioBlockLinkButton,
  UioContact,
  UioContactActions,
  UioContactCaptcha,
  UioContactDialog,
  UioContactDialogTrigger,
  UioContactErrorMessage,
  UioContactMedia,
  UioContactNote,
  UioContactSuccessMessage,
  UioCookieConsent,
  UioCookieConsentMessage,
  UioLocations,
  UioLocationsActions,
  UioLocationsMap,
  UioReviews,
  UioReviewsAction,
  UioReviewsActions,
  UioReviewsFooter,
  UioReviewsNoReviews,
  UioStatusPage,
  UioStatusPageContent,
  UioStatusPageMedia,
  UioWizard,
  UioWizardActions,
  UioWizardFooter,
  UioWizardStepContent,
} from "../../dist/fesm2022/ui-organized-angular-blocks.mjs";

// A stand-in icon library, with the icons the tests name. An Icon with nothing
// registered renders nothing.
const GLYPH = `<svg data-glyph=""></svg>`;
registerIconSet({
  library: "lucide",
  outline: { check: GLYPH, close: GLYPH, info: GLYPH, star: GLYPH },
  solid: { star: GLYPH },
  svgProps: (size: number) => ({ "data-size": size }),
});
registerLibraryIcons("lucide", { check: GLYPH, info: GLYPH });

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  // A Dialog is portalled to the body; don't let one outlive its test.
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const IMPORTS = [
  UioButton,
  UioBlockLink,
  UioBlockLinkButton,
  UioContact,
  UioContactActions,
  UioContactCaptcha,
  UioContactDialog,
  UioContactDialogTrigger,
  UioContactErrorMessage,
  UioContactMedia,
  UioContactNote,
  UioContactSuccessMessage,
  UioCookieConsent,
  UioCookieConsentMessage,
  UioLocations,
  UioLocationsActions,
  UioLocationsMap,
  UioReviews,
  UioReviewsAction,
  UioReviewsActions,
  UioReviewsFooter,
  UioReviewsNoReviews,
  UioStatusPage,
  UioStatusPageContent,
  UioStatusPageMedia,
  UioWizard,
  UioWizardActions,
  UioWizardFooter,
  UioWizardStepContent,
];

/**
 * Mount `template` in a host with `v`, a signal per key of `init` that the
 * template reads as `v.key()`, and `log`, which an output or `(click)` can
 * push to. Queries run on the whole document, where a Dialog's content goes.
 */
async function render(template: string, init: Record<string, unknown> = {}) {
  @Component({ standalone: true, imports: IMPORTS, template })
  class Host {
    readonly v: Record<string, WritableSignal<unknown>> = Object.fromEntries(
      Object.entries(init).map(([key, value]) => [key, signal(value)]),
    );
    readonly log: unknown[] = [];
  }

  const fixture = TestBed.createComponent(Host);
  document.body.appendChild(fixture.nativeElement);
  fixture.detectChanges();
  await fixture.whenStable();
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
    await fixture.whenStable();
  };
  await settle();
  return {
    root: fixture.nativeElement as HTMLElement,
    log: fixture.componentInstance.log,
    v: fixture.componentInstance.v,
    el: (selector: string) => document.querySelector<HTMLElement>(selector)!,
    all: (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)],
    settle,
    async set(key: string, value: unknown) {
      fixture.componentInstance.v[key]!.set(value);
      await settle();
    },
    async click(target: HTMLElement) {
      target.click();
      await settle();
    },
    /** What a person typing does: the value, then the event the control listens for. */
    async type(target: HTMLElement, value: string) {
      (target as HTMLInputElement).value = value;
      target.dispatchEvent(new Event("input", { bubbles: true }));
      await settle();
    },
    async submit(form: HTMLElement) {
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      await settle();
    },
  };
}

const classSet = (classes: string) => classes.split(/\s+/).filter(Boolean).sort();
const expectClasses = (el: Element, ...classes: string[]) =>
  expect([...el.classList].sort()).toEqual(classSet(classes.join(" ")));
/** `el` carries these classes, among others. */
const expectHasClasses = (el: Element, classes: string) =>
  expect([...el.classList]).toEqual(expect.arrayContaining(classSet(classes)));
const text = (el: Element | null | undefined) => el?.textContent?.replace(/\s+/g, " ").trim();
function labelOf(host: Element): Element | null {
  const id = host.getAttribute("aria-labelledby");
  return id ? host.ownerDocument.querySelector(`[id="${id}"]`) : null;
}
const SECTION = "block-section block-section--default block-section--padding-md";

// ── StatusPage ──────────────────────────────────────────────────────────────

describe("UioStatusPage", () => {
  it("renders React's defaults: not found, centered, an h1, large padding, no role", async () => {
    const { el } = await render(`<section uioStatusPage title="Page not found"></section>`);
    const host = el("section");
    expectClasses(
      host,
      "block-section block-section--default block-section--padding-lg",
      "block-status-page block-status-page--not-found block-status-page--centered block-status-page--align-center",
    );
    expectHasClasses(
      host,
      blockStatusPageStyles({ status: "not-found", layout: "centered", align: "center" }),
    );
    expect(host.hasAttribute("role")).toBe(false);
    expect(labelOf(host)?.textContent).toBe("Page not found");
    expect(labelOf(host)?.closest("h1")).not.toBeNull();
    expectHasClasses(
      el(".block-status-page__icon .featured-icon"),
      "featured-icon--neutral featured-icon--xl",
    );
    expect(el(".block-status-page__code")).toBeNull();
    expect(el(".block-status-page__actions")).toBeNull();
    expect(el(".block-status-page__media")).toBeNull();
  });

  it("takes each status's colour and role, and the role wins over the caller's", async () => {
    const { el, set } = await render(
      `<section uioStatusPage role="main" title="T" [status]="v.status()"></section>`,
      { status: "not-found" },
    );
    const host = el("section");
    // No role of the status's own: the caller's stands.
    expect(host.getAttribute("role")).toBe("main");
    await set("status", "error");
    expect(host.getAttribute("role")).toBe("alert");
    expectHasClasses(host, "block-status-page--error");
    expectHasClasses(el(".featured-icon"), "featured-icon--error");
    await set("status", "success");
    expect(host.getAttribute("role")).toBe("status");
    expectHasClasses(el(".featured-icon"), "featured-icon--success");
    await set("status", "maintenance");
    expect(host.getAttribute("role")).toBe("main");
    expectHasClasses(host, "block-status-page--maintenance");
  });

  it("takes an icon by name, a code, a description and a heading level", async () => {
    const { el, set } = await render(
      `<section uioStatusPage title="Gone" [icon]="v.icon()" [code]="v.code()"
         description="It moved." [headingLevel]="v.level()"></section>`,
      { icon: "info", code: "404", level: 2 },
    );
    expect(el(".block-status-page__icon svg[data-glyph]")).not.toBeNull();
    expect(text(el(".block-status-page__code"))).toBe("404");
    expect(text(el(".section-header__description"))).toBe("It moved.");
    expect(labelOf(el("section"))?.closest("h2")).not.toBeNull();
    await set("level", 4);
    expect(labelOf(el("section"))?.closest("h4")).not.toBeNull();
    await set("code", undefined);
    expect(el(".block-status-page__code")).toBeNull();
  });

  it("takes layout, align, tone, padding and width", async () => {
    const { el, set } = await render(
      `<section uioStatusPage title="T" [layout]="v.layout()" [align]="v.align()" tone="inverse"
         padding="sm" width="sm"></section>`,
      { layout: "split", align: undefined },
    );
    const host = el("section");
    expectHasClasses(
      host,
      "block-section--inverse block-section--padding-sm block-status-page--split block-status-page--align-start",
    );
    expectHasClasses(el(".block-section__inner"), "block-container--sm");
    await set("align", "center");
    expectHasClasses(host, "block-status-page--align-center");
    await set("layout", "centered");
    await set("align", "start");
    expectHasClasses(host, "block-status-page--centered block-status-page--align-start");
  });

  it("renders the content slot, and the media slot only when split", async () => {
    const { el, set } = await render(
      `<section uioStatusPage title="T" [layout]="v.layout()">
        @if (v.content()) { <div uioStatusPageContent>Search the site</div> }
        @if (v.media()) { <div uioStatusPageMedia>Picture</div> }
      </section>`,
      { layout: "split", content: true, media: true },
    );
    expect(text(el(".block-status-page__content"))).toBe("Search the site");
    expect(text(el(".block-status-page__media"))).toBe("Picture");
    await set("layout", "centered");
    expect(el(".block-status-page__media")).toBeNull();
    await set("layout", "split");
    await set("media", false);
    expect(el(".block-status-page__media")).toBeNull();
    await set("content", false);
    expect(el(".block-status-page__content")).toBeNull();
  });

  it("renders actions as large buttons, the first primary, and takes an intent and a link template", async () => {
    const { all, set } = await render(
      `<section uioStatusPage title="T" [actions]="v.actions()">
        @if (v.router()) {
          <ng-template uioBlockLink let-link>
            <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
          </ng-template>
        }
      </section>`,
      {
        router: false,
        actions: [
          { label: "Home", href: "home" },
          { label: "Help", href: "help" },
          { label: "Status", href: "status", intent: "link" },
        ],
      },
    );
    const links = () => all(".block-status-page__actions a");
    expect(links().map(text)).toEqual(["Home", "Help", "Status"]);
    expectHasClasses(links()[0]!, "btn btn--primary btn--lg");
    expectHasClasses(links()[1]!, "btn btn--secondary btn--lg");
    expectHasClasses(links()[2]!, "btn btn--link btn--lg");
    expect(links()[0]!.getAttribute("href")).toBe("home");
    await set("router", true);
    expect(links().map((l) => l.getAttribute("href"))).toEqual([
      "/app/home",
      "/app/help",
      "/app/status",
    ]);
    expect(links().every((l) => l.classList.contains("router"))).toBe(true);
    expectHasClasses(links()[0]!, "btn btn--primary btn--lg");
    await set("actions", []);
    expect(all(".block-status-page__actions")).toHaveLength(0);
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(`<section uioStatusPage title="T" aria-label="Result"></section>`);
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
    expect(el("section").getAttribute("aria-label")).toBe("Result");
  });
});

// ── Locations ───────────────────────────────────────────────────────────────

const PLACES = [
  {
    id: "harbour",
    name: "Harbour studio",
    address: ["12 Quay Street", "Northport"],
    details: [
      { label: "Hours", value: "9 to 6" },
      { label: "Phone", value: "+1 555 0142", href: "tel:+15550142" },
    ],
    action: { label: "Get directions", href: "directions" },
  },
  { id: "old-town", name: "Old Town office", address: ["48 Lantern Lane"] },
  { name: "Hillside workshop" },
];
const pressed = (all: (selector: string) => HTMLElement[]) =>
  all(".block-location__select").map((b) => b.getAttribute("aria-pressed"));

describe("UioLocations", () => {
  it("renders React's defaults: split, the map after the list, nothing to select", async () => {
    const { el, all } = await render(
      `<section uioLocations title="Where to find us" [locations]="v.places()">
        <div uioLocationsMap>The map</div>
      </section>`,
      { places: PLACES },
    );
    const host = el("section");
    expectClasses(
      host,
      SECTION,
      "block-locations block-locations--split block-locations--map-end block-locations--align-start block-locations--with-map",
    );
    expectHasClasses(
      host,
      blockLocationsStyles({ layout: "split", mapPosition: "end", align: "start", map: true }),
    );
    expect(labelOf(host)?.textContent).toBe("Where to find us");
    expect(labelOf(host)?.closest("h2")).not.toBeNull();
    expect(all(".block-location")).toHaveLength(3);
    expect(all("h3.block-location__name").map(text)).toEqual([
      "Harbour studio",
      "Old Town office",
      "Hillside workshop",
    ]);
    expect(all(".block-location__select")).toHaveLength(0);
    expect(all(".block-location:first-child .block-location__line").map(text)).toEqual([
      "12 Quay Street",
      "Northport",
    ]);
    expect(all(".block-location:first-child dt").map(text)).toEqual(["Hours", "Phone"]);
    expect(el(".block-location__detail-link").getAttribute("href")).toBe("tel:+15550142");
    // A place with no address, details or action renders none of their elements.
    const bare = all(".block-location")[2]!;
    expect(bare.querySelector("address, dl, .block-location__action")).toBeNull();
    const map = el(".block-locations__map");
    expect(map.getAttribute("role")).toBe("group");
    expect(map.getAttribute("aria-label")).toBe("Map");
    expect(text(map)).toBe("The map");
    // After the list in the document.
    expect(
      el(".block-locations__list").compareDocumentPosition(map) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("takes layout, mapPosition, mapLabel, align, tone and heading levels", async () => {
    const { el, all, set } = await render(
      `<section uioLocations title="T" [headingLevel]="v.level()" [layout]="v.layout()"
         [mapPosition]="v.position()" mapLabel="Our offices" align="center" tone="subtle"
         [locations]="v.places()">
        <div uioLocationsMap>The map</div>
      </section>`,
      { places: PLACES, level: 3, layout: "stacked", position: "start" },
    );
    const host = el("section");
    expectHasClasses(
      host,
      "block-section--subtle block-locations--stacked block-locations--map-start block-locations--align-center",
    );
    expect(el(".block-locations__map").getAttribute("aria-label")).toBe("Our offices");
    // Before the list in the document.
    expect(
      el(".block-locations__list").compareDocumentPosition(el(".block-locations__map")) &
        Node.DOCUMENT_POSITION_PRECEDING,
    ).toBeTruthy();
    expect(labelOf(host)?.closest("h3")).not.toBeNull();
    expect(all(".block-location__name")[0]!.tagName).toBe("H4");
    await set("level", 6);
    expect(all(".block-location__name")[0]!.tagName).toBe("H6");
    await set("position", "end");
    expectHasClasses(host, "block-locations--map-end");
  });

  it("renders the map and the actions only while their slots are filled", async () => {
    const { el, set } = await render(
      `<section uioLocations title="T" [locations]="v.places()">
        @if (v.actions()) { <div uioLocationsActions>All offices</div> }
        @if (v.map()) { <div uioLocationsMap>The map</div> }
      </section>`,
      { places: PLACES, actions: true, map: true },
    );
    expect(text(el(".section-header__actions"))).toBe("All offices");
    expect(el("section").classList).toContain("block-locations--with-map");
    await set("map", false);
    expect(el(".block-locations__map")).toBeNull();
    expect(el("section").classList).not.toContain("block-locations--with-map");
    await set("actions", false);
    expect(el(".section-header__actions")).toBeNull();
  });

  it("selects a place by its name, keeps the selection, and reports it", async () => {
    const { el, all, click, log } = await render(
      `<section uioLocations title="T" [selectable]="true" defaultSelected="old-town"
         [locations]="v.places()" (locationActivate)="log.push($event)"></section>`,
      { places: PLACES },
    );
    expect(all(".block-location__select")).toHaveLength(3);
    expect(pressed(all)).toEqual(["false", "true", "false"]);
    expect(all(".block-location")[1]!.classList).toContain("block-location--selected");
    await click(all(".block-location__select")[0]!);
    expect(pressed(all)).toEqual(["true", "false", "false"]);
    expect(log).toEqual(["harbour"]);
    // A place with no id is known by its position.
    await click(all(".block-location__select")[2]!);
    expect(pressed(all)).toEqual(["false", "false", "true"]);
    expect(log).toHaveLength(2);
    expect(el(".block-location--selected h3")).not.toBeNull();
  });

  it("leaves a bound selection to its caller", async () => {
    const { all, click, set, log } = await render(
      `<section uioLocations title="T" [selectable]="true" [selected]="v.selected()"
         [locations]="v.places()" (locationActivate)="log.push($event)"></section>`,
      { places: PLACES, selected: "harbour" },
    );
    expect(pressed(all)).toEqual(["true", "false", "false"]);
    await click(all(".block-location__select")[1]!);
    // Reported, not applied.
    expect(log).toEqual(["old-town"]);
    expect(pressed(all)).toEqual(["true", "false", "false"]);
    await set("selected", "old-town");
    expect(pressed(all)).toEqual(["false", "true", "false"]);
    await set("selected", null);
    expect(pressed(all)).toEqual(["false", "false", "false"]);
  });

  it("takes a place's action through ng-template[uioBlockLink]", async () => {
    const { el } = await render(
      `<section uioLocations title="T" [locations]="v.places()">
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
        </ng-template>
      </section>`,
      { places: PLACES },
    );
    const link = el(".block-location__action a");
    expect(link.classList).toContain("router");
    expectHasClasses(link, "btn btn--link btn--md");
    expect(link.getAttribute("href")).toBe("/app/directions");
    expect(text(link)).toBe("Get directions");
  });

  it("drops aria-labelledby for aria-label, and has neither without a title", async () => {
    const { el, set } = await render(
      `<section uioLocations [title]="v.title()" [attr.aria-label]="v.label()" [locations]="v.places()"></section>`,
      { places: PLACES, title: undefined, label: undefined },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
    expect(el(".section-header")).toBeNull();
    await set("title", "T");
    expect(labelOf(el("section"))?.textContent).toBe("T");
  });
});

// ── Reviews ─────────────────────────────────────────────────────────────────

const SUMMARY = { average: 4.6, count: 128, distribution: [86, 30, 0, 0, 12] };
const REVIEWS = [
  {
    id: "a",
    author: { name: "Vinny Rossi", description: "Design lead" },
    rating: 5,
    date: "March 2026",
    dateTime: "2026-03-04",
    title: "Fits our theme",
    body: "We changed the tokens once.",
    badge: "Verified",
  },
  { author: { name: "Tony Soprano" }, rating: 3.5, body: "Good, with a few gaps." },
];

describe("UioReviews", () => {
  it("renders React's defaults: stacked, centered, the summary over the reviews", async () => {
    const { el, all } = await render(
      `<section uioReviews title="What customers say" summaryLabel="Based on 128 reviews"
         [summary]="v.summary()" [reviews]="v.reviews()"></section>`,
      { summary: SUMMARY, reviews: REVIEWS },
    );
    const host = el("section");
    expectClasses(
      host,
      SECTION,
      "block-reviews block-reviews--stacked block-reviews--align-center",
    );
    expectHasClasses(host, blockReviewsStyles({ layout: "stacked", align: "center" }));
    expect(labelOf(host)?.textContent).toBe("What customers say");
    expect(el(".section-header").classList).toContain("section-header--center");
    expect(text(el(".block-reviews__average"))).toBe("4.6");
    expect(text(el(".block-reviews__count"))).toBe("Based on 128 reviews");
    // The stars are a picture; the words beside them are what is read out.
    const stars = el(".block-reviews__summary .block-reviews__stars");
    expect(stars.getAttribute("aria-hidden")).toBe("true");
    expect(stars.hasAttribute("inert")).toBe(true);
    expect(stars.querySelector(".rating-group--lg")).not.toBeNull();
    expect(text(el(".block-reviews__summary .block-reviews__sr"))).toBe("4.6 out of 5 stars");
    // A row for every score, the highest first; one the summary leaves out counts none.
    expect(all(".block-reviews__row-label").map(text)).toEqual([
      "5-star",
      "4-star",
      "3-star",
      "2-star",
      "1-star",
    ]);
    expect(all(".block-reviews__row-count").map(text)).toEqual(["86", "30", "0", "0", "12"]);
    expect(all(".block-reviews__bar").map((bar) => bar.getAttribute("aria-label"))).toEqual(
      all(".block-reviews__row-label").map(text),
    );
    expect(all(".block-reviews__bar")[0]!.getAttribute("aria-valuenow")).toBe("67");

    const reviews = all(".block-review");
    expect(reviews).toHaveLength(2);
    expect(text(reviews[0]!.querySelector(".avatar-label__name"))).toBe("Vinny Rossi");
    expect(text(reviews[0]!.querySelector(".avatar-label__description"))).toBe("Design lead");
    expect(text(reviews[0]!.querySelector(".block-review__badge"))).toBe("Verified");
    expect(text(reviews[0]!.querySelector(".block-reviews__sr"))).toBe("5 out of 5 stars");
    expect(reviews[0]!.querySelector("time")?.getAttribute("datetime")).toBe("2026-03-04");
    expect(text(reviews[0]!.querySelector("h3.block-review__title"))).toBe("Fits our theme");
    expect(text(reviews[0]!.querySelector(".block-review__body p"))).toBe(
      "We changed the tokens once.",
    );
    // No badge, date or title: none of their elements.
    expect(
      reviews[1]!.querySelector(".block-review__badge, time, .block-review__title"),
    ).toBeNull();
    expect(text(reviews[1]!.querySelector(".block-reviews__sr"))).toBe("3.5 out of 5 stars");
    expect(reviews[1]!.querySelector(".rating-group--sm")).not.toBeNull();
  });

  it("takes layout, align, tone, max, the two label patterns and heading levels", async () => {
    const { el, all, set } = await render(
      `<section uioReviews title="T" [headingLevel]="v.level()" layout="split" align="start"
         tone="inverse" [max]="10" ratingLabel="{rating} of {max}" distributionLabel="{stars} of ten"
         [summary]="v.summary()" [reviews]="v.reviews()"></section>`,
      { summary: SUMMARY, reviews: REVIEWS, level: 3 },
    );
    const host = el("section");
    expectHasClasses(
      host,
      "block-section--inverse block-reviews--split block-reviews--align-start",
    );
    expect(text(el(".block-reviews__summary .block-reviews__sr"))).toBe("4.6 of 10");
    expect(all(".block-reviews__summary .rating-group__item")).toHaveLength(10);
    expect(all(".block-reviews__row-label")).toHaveLength(10);
    expect(text(all(".block-reviews__row-label")[0])).toBe("10 of ten");
    expect(labelOf(host)?.closest("h3")).not.toBeNull();
    expect(all(".block-review__title")[0]!.tagName).toBe("H4");
    await set("level", 6);
    expect(all(".block-review__title")[0]!.tagName).toBe("H6");
  });

  it("renders without a summary, without a distribution, and without a count line", async () => {
    const { el, set } = await render(
      `<section uioReviews title="T" [summary]="v.summary()" [reviews]="v.reviews()"></section>`,
      { summary: undefined, reviews: REVIEWS },
    );
    expect(el(".block-reviews__summary")).toBeNull();
    await set("summary", { average: 4, count: 2 });
    expect(text(el(".block-reviews__average"))).toBe("4.0");
    expect(el(".block-reviews__distribution")).toBeNull();
    expect(el(".block-reviews__count")).toBeNull();
  });

  it("renders its four slots only while they are filled, noReviews only with no reviews", async () => {
    const { el, set } = await render(
      `<section uioReviews title="T" [summary]="v.summary()" [reviews]="v.reviews()">
        @if (v.on()) { <div uioReviewsActions>See all</div> }
        @if (v.on()) { <div uioReviewsAction>Write a review</div> }
        @if (v.on()) { <div uioReviewsFooter>Page 1 of 3</div> }
        <div uioReviewsNoReviews>No reviews yet</div>
      </section>`,
      { summary: SUMMARY, reviews: REVIEWS, on: true },
    );
    expect(text(el(".section-header__actions"))).toBe("See all");
    expect(text(el(".block-reviews__action"))).toBe("Write a review");
    expect(text(el(".block-reviews__footer"))).toBe("Page 1 of 3");
    expect(el(".block-reviews__empty")).toBeNull();
    expect(document.body.textContent).not.toContain("No reviews yet");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
    expect(el(".block-reviews__action")).toBeNull();
    expect(el(".block-reviews__footer")).toBeNull();
    await set("reviews", []);
    expect(el(".block-reviews__list")).toBeNull();
    expect(text(el(".block-reviews__empty"))).toBe("No reviews yet");
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(
      `<section uioReviews title="T" aria-label="Reviews" [reviews]="v.reviews()"></section>`,
      { reviews: REVIEWS },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
    expect(el("section").getAttribute("aria-label")).toBe("Reviews");
  });
});

// ── Wizard ──────────────────────────────────────────────────────────────────

const STEPS = [
  { id: "account", title: "Account", content: "Account fields" },
  {
    id: "profile",
    title: "Profile",
    description: "Who you are.",
    optional: true,
    content: "Profile fields",
  },
  { id: "review", title: "Review", content: "Review summary" },
];
const WIZARD = `backLabel="Back" nextLabel="Continue" completeLabel="Finish"`;
const CONTENT = `<ng-template uioWizardStepContent let-step let-index="index">
  <i class="content">{{ index }}:{{ step.content }}</i>
</ng-template>`;
const current = (all: (selector: string) => HTMLElement[]) =>
  all(".steps__trigger").findIndex((t) => t.getAttribute("aria-current") === "step");
const disabledSteps = (all: (selector: string) => HTMLElement[]) =>
  all(".steps__trigger").map((t) => t.getAttribute("aria-disabled") === "true");

describe("UioWizard", () => {
  // #221: without the template each step's own `content` is drawn, as React draws it.
  it("draws each step's own `content` without a template: text, or a TemplateRef", async () => {
    const { el, submit } = await render(
      `<ng-template #fields><input name="name" /></ng-template>
      <section uioWizard ${WIZARD} [steps]="[
        { id: 'account', title: 'Account', content: 'Account fields' },
        { id: 'profile', title: 'Profile', content: fields },
      ]"></section>`,
    );
    expect(text(el(".block-wizard__content"))).toBe("Account fields");
    await submit(el("form"));
    expect(text(el(".block-wizard__step-title"))).toBe("Profile");
    expect(el('.block-wizard__content input[name="name"]')).not.toBeNull();
  });

  it("renders React's defaults: stacked, linear, the first step, no Back", async () => {
    const { el, all } = await render(
      `<section uioWizard title="Set up" ${WIZARD} [steps]="v.steps()">${CONTENT}</section>`,
      { steps: STEPS },
    );
    const host = el("section");
    expectClasses(
      host,
      SECTION,
      "block-wizard block-wizard--stacked block-wizard--align-start block-wizard--linear",
    );
    expectHasClasses(host, blockWizardStyles({ layout: "stacked", align: "start", linear: true }));
    expect(labelOf(host)?.textContent).toBe("Set up");
    expect(all(".steps__title").map(text)).toEqual(["Account", "Profile", "Review"]);
    // An optional step says so under its title.
    expect(all(".steps__description").map(text)).toEqual(["Optional"]);
    expect(current(all)).toBe(0);
    const heading = el(".block-wizard__step-title");
    expect(heading.tagName).toBe("H3");
    expect(heading.getAttribute("tabindex")).toBe("-1");
    expect(text(heading)).toBe("Account");
    expect(el(".block-wizard__step-description")).toBeNull();
    expect(text(el(".block-wizard__content .content"))).toBe("0:Account fields");
    expect(all(".block-wizard__buttons button").map(text)).toEqual(["Continue"]);
    expect(el(".block-wizard__buttons button").getAttribute("type")).toBe("submit");
    expect(el("form.block-wizard__form").hasAttribute("novalidate")).toBe(true);
    // Nothing is announced for the step the block starts on.
    expect(el(".block-wizard__status").getAttribute("role")).toBe("status");
    expect(text(el(".block-wizard__status"))).toBe("");
    // On the page, the steps ahead say they can't be pressed.
    expect(disabledSteps(all)).toEqual([false, true, true]);
  });

  it("moves forward and back, announces the step, focuses its heading, and completes", async () => {
    const { el, all, click, submit, log } = await render(
      `<section uioWizard title="Set up" ${WIZARD} [steps]="v.steps()"
         (stepChange)="log.push($event)" (wizardComplete)="log.push('done')">${CONTENT}</section>`,
      { steps: STEPS },
    );
    const form = el("form");
    await submit(form);
    expect(current(all)).toBe(1);
    expect(log).toEqual(["profile"]);
    expect(text(el(".block-wizard__step-title"))).toBe("Profile");
    expect(text(el(".block-wizard__step-description"))).toBe("Who you are.");
    expect(text(el(".block-wizard__content .content"))).toBe("1:Profile fields");
    expect(text(el(".block-wizard__status"))).toBe("Step 2 of 3: Profile");
    expect(document.activeElement).toBe(el(".block-wizard__step-title"));
    expect(all(".block-wizard__buttons button").map(text)).toEqual(["Back", "Continue"]);
    expect(disabledSteps(all)).toEqual([false, false, true]);

    await submit(form);
    expect(current(all)).toBe(2);
    expect(all(".block-wizard__buttons button").map(text)).toEqual(["Back", "Finish"]);
    await submit(form);
    expect(log).toEqual(["profile", "review", "done"]);
    expect(current(all)).toBe(2);

    await click(all(".block-wizard__buttons button")[0]!);
    expect(current(all)).toBe(1);
    expect(log[3]).toBe("profile");
  });

  it("does nothing for a press on a step ahead while linear, and goes back to one behind", async () => {
    const { all, click, log } = await render(
      `<section uioWizard title="Set up" ${WIZARD} defaultStep="profile" [steps]="v.steps()"
         (stepChange)="log.push($event)">${CONTENT}</section>`,
      { steps: STEPS },
    );
    expect(current(all)).toBe(1);
    expect(disabledSteps(all)).toEqual([false, false, true]);
    await click(all(".steps__trigger")[2]!);
    expect(current(all)).toBe(1);
    expect(log).toEqual([]);
    await click(all(".steps__trigger")[0]!);
    expect(current(all)).toBe(0);
    expect(log).toEqual(["account"]);
  });

  it("jumps to any step when not linear, forwards only past validateStep", async () => {
    const answers = [false, true];
    const validate = vi.fn(() => answers.shift() ?? true);
    const { el, all, click } = await render(
      `<section uioWizard title="Set up" ${WIZARD} [linear]="false" [validateStep]="v.validate()"
         [steps]="v.steps()">${CONTENT}</section>`,
      { steps: STEPS, validate },
    );
    expect(el("section").classList).not.toContain("block-wizard--linear");
    expect(disabledSteps(all)).toEqual([false, false, false]);
    await click(all(".steps__trigger")[2]!);
    expect(validate).toHaveBeenLastCalledWith("account", "next");
    expect(current(all)).toBe(0);
    await click(all(".steps__trigger")[2]!);
    expect(current(all)).toBe(2);
    // Back needs no answer.
    await click(all(".steps__trigger")[0]!);
    expect(current(all)).toBe(0);
    expect(validate).toHaveBeenCalledTimes(2);
  });

  it("asks validateStep before leaving forward, and stays on a no", async () => {
    const answers: (boolean | Promise<boolean>)[] = [false, true];
    const validate = vi.fn(() => answers.shift() ?? true);
    const { el, all, submit, log } = await render(
      `<section uioWizard title="Set up" ${WIZARD} defaultStep="profile" [validateStep]="v.validate()"
         [steps]="v.steps()" (wizardComplete)="log.push('done')">${CONTENT}</section>`,
      { steps: STEPS, validate },
    );
    await submit(el("form"));
    expect(validate).toHaveBeenLastCalledWith("profile", "next");
    expect(current(all)).toBe(1);
    await submit(el("form"));
    expect(current(all)).toBe(2);
    await submit(el("form"));
    expect(validate).toHaveBeenLastCalledWith("review", "complete");
    expect(log).toEqual(["done"]);
  });

  it("waits on a promise from validateStep, with the buttons busy meanwhile", async () => {
    let answer!: (ok: boolean) => void;
    const validate = () => new Promise<boolean>((resolve) => (answer = resolve));
    const { el, all, submit, settle } = await render(
      `<section uioWizard title="Set up" ${WIZARD} defaultStep="profile" [validateStep]="v.validate()"
         [steps]="v.steps()">${CONTENT}</section>`,
      { steps: STEPS, validate },
    );
    await submit(el("form"));
    expect(current(all)).toBe(1);
    const [back, next] = all(".block-wizard__buttons button") as HTMLButtonElement[];
    expect(back!.disabled).toBe(true);
    expect(next!.getAttribute("aria-busy")).toBe("true");
    // A second press while waiting asks nothing more.
    await submit(el("form"));
    answer(true);
    await settle();
    expect(current(all)).toBe(2);
    expect((all(".block-wizard__buttons button")[0] as HTMLButtonElement).disabled).toBe(false);
  });

  it("follows [(step)], and falls back to the first step for one it doesn't have", async () => {
    const { el, all, set, submit, v } = await render(
      `<section uioWizard title="Set up" ${WIZARD} [step]="v.step()" (stepChange)="v.step.set($event)"
         [steps]="v.steps()">${CONTENT}</section>`,
      { steps: STEPS, step: "review" },
    );
    expect(current(all)).toBe(2);
    await set("step", "profile");
    expect(current(all)).toBe(1);
    await submit(el("form"));
    expect(v["step"]!()).toBe("review");
    expect(current(all)).toBe(2);
    await set("step", "nowhere");
    expect(current(all)).toBe(0);
  });

  it("takes layout, align, tone, completing, the label patterns and heading levels", async () => {
    const { el, all, set } = await render(
      `<section uioWizard title="Set up" ${WIZARD} layout="sidebar" align="center" tone="subtle"
         defaultStep="review" [completing]="v.completing()" [headingLevel]="v.level()"
         optionalLabel="If you like" stepLabel="{current}/{total}" [steps]="v.steps()">${CONTENT}</section>`,
      { steps: STEPS, completing: true, level: 4 },
    );
    const host = el("section");
    expectHasClasses(
      host,
      "block-section--subtle block-wizard--sidebar block-wizard--align-center",
    );
    expect(all(".steps__description").map(text)).toContain("If you like");
    expect(labelOf(host)?.closest("h4")).not.toBeNull();
    expect(el(".block-wizard__step-title").tagName).toBe("H5");
    const [back, finish] = all(".block-wizard__buttons button") as HTMLButtonElement[];
    expect(back!.disabled).toBe(true);
    expect(finish!.getAttribute("aria-busy")).toBe("true");
    await set("completing", false);
    await set("level", 6);
    expect(el(".block-wizard__step-title").tagName).toBe("H6");
    all(".block-wizard__buttons button")[0]!.click();
    await set("level", 2);
    expect(text(el(".block-wizard__status"))).toBe("2/3: Profile");
  });

  it("renders the actions and footer slots only while they are filled", async () => {
    const { el, set } = await render(
      `<section uioWizard title="Set up" ${WIZARD} [steps]="v.steps()">
        ${CONTENT}
        @if (v.on()) { <div uioWizardActions>Need help?</div> }
        @if (v.on()) { <div uioWizardFooter>Save and exit</div> }
      </section>`,
      { steps: STEPS, on: true },
    );
    expect(text(el(".section-header__actions"))).toBe("Need help?");
    expect(text(el(".block-wizard__extra"))).toBe("Save and exit");
    await set("on", false);
    expect(el(".section-header__actions")).toBeNull();
    expect(el(".block-wizard__extra")).toBeNull();
  });

  it("renders no form without steps, and names itself by aria-label over its title", async () => {
    const { el } = await render(
      `<section uioWizard title="Set up" aria-label="Setup" ${WIZARD} [steps]="[]"></section>`,
    );
    expect(el("form")).toBeNull();
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
    expect(el("section").getAttribute("aria-label")).toBe("Setup");
  });
});

// ── CookieConsent ───────────────────────────────────────────────────────────

const CATEGORIES = [
  { id: "necessary", label: "Necessary", description: "The site needs them.", required: true },
  { id: "analytics", label: "Analytics", description: "Count visits." },
  { id: "marketing", label: "Marketing" },
];
const CONSENT = `acceptLabel="Accept all" rejectLabel="Reject all"`;
const FULL = `${CONSENT} customizeLabel="Customize" saveLabel="Save choices" preferencesTitle="Cookie preferences"`;
const PREFERENCES = ".block-cookie-consent__preferences";
const switches = (all: (selector: string) => HTMLElement[]) =>
  all(".block-cookie-consent__category input").map((i) => (i as HTMLInputElement).checked);
const button = (all: (selector: string) => HTMLElement[], label: string) =>
  all("button").find((b) => text(b) === label)!;

describe("UioCookieConsent", () => {
  it("renders React's defaults: an open banner named as a region, with two equal choices", async () => {
    const { el, all } = await render(
      `<div uioCookieConsent ${CONSENT} [categories]="v.categories()">
        <span uioCookieConsentMessage>We use cookies.</span>
      </div>`,
      { categories: CATEGORIES },
    );
    const host = el("[uioCookieConsent]");
    expectClasses(host, "block-cookie-consent block-cookie-consent--banner");
    expectHasClasses(host, blockCookieConsentStyles({ variant: "banner" }));
    expect(host.getAttribute("role")).toBe("region");
    expect(host.getAttribute("aria-label")).toBe("Cookie consent");
    expect(el(".block-cookie-consent__title")).toBeNull();
    expect(text(el(".block-cookie-consent__message"))).toBe("We use cookies.");
    const choices = all(".block-cookie-consent__choices button");
    expect(choices.map(text)).toEqual(["Reject all", "Accept all"]);
    // The same Button twice: neither answer is the easier one.
    expect([...choices[0]!.classList].sort()).toEqual([...choices[1]!.classList].sort());
    // No customize label: no way into the preferences.
    expect(el(".block-cookie-consent__more")).toBeNull();
    expect(el(PREFERENCES)).toBeNull();
  });

  it("takes a title and a region label, and aria-label over both", async () => {
    const { el, set } = await render(
      `<div uioCookieConsent ${CONSENT} [title]="v.title()" [regionLabel]="v.region()"
         [attr.aria-label]="v.label()" [categories]="v.categories()"></div>`,
      { categories: CATEGORIES, title: "Cookies", region: "Cookie choices", label: undefined },
    );
    const host = el("[uioCookieConsent]");
    expect(text(el(".block-cookie-consent__title"))).toBe("Cookies");
    expect(host.getAttribute("aria-label")).toBe("Cookie choices");
    await set("title", undefined);
    expect(el(".block-cookie-consent__title")).toBeNull();
  });

  it("accepts and rejects everything optional, reports it, and closes", async () => {
    const { el, all, click, log, set } = await render(
      `@if (v.shown()) {
        <div uioCookieConsent ${FULL} [categories]="v.categories()" (consentSave)="log.push($event)"
          (consentChange)="log.push({ changed: $event })"></div>
      }`,
      { categories: CATEGORIES, shown: true },
    );
    await click(button(all, "Accept all"));
    expect(log).toEqual([
      { changed: { necessary: true, analytics: true, marketing: true } },
      { consent: { necessary: true, analytics: true, marketing: true }, source: "accept" },
    ]);
    // Closed: the host stays for Angular, with nothing in it and nothing to see.
    expect(el(".block-cookie-consent__panel")).toBeNull();
    expect(el("[uioCookieConsent]")?.hasAttribute("hidden") ?? true).toBe(true);

    await set("shown", false);
    await set("shown", true);
    log.length = 0;
    await click(button(all, "Reject all"));
    // Nothing was allowed and nothing is: the consent did not change, the save is still reported.
    expect(log).toEqual([
      { consent: { necessary: true, analytics: false, marketing: false }, source: "reject" },
    ]);
  });

  it("opens the preferences, flips a switch, saves the choice, and never flips a required one", async () => {
    const { el, all, click, log } = await render(
      `<div uioCookieConsent ${FULL} [categories]="v.categories()" [defaultConsent]="v.consent()"
         (consentSave)="log.push($event)"></div>`,
      { categories: CATEGORIES, consent: { marketing: true } },
    );
    const customize = el(".block-cookie-consent__more");
    expect(text(customize)).toBe("Customize");
    expect(customize.getAttribute("aria-haspopup")).toBe("dialog");
    await click(customize);
    const dialog = el(PREFERENCES);
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute("role")).toBe("dialog");
    expect(text(dialog.querySelector(".dialog__title"))).toBe("Cookie preferences");
    expect(all(".switch__label, .switch [data-part='label']").length).toBeGreaterThan(0);
    expect(switches(all)).toEqual([true, false, true]);
    const inputs = all(".block-cookie-consent__category input") as HTMLInputElement[];
    expect(inputs.map((i) => i.disabled)).toEqual([true, false, false]);
    expect(all(".block-cookie-consent__category-description").map(text)).toEqual([
      "The site needs them.",
      "Count visits.",
    ]);
    await click(inputs[1]!);
    expect(switches(all)).toEqual([true, true, true]);
    await click(button(all, "Save choices"));
    expect(log).toEqual([
      { consent: { necessary: true, analytics: true, marketing: true }, source: "save" },
    ]);
    expect(el(PREFERENCES)).toBeNull();
    expect(el(".block-cookie-consent__panel")).toBeNull();
  });

  it("closes the preferences without saving, back onto the customize button", async () => {
    const { el, click, log, settle } = await render(
      `<div uioCookieConsent ${FULL} [categories]="v.categories()" (consentSave)="log.push($event)"></div>`,
      { categories: CATEGORIES },
    );
    el(".block-cookie-consent__more").focus();
    await click(el(".block-cookie-consent__more"));
    await click(el(`${PREFERENCES} [data-part="close-trigger"]`));
    // Focus goes back a frame and a task later, once the Dialog has let go of it.
    await new Promise((resolve) => setTimeout(resolve, 60));
    await settle();
    expect(el(PREFERENCES)).toBeNull();
    expect(log).toEqual([]);
    expect(el(".block-cookie-consent__panel")).not.toBeNull();
    expect(document.activeElement).toBe(el(".block-cookie-consent__more"));
  });

  it("has no customize button when every category is required", async () => {
    const { el } = await render(
      `<div uioCookieConsent ${FULL} [categories]="v.categories()"></div>`,
      { categories: [CATEGORIES[0]] },
    );
    expect(el(".block-cookie-consent__more")).toBeNull();
  });

  it("follows [(open)] and [(consent)]", async () => {
    const { el, all, click, set, v } = await render(
      `<div uioCookieConsent ${FULL} [(open)]="v.open" [(consent)]="v.consent"
         [categories]="v.categories()"></div>`,
      { categories: CATEGORIES, open: false, consent: { analytics: true } },
    );
    expect(el(".block-cookie-consent__panel")).toBeNull();
    await set("open", true);
    expect(el(".block-cookie-consent__panel")).not.toBeNull();
    await click(el(".block-cookie-consent__more"));
    expect(switches(all)).toEqual([true, true, false]);
    await click(all(".block-cookie-consent__category input")[2]!);
    expect(v["consent"]!()).toEqual({ necessary: true, analytics: true, marketing: true });
    await click(button(all, "Save choices"));
    expect(v["open"]!()).toBe(false);
    expect(el(".block-cookie-consent__panel")).toBeNull();
  });

  it("starts closed with defaultOpen false", async () => {
    const { el } = await render(
      `<div uioCookieConsent ${FULL} [defaultOpen]="false" [categories]="v.categories()"></div>`,
      { categories: CATEGORIES },
    );
    expect(el(".block-cookie-consent__panel")).toBeNull();
  });

  it("renders the dialog variant as a modal that only a choice closes", async () => {
    const { el, all, click, log, settle } = await render(
      `<div uioCookieConsent class="mine" variant="dialog" title="Cookies" ${FULL}
         [categories]="v.categories()" (consentSave)="log.push($event)">
        <span uioCookieConsentMessage>We use cookies.</span>
      </div>`,
      { categories: CATEGORIES },
    );
    await settle();
    const popup = el(".block-cookie-consent__dialog");
    expect(popup).not.toBeNull();
    expect(popup.getAttribute("role")).toBe("dialog");
    expect(popup.getAttribute("data-state")).toBe("open");
    // No close button: a choice is the only way out.
    expect(popup.querySelector('[data-part="close-trigger"]')).toBeNull();
    // The block's element inside the popup carries the block's classes and the caller's.
    const body = popup.querySelector(".block-cookie-consent--dialog")!;
    expectHasClasses(body, "block-cookie-consent block-cookie-consent--dialog mine");
    expect(text(popup.querySelector(".dialog__title"))).toBe("Cookies");
    expect(text(popup.querySelector(".block-cookie-consent__message"))).toBe("We use cookies.");
    // The switches are in the dialog itself, with Save beside the two choices.
    expect(switches(all)).toEqual([true, false, false]);
    expect(all(".block-cookie-consent__actions button").map(text)).toEqual([
      "Save choices",
      "Reject all",
      "Accept all",
    ]);
    // Escape asks to close, and the answer is no.
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    await settle();
    expect(el(".block-cookie-consent__dialog")?.getAttribute("data-state")).toBe("open");
    expect(log).toEqual([]);
    await click(button(all, "Accept all"));
    expect(log).toHaveLength(1);
    await settle();
    expect(document.querySelector('.block-cookie-consent__dialog[data-state="open"]')).toBeNull();
  });
});

// ── Contact ─────────────────────────────────────────────────────────────────

const FIELDS = [
  { name: "name", label: "Name", required: true, width: "half", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", required: true, width: "half" },
  { name: "message", label: "Message", type: "textarea", required: true },
];
const TOPICS = {
  label: "What is this about?",
  options: [
    { value: "sales", label: "Sales" },
    { value: "support", label: "Support" },
  ],
};
const METHODS = [
  {
    id: "email",
    icon: "check",
    title: "Email",
    description: "One working day.",
    action: { label: "hello@example.com", href: "mail" },
  },
  { title: "Post" },
];
const control = (name: string) => `[data-contact-field="${name}"] .field__control`;
const fieldError = (el: (selector: string) => HTMLElement, name: string) =>
  text(el(`[data-contact-field="${name}"] .field-error`));
const checkedStates = (all: (selector: string) => HTMLElement[]) =>
  all(".block-contact__topics .segmented__item").map((item) => item.getAttribute("data-state"));
const chosenTopic = (all: (selector: string) => HTMLElement[]) =>
  all(".block-contact__topics input").findIndex((i) => (i as HTMLInputElement).checked);

describe("UioContact", () => {
  it("renders React's defaults: split, the form in a panel beside the heading", async () => {
    const { el, all } = await render(
      `<section uioContact title="Talk to the team" submitLabel="Send" [fields]="v.fields()"></section>`,
      { fields: FIELDS },
    );
    const host = el("section");
    expectClasses(host, SECTION, "block-contact block-contact--split block-contact--align-start");
    expectHasClasses(host, blockContactStyles({ layout: "split", align: "start" }));
    expect(labelOf(host)?.textContent).toBe("Talk to the team");
    expect(labelOf(host)?.closest("h2")).not.toBeNull();
    const form = el("form.block-contact__form");
    expect(form.hasAttribute("novalidate")).toBe(true);
    expect(form.closest(".block-contact__panel")).not.toBeNull();
    expect(all(".block-contact__field").map((f) => f.getAttribute("data-contact-field"))).toEqual([
      "name",
      "email",
      "message",
    ]);
    expectHasClasses(all(".block-contact__field")[0]!, "block-contact__field--half");
    expectHasClasses(all(".block-contact__field")[2]!, "block-contact__field--full");
    expect(el(control("name")).getAttribute("autocomplete")).toBe("name");
    expect(el(control("email")).getAttribute("type")).toBe("email");
    expect(el(control("message")).tagName).toBe("TEXTAREA");
    const send = el(".block-contact__submit button");
    expect(text(send)).toBe("Send");
    expect(send.getAttribute("type")).toBe("submit");
    expect(el(".block-contact__methods, .block-contact__alert, .block-contact__topics")).toBeNull();
    expect(el(".block-contact__trap")).toBeNull();
  });

  it("takes layout, align, tone and heading levels, and lists the ways to reach the team", async () => {
    const { el, all, set } = await render(
      `<section uioContact title="T" submitLabel="Send" [layout]="v.layout()" [align]="v.align()"
         tone="subtle" [headingLevel]="v.level()" [fields]="v.fields()" [methods]="v.methods()"></section>`,
      { fields: FIELDS, methods: METHODS, layout: "stacked", align: undefined, level: 3 },
    );
    const host = el("section");
    expectHasClasses(
      host,
      "block-section--subtle block-contact--stacked block-contact--align-center",
    );
    expect(all(".block-contact__method-title").map(text)).toEqual(["Email", "Post"]);
    expect(all(".block-contact__method-title")[0]!.tagName).toBe("H4");
    expect(text(el(".block-contact__method-description"))).toBe("One working day.");
    expect(el(".block-contact__method-icon svg[data-glyph]")).not.toBeNull();
    expect(el(".block-contact__method-action a").getAttribute("href")).toBe("mail");
    // A method with a title alone: no icon, description or action.
    expect(
      all(".block-contact__method")[1]!.querySelector(
        ".block-contact__method-icon, .block-contact__method-description, .block-contact__method-action",
      ),
    ).toBeNull();
    await set("align", "start");
    expectHasClasses(host, "block-contact--align-start");
    await set("layout", "cards");
    expectHasClasses(host, "block-contact--cards");
    expect(all(".block-contact__method .card").length).toBe(2);
    await set("level", 6);
    expect(all(".block-contact__method-title")[0]!.tagName).toBe("H6");
    await set("methods", undefined);
    expect(el(".block-contact__methods")).toBeNull();
  });

  it("takes a method's action through ng-template[uioBlockLink]", async () => {
    const { el } = await render(
      `<section uioContact title="T" [methods]="v.methods()">
        <ng-template uioBlockLink let-link>
          <a uioBlockLinkButton class="router" [attr.href]="'/app/' + link.href"></a>
        </ng-template>
      </section>`,
      { methods: METHODS },
    );
    const link = el(".block-contact__method-action a");
    expect(link.classList).toContain("router");
    expectHasClasses(link, "btn btn--link btn--md");
    expect(link.getAttribute("href")).toBe("/app/mail");
    expect(text(link)).toBe("hello@example.com");
    // No fields: no form.
    expect(el("form")).toBeNull();
  });

  it("renders its slots only while they are filled", async () => {
    const { el, set } = await render(
      `<section uioContact title="T" submitLabel="Send" [fields]="v.fields()">
        @if (v.on()) { <div uioContactActions>See the docs</div> }
        @if (v.on()) { <div uioContactMedia>Office photo</div> }
        @if (v.on()) { <div uioContactCaptcha>Captcha</div> }
        @if (v.on()) { <div uioContactNote>We never share it.</div> }
      </section>`,
      { fields: FIELDS, on: true },
    );
    expect(text(el(".section-header__actions"))).toBe("See the docs");
    expect(text(el(".block-contact__media"))).toBe("Office photo");
    expect(text(el(".block-contact__captcha"))).toBe("Captcha");
    expect(text(el(".block-contact__note"))).toBe("We never share it.");
    await set("on", false);
    expect(
      el(
        ".section-header__actions, .block-contact__media, .block-contact__captcha, .block-contact__note",
      ),
    ).toBeNull();
  });

  it("checks the fields on submit, focuses the first wrong one, and clears an error as it is fixed", async () => {
    const { el, type, submit, log } = await render(
      `<section uioContact title="T" submitLabel="Send" [fields]="v.fields()" [messages]="v.messages()"
         (contactSubmit)="log.push($event)"></section>`,
      { fields: FIELDS, messages: undefined },
    );
    await type(el(control("email")), "not an address");
    await submit(el("form"));
    expect(log).toEqual([]);
    expect(fieldError(el, "name")).toBe("This field is required.");
    expect(fieldError(el, "email")).toBe("Enter a valid email address.");
    expect(fieldError(el, "message")).toBe("This field is required.");
    expect(el(control("name")).getAttribute("aria-invalid")).toBe("true");
    expect(document.activeElement).toBe(el(control("name")));
    await type(el(control("name")), "Vinny");
    expect(el(`[data-contact-field="name"] .field-error`)).toBeNull();
    expect(fieldError(el, "email")).toBe("Enter a valid email address.");
  });

  it("uses the caller's messages and the caller's errors, until the field changes", async () => {
    const { el, type, submit, set } = await render(
      `<section uioContact title="T" submitLabel="Send" [fields]="v.fields()" [messages]="v.messages()"
         [errors]="v.errors()"></section>`,
      {
        fields: FIELDS,
        messages: { required: "Fill this in." },
        errors: { email: "Already registered." },
      },
    );
    expect(fieldError(el, "email")).toBe("Already registered.");
    await submit(el("form"));
    expect(fieldError(el, "name")).toBe("Fill this in.");
    await type(el(control("email")), "vinny@example.com");
    expect(el(`[data-contact-field="email"] .field-error`)).toBeNull();
    // A new answer from the caller shows again.
    await set("errors", { email: "Still registered." });
    expect(fieldError(el, "email")).toBe("Still registered.");
  });

  it("submits trimmed values with the time it took, and says when the trap was filled", async () => {
    const { el, type, submit, log } = await render(
      `<section uioContact title="T" submitLabel="Send" honeypot="website" [fields]="v.fields()"
         (contactSubmit)="log.push($event)"></section>`,
      {
        fields: [
          { name: "name", label: "Name", required: true, defaultValue: "  Vinny Rossi " },
          { name: "email", label: "Email", type: "email" },
          { name: "message", label: "Message", type: "textarea", defaultValue: "Hello" },
        ],
      },
    );
    expect((el(control("name")) as HTMLInputElement).value).toBe("  Vinny Rossi ");
    expect((el(control("message")) as HTMLTextAreaElement).value).toBe("Hello");
    const trap = el(".block-contact__trap input") as HTMLInputElement;
    expect(trap.getAttribute("name")).toBe("website");
    expect(trap.getAttribute("tabindex")).toBe("-1");
    expect(el(".block-contact__trap").getAttribute("aria-hidden")).toBe("true");
    await type(el(control("message")), "Hello there");
    await submit(el("form"));
    expect(log).toHaveLength(1);
    const first = log[0] as { values: unknown; trapped: boolean; elapsedMs: number };
    expect(first.values).toEqual({ name: "Vinny Rossi", email: "", message: "Hello there" });
    expect(first.trapped).toBe(false);
    // The clock starts when the block is on the page.
    expect(first.elapsedMs).toBeGreaterThanOrEqual(0);
    expect(Number.isInteger(first.elapsedMs)).toBe(true);
    trap.value = "spam";
    await submit(el("form"));
    expect((log[1] as { trapped: boolean }).trapped).toBe(true);
  });

  it("asks the topic first, and submits it under the topics' name", async () => {
    const { el, all, click, submit, type, log } = await render(
      `<section uioContact title="T" submitLabel="Send" [fields]="v.fields()" [topics]="v.topics()"
         defaultTopic="support" (topicChange)="log.push($event)" (contactSubmit)="log.push($event)"></section>`,
      { fields: FIELDS, topics: TOPICS },
    );
    expect(el(".block-contact__topics [role='radiogroup']").getAttribute("aria-label")).toBe(
      "What is this about?",
    );
    expect(chosenTopic(all)).toBe(1);
    await click(all(".block-contact__topics input")[0]!);
    expect(log).toEqual(["sales"]);
    expect(chosenTopic(all)).toBe(0);
    expect(all(".block-contact__field")).toHaveLength(3);
    await type(el(control("name")), "Vinny");
    await type(el(control("email")), "vinny@example.com");
    await type(el(control("message")), "Hi");
    await submit(el("form"));
    expect((log[1] as { values: unknown }).values).toEqual({
      name: "Vinny",
      email: "vinny@example.com",
      message: "Hi",
      topic: "sales",
    });
  });

  it("leaves a bound topic to its caller", async () => {
    const { all, click, set, log } = await render(
      `<section uioContact title="T" submitLabel="Send" [fields]="v.fields()" [topics]="v.topics()"
         [topic]="v.topic()" (topicChange)="log.push($event)"></section>`,
      { fields: FIELDS, topics: TOPICS, topic: "sales" },
    );
    expect(chosenTopic(all)).toBe(0);
    await click(all(".block-contact__topics input")[1]!);
    expect(log).toEqual(["support"]);
    expect(chosenTopic(all)).toBe(0);
    expect(checkedStates(all)).toEqual(["checked", "unchecked"]);
    await set("topic", "support");
    expect(chosenTopic(all)).toBe(1);
    // A topic the list lacks falls back to the first.
    await set("topic", "billing");
    expect(chosenTopic(all)).toBe(0);
  });

  it("locks the form while submitting, and swallows a second submit", async () => {
    const { el, all, submit, log } = await render(
      `<section uioContact title="T" submitLabel="Send" status="submitting" [fields]="v.fields()"
         [topics]="v.topics()" (contactSubmit)="log.push($event)"></section>`,
      {
        fields: [{ name: "name", label: "Name", defaultValue: "Vinny" }],
        topics: TOPICS,
      },
    );
    expect((el(control("name")) as HTMLInputElement).disabled).toBe(true);
    expect(el(".block-contact__submit button").getAttribute("aria-busy")).toBe("true");
    expect(
      (all(".block-contact__topics input") as HTMLInputElement[]).every((i) => i.disabled),
    ).toBe(true);
    await submit(el("form"));
    expect(log).toEqual([]);
  });

  it("says a success, empties the form and focuses the message; says an error and keeps the values", async () => {
    const { el, type, set } = await render(
      `<section uioContact title="T" submitLabel="Send" [status]="v.status()" successTitle="Message sent"
         errorTitle="Not sent" honeypot="website" [fields]="v.fields()">
        <span uioContactSuccessMessage>We will reply soon.</span>
        @if (v.words()) { <span uioContactErrorMessage>Try again.</span> }
      </section>`,
      { fields: FIELDS, status: "idle", words: true },
    );
    await type(el(control("name")), "Vinny");
    await type(el(control("message")), "Hi");
    expect(el(".block-contact__alert")).toBeNull();

    await set("status", "error");
    const failed = el(".block-contact__alert");
    expect(failed.hasAttribute("role")).toBe(false);
    expect(failed.querySelector(".alert")?.classList).toContain("alert--error");
    expect(text(failed.querySelector(".alert__title"))).toBe("Not sent");
    expect(text(failed.querySelector(".alert__message"))).toBe("Try again.");
    expect((el(control("name")) as HTMLInputElement).value).toBe("Vinny");
    await set("words", false);
    expect(text(el(".block-contact__alert .alert__message"))).toBe("");

    await set("status", "success");
    const sent = el(".block-contact__alert");
    expect(sent.getAttribute("role")).toBe("status");
    expect(sent.getAttribute("tabindex")).toBe("-1");
    expect(sent.querySelector(".alert")?.classList).toContain("alert--success");
    expect(text(sent.querySelector(".alert__title"))).toBe("Message sent");
    expect(text(sent.querySelector(".alert__message"))).toBe("We will reply soon.");
    expect((el(control("name")) as HTMLInputElement).value).toBe("");
    expect((el(control("message")) as HTMLTextAreaElement).value).toBe("");
    expect(document.activeElement).toBe(sent);

    await set("status", "idle");
    expect(el(".block-contact__alert")).toBeNull();
  });

  it("shows no alert for a result with neither a title nor words", async () => {
    const { el } = await render(
      `<section uioContact title="T" submitLabel="Send" status="success" [fields]="v.fields()"></section>`,
      { fields: FIELDS },
    );
    expect(el(".block-contact__alert")).toBeNull();
  });

  it("drops aria-labelledby for aria-label", async () => {
    const { el } = await render(
      `<section uioContact title="T" aria-label="Contact" [fields]="v.fields()"></section>`,
      { fields: FIELDS },
    );
    expect(el("section").hasAttribute("aria-labelledby")).toBe(false);
    expect(el("section").getAttribute("aria-label")).toBe("Contact");
  });
});

// ── ContactDialog ───────────────────────────────────────────────────────────

const DIALOG = ".block-contact-dialog";

describe("UioContactDialog", () => {
  it("renders no form until it opens, from the library's own trigger", async () => {
    const { el, click, settle } = await render(
      `<button uioButton [uioContactDialogTrigger]="contact">Contact us</button>
       <uio-contact-dialog #contact="uioContactDialog" title="Talk to the team"
         description="We reply in a day." submitLabel="Send" [fields]="v.fields()">
         <span uioContactNote>We never share it.</span>
       </uio-contact-dialog>`,
      { fields: FIELDS },
    );
    expect(el("form")).toBeNull();
    const trigger = el("button");
    expect(trigger.getAttribute("aria-haspopup")).toBe("dialog");
    expect(trigger.getAttribute("aria-expanded")).toBe("false");
    await click(trigger);
    await settle();
    const popup = el(DIALOG);
    expect(popup.getAttribute("role")).toBe("dialog");
    expect(popup.getAttribute("data-state")).toBe("open");
    expect(trigger.getAttribute("aria-expanded")).toBe("true");
    expect(text(popup.querySelector(".dialog__title"))).toBe("Talk to the team");
    expect(popup.querySelector(".dialog__title")?.tagName).toBe("H2");
    expect(text(popup.querySelector(".dialog__description"))).toBe("We reply in a day.");
    expect(popup.querySelector("form.block-contact__form")).not.toBeNull();
    expect(text(popup.querySelector(".block-contact__note"))).toBe("We never share it.");
    expect(popup.querySelectorAll(".block-contact__field")).toHaveLength(3);
    await click(popup.querySelector<HTMLElement>('[data-part="close-trigger"]')!);
    await settle();
    expect(el("form")).toBeNull();
  });

  it("follows [(open)], takes a class for the popup, and submits as Contact does", async () => {
    const { el, set, type, submit, log, v, click, settle } = await render(
      `<uio-contact-dialog [(open)]="v.open" contentClass="mine" title="T" submitLabel="Send"
         [fields]="v.fields()" (contactSubmit)="log.push($event)"></uio-contact-dialog>`,
      { fields: [{ name: "name", label: "Name", required: true }], open: false },
    );
    expect(el("form")).toBeNull();
    await set("open", true);
    await settle();
    expectHasClasses(el(DIALOG), "block-contact-dialog mine");
    expect(el(`${DIALOG} .dialog__description`)).toBeNull();
    await submit(el("form"));
    expect(log).toEqual([]);
    expect(text(el(".field-error"))).toBe("This field is required.");
    await type(el(control("name")), "Vinny");
    await submit(el("form"));
    expect((log[0] as { values: unknown }).values).toEqual({ name: "Vinny" });
    await click(el(`${DIALOG} [data-part="close-trigger"]`));
    await settle();
    expect(v["open"]!()).toBe(false);
  });

  it("starts open with defaultOpen", async () => {
    const { el, settle } = await render(
      `<uio-contact-dialog [defaultOpen]="true" title="T" submitLabel="Send" [fields]="v.fields()"></uio-contact-dialog>`,
      { fields: FIELDS },
    );
    await settle();
    expect(el(`${DIALOG} form`)).not.toBeNull();
  });
});
