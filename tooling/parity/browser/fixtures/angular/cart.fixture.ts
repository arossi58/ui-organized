import { Component, signal } from "@angular/core";
import { UioButton } from "@ui-organized/angular";
import {
  UioCart,
  UioCartActions,
  UioCartEmpty,
  UioCartFooter,
  UioCartNote,
  UioCartTrigger,
  type CartLine,
  type CartLineQuantityChange,
} from "@ui-organized/angular-blocks";
import { CART_LABELS } from "@ui-organized/blocks-core";
// The remove button's glyph and the steppers resolve through the stub icon set.
import "./icons.js";
import { slotsOf } from "./block-slots.js";
import { ANGULAR_ROOT, parityProps } from "./parity-props.js";

/**
 * `slots` (`actions`, `note`, `footer`, `empty`): see block-slots.ts. Two
 * props are the fixture's (blockCart.ts): `trigger` is the text of the library
 * Button that opens a drawer, wired the way the block's trigger is, and `held`
 * plays the caller, holding `lines` and `statusLabel` and answering the two
 * outputs. `open` is bound one way where a case sets it. `aria-label` goes on
 * the host, where the block reads it.
 */
@Component({
  selector: ANGULAR_ROOT,
  standalone: true,
  imports: [
    UioButton,
    UioCart,
    UioCartActions,
    UioCartEmpty,
    UioCartFooter,
    UioCartNote,
    UioCartTrigger,
  ],
  template: `
    @if (p["trigger"] != null) {
      <button uioButton intent="secondary" [uioCartTrigger]="cart">{{ p["trigger"] }}</button>
    }
    <section
      uioCart
      #cart="uioCart"
      [attr.aria-label]="p['aria-label']"
      [variant]="p['variant'] ?? 'drawer'"
      [lines]="lines()"
      [summary]="p['summary']"
      [title]="p['title']"
      [eyebrow]="p['eyebrow']"
      [description]="p['description']"
      [headingLevel]="p['headingLevel'] ?? 2"
      [open]="p['open']"
      [defaultOpen]="p['defaultOpen'] ?? false"
      [quantityLabel]="p['quantityLabel'] ?? labels.quantity"
      [removeLabel]="p['removeLabel'] ?? labels.remove"
      [compareAtLabel]="p['compareAtLabel'] ?? labels.compareAt"
      [priceLabel]="p['priceLabel'] ?? labels.price"
      [checkoutLabel]="p['checkoutLabel']"
      [checkoutHref]="p['checkoutHref']"
      [checkingOut]="p['checkingOut'] ?? false"
      [continueLabel]="p['continueLabel']"
      [continueHref]="p['continueHref']"
      [statusLabel]="statusLabel()"
      [tone]="p['tone'] ?? 'default'"
      (lineQuantityChange)="setQuantity($event)"
      (lineRemove)="remove($event)"
    >
      @if (s["actions"] != null) {
        <div uioCartActions class="parity-slot" data-slot="actions">{{ s["actions"] }}</div>
      }
      @if (s["note"] != null) {
        <div uioCartNote class="parity-slot" data-slot="note">{{ s["note"] }}</div>
      }
      @if (s["footer"] != null) {
        <div uioCartFooter class="parity-slot" data-slot="footer">{{ s["footer"] }}</div>
      }
      @if (s["empty"] != null) {
        <div uioCartEmpty class="parity-slot" data-slot="empty">{{ s["empty"] }}</div>
      }
    </section>
  `,
})
export class CartFixture {
  protected readonly p = parityProps();
  protected readonly s = slotsOf(this.p);
  protected readonly labels = CART_LABELS;

  protected readonly lines = signal<CartLine[]>(this.p["lines"]);
  protected readonly statusLabel = signal<string | undefined>(this.p["statusLabel"]);

  protected setQuantity({ id, quantity }: CartLineQuantityChange): void {
    if (!this.p["held"]) return;
    this.lines.update((lines) =>
      lines.map((line) => (line.id === id ? { ...line, quantity } : line)),
    );
    this.statusLabel.set(`${id}: ${quantity}`);
  }

  protected remove(id: string): void {
    if (!this.p["held"]) return;
    this.lines.update((lines) => lines.filter((line) => line.id !== id));
    this.statusLabel.set(`${id} removed`);
  }
}
