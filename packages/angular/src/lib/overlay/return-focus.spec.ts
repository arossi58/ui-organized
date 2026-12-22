import { Component, ViewChild, provideZonelessChangeDetection } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { UioAlertDialog } from "../alert-dialog/alert-dialog.js";
import { UioDialog } from "../dialog/dialog.js";
import { UioDrawer } from "../drawer/drawer.js";
import { UioMenu, UioMenuItem, UioMenuTrigger } from "../menu/menu.js";
import { UioSheet } from "../sheet/sheet.js";

/**
 * Where focus goes when a dialog the page opened closes (#327).
 *
 * Only a trigger part ever told a dialog where it came from, so one opened by
 * the page through `[open]` (a toolbar button, a menu item, a shortcut) handed
 * focus to nothing on close and the user was left on `<body>`. zag returns it to
 * the trigger and, without one, to whatever had focus when the dialog opened.
 *
 * `show()` and `hide()` are the same path `[open]` takes: each sets the model,
 * and the effect that watches it opens or closes the surface. The menu's
 * `select` is subscribed on the instance, as `menu.spec.ts` explains.
 */
@Component({
  standalone: true,
  imports: [UioDialog, UioAlertDialog, UioSheet, UioDrawer, UioMenu, UioMenuTrigger, UioMenuItem],
  template: `
    <button id="page">Rename</button>
    <uio-dialog #dialog="uioDialog"><button>Inside</button></uio-dialog>
    <uio-alert-dialog #alert="uioAlertDialog"><button>Inside</button></uio-alert-dialog>
    <uio-sheet #sheet="uioSheet"><button>Inside</button></uio-sheet>
    <uio-drawer #drawer="uioDrawer"><button>Inside</button></uio-drawer>
    <button uioMenuTrigger [menu]="menu">Actions</button>
    <uio-menu #menu="uioMenu"><div uioMenuItem>Rename</div></uio-menu>
  `,
})
class Host {
  @ViewChild("dialog", { static: true }) dialog!: UioDialog;
  @ViewChild("alert", { static: true }) alert!: UioAlertDialog;
  @ViewChild("sheet", { static: true }) sheet!: UioSheet;
  @ViewChild("drawer", { static: true }) drawer!: UioDrawer;
  @ViewChild("menu", { static: true }) menu!: UioMenu;
}

type Surface = { show(): void; hide(): void };

describe("a dialog the page opened gives focus back", () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
  });
  afterEach(() => {
    fixture.destroy();
    TestBed.resetTestingModule();
  });

  const byId = (id: string) => fixture.nativeElement.querySelector(`#${id}`) as HTMLButtonElement;

  it.each(["dialog", "alert", "sheet", "drawer"] as const)("%s", (name) => {
    const surface = fixture.componentInstance[name] as Surface;
    const page = byId("page");
    page.focus();
    surface.show();
    fixture.detectChanges();
    expect(document.activeElement).not.toBe(page);

    surface.hide();
    fixture.detectChanges();
    expect(document.activeElement).toBe(page);
  });

  it("and forgets it, so a later open by nothing in particular does not reuse it", () => {
    const { dialog } = fixture.componentInstance;
    byId("page").focus();
    dialog.show();
    dialog.hide();
    fixture.detectChanges();

    (document.activeElement as HTMLElement).blur();
    dialog.show();
    dialog.hide();
    fixture.detectChanges();
    // Nothing had focus at the second open, so there is nothing to go back to.
    // (A browser then drops focus to `<body>` as the surface hides; jsdom
    // leaves it where it was, so only the half that matters is asserted.)
    expect(document.activeElement).not.toBe(byId("page"));
  });
});

describe("a menu item that opens a dialog", () => {
  let fixture: ReturnType<typeof TestBed.createComponent<Host>>;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
  });
  afterEach(() => {
    fixture.destroy();
    TestBed.resetTestingModule();
  });

  const choose = () => {
    // By attribute: the trigger's own `id` binding replaces any written here.
    const trigger = fixture.nativeElement.querySelector(
      "button[uioMenuTrigger]",
    ) as HTMLButtonElement;
    trigger.focus();
    trigger.click();
    fixture.detectChanges();
    const item = document.querySelector<HTMLElement>('.cdk-overlay-container [data-part="item"]')!;
    item.click();
    fixture.detectChanges();
    return trigger;
  };

  it("hands focus to the menu's trigger, which the dialog then returns to", () => {
    const { dialog, menu } = fixture.componentInstance;
    // Synchronously, inside the handler: the hardest order, since the menu
    // item still had focus when the select was reported.
    const sub = menu.select.subscribe(() => dialog.show());
    const trigger = choose();
    sub.unsubscribe();

    // The menu closing after the handler did not pull focus out of the dialog.
    const inside = document.activeElement as HTMLElement;
    expect(inside.closest('[data-scope="dialog"][data-part="content"]')).not.toBeNull();

    dialog.hide();
    fixture.detectChanges();
    expect(document.activeElement).toBe(trigger);
  });

  it("does the same when the dialog opens on a later tick", async () => {
    const { dialog, menu } = fixture.componentInstance;
    const sub = menu.select.subscribe(() => queueMicrotask(() => dialog.show()));
    const trigger = choose();
    sub.unsubscribe();
    await Promise.resolve();
    fixture.detectChanges();

    dialog.hide();
    fixture.detectChanges();
    expect(document.activeElement).toBe(trigger);
  });
});
