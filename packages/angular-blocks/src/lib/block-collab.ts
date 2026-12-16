import { Component, input } from "@angular/core";
import {
  UioAvatar,
  UioIcon,
  UioTag,
  type AvatarSize,
  type TagAppearance,
  type TagSize,
  type TagVariant,
} from "@ui-organized/angular";

/**
 * A person's avatar beside words that already name them (an actor's sentence,
 * a comment's author line, a conversation's title), so it is decorative: no
 * alt text, and hidden from assistive technology. Its initials come from
 * `name` when there is no photo. React's `PersonAvatar`, and every Wave 6
 * avatar.
 *
 * The library Avatar with React's props, on the caller's `div`:
 * `<div uioBlockPersonAvatar [name]="person.name" [src]="person.avatar">`. An
 * Angular component can't wrap another attribute-selected component without
 * an element of its own, so this one extends `UioAvatar` (its inputs, host
 * classes, id and image loading) and writes out the part of its template a
 * person's avatar draws: the image and the fallback, never a status or a
 * badge. The package's tests render it beside the library Avatar with the
 * same props and fail on any difference. Internal: not exported.
 */
@Component({
  selector: "div[uioBlockPersonAvatar]",
  standalone: true,
  imports: [UioIcon],
  template: `
    @if (src(); as source) {
      <img
        class="avatar__image"
        data-scope="avatar"
        data-part="image"
        [id]="partId('image')"
        [src]="source"
        [attr.alt]="alt() ?? name()"
        [attr.hidden]="loaded() ? null : ''"
        [attr.data-state]="loaded() ? 'visible' : 'hidden'"
        (load)="loaded.set(true)"
        (error)="loaded.set(false)"
      />
    }
    <span
      class="avatar__fallback"
      data-scope="avatar"
      data-part="fallback"
      [id]="partId('fallback')"
      [attr.hidden]="loaded() ? '' : null"
      [attr.data-state]="loaded() ? 'hidden' : 'visible'"
    >
      @if (name(); as person) {
        {{ toInitials(person) }}
      } @else {
        <span uioIcon [name]="glyph('user')" [size]="iconSize()"></span>
      }
    </span>
  `,
  host: { "aria-hidden": "true" },
})
export class BlockPersonAvatar extends UioAvatar {
  override readonly size = input<AvatarSize>("sm");
  override readonly alt = input<string | undefined>("");
}

/**
 * An unread count: a solid brand Tag whose number is drawn and hidden, and
 * whose words (`label`, such as "Unread: 3") are said in a visually hidden
 * span with the block's own class for it (`srClass`). Draw it only when
 * `label` is not empty: `blockUnreadLabel` is empty for nothing unread.
 * React's `UnreadCount`.
 *
 * `<span uioBlockUnreadCount class="block-x__unread" [count]="n" [label]="words"
 * [srClass]="'block-x__sr'">` (bound: a static `srClass` would stay on the
 * element as an `srclass` attribute). It extends the library Tag (its inputs and host
 * classes) with the label part of Tag's template written out, as
 * `BlockPersonAvatar` does Avatar's. Internal: not exported.
 */
@Component({
  selector: "span[uioBlockUnreadCount]",
  standalone: true,
  template: `<span class="tag__label"
    ><span aria-hidden="true">{{ count() }}</span
    ><span [class]="srClass()">{{ label() }}</span></span
  >`,
})
export class BlockUnreadCount extends UioTag {
  override readonly variant = input<TagVariant>("brand");
  override readonly appearance = input<TagAppearance | undefined>("solid");
  override readonly size = input<TagSize>("sm");
  /** The number, drawn and hidden from assistive technology. */
  readonly count = input.required<number>();
  /** The words said in its place, such as "Unread: 3". */
  readonly label = input.required<string>();
  /** The block's own visually hidden class for the words. */
  readonly srClass = input.required<string>();
}
