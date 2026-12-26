import {
  Component,
  Directive,
  Injector,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  viewChild,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import {
  UioAvatar,
  UioAvatarLabel,
  UioCard,
  UioSectionHeaderActions,
  UioTooltip,
} from "@ui-organized/angular";
import {
  blockGridStyles,
  blockTeamStyles,
  cx,
  teamColumns,
  teamMemberKey,
  teamWallLink,
  type BlockAlign,
  type BlockTeamColumns,
  type BlockTeamVariant,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
  type BlockLinkKeeper,
} from "./block-link";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, TeamMember, TeamMemberLink } from "./types";

/** Team's actions: buttons or links beside the heading. */
@Directive({ selector: "[uioTeamActions]", standalone: true })
export class UioTeamActions {}

/**
 * A last cell after the people, such as a line on open roles and a link to
 * them, laid out to match the variant: in a Card for `cards`, a row for `list`.
 */
@Directive({ selector: "[uioTeamInvite]", standalone: true })
export class UioTeamInvite {}

/** A member, with what the template needs worked out once. */
interface MemberEntry {
  key: string;
  member: TeamMember;
  /** The member's links, for `cards` and `list`: an icon alone, or a text link. */
  links: (BlockLinkEntry & { key: string })[];
  /** A `wall` avatar's link: the member's first, when it goes somewhere. */
  wall: BlockLinkEntry | undefined;
}

/**
 * A heading over the people behind a product: a grid of faces, cards with a
 * bio and links, a row each, or a wall of avatars.
 *
 * The people are a list, so a screen reader hears how many there are. An
 * avatar is hidden beside the name it repeats; in a wall, where there is no
 * name to read, each avatar is named for its person in a Tooltip and by its
 * accessible name, and is a link when their first link has an `href`. An icon
 * link is named by its label. The title names the section, unless
 * `aria-label` or `aria-labelledby` on the host does.
 *
 * Member links render as links: give the block an `ng-template[uioBlockLink]`
 * to render them as router links. A wall's avatar rendered that way has no
 * Tooltip unless the template's element takes one itself
 * (`[uioTooltip]="link.label" [triggerClass]="false"`), since a Tooltip is a
 * directive on its trigger.
 *
 * ```html
 * <section uioTeam title="The people behind it" [members]="people">
 *   <p uioTeamInvite>We're hiring. <a href="/careers">See open roles</a></p>
 * </section>
 * ```
 */
@Component({
  selector: "[uioTeam]",
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
  },
  standalone: true,
  imports: [
    BlockHeading,
    NgTemplateOutlet,
    UioAvatar,
    UioAvatarLabel,
    UioBlockLinkButton,
    UioCard,
    UioSectionHeaderActions,
    UioTooltip,
  ],
  template: `
    <div [class]="innerClass()">
      <div class="block-team__layout">
        @if (title() != null) {
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="align()"
            [title]="title()!"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions><ng-content select="[uioTeamActions]" /></div>
            }
          </div>
        }
        <ul [class]="listClass()">
          @for (entry of entries(); track entry.key) {
            <li class="block-team__item">
              @switch (variant()) {
                @case ("cards") {
                  <div uioCard [padding]="'none'" class="block-team__card">
                    <div class="block-team__body">
                      <ng-container
                        [ngTemplateOutlet]="avatar"
                        [ngTemplateOutletContext]="{ $implicit: entry.member }"
                      />
                      <ng-container
                        [ngTemplateOutlet]="text"
                        [ngTemplateOutletContext]="{ $implicit: entry.member }"
                      />
                      <ng-container
                        [ngTemplateOutlet]="more"
                        [ngTemplateOutletContext]="{ $implicit: entry }"
                      />
                    </div>
                  </div>
                }
                @case ("list") {
                  <div
                    uioAvatarLabel
                    class="block-team__person"
                    [size]="'lg'"
                    [name]="entry.member.name"
                    [description]="entry.member.role"
                    [src]="entry.member.avatar"
                  ></div>
                  <ng-container
                    [ngTemplateOutlet]="more"
                    [ngTemplateOutletContext]="{ $implicit: entry }"
                  />
                }
                @case ("wall") {
                  @if (entry.wall; as link) {
                    <ng-container
                      [ngTemplateOutlet]="linkTemplate() ?? wallLink"
                      [ngTemplateOutletContext]="{ $implicit: link.link }"
                      [ngTemplateOutletInjector]="link.injector"
                    />
                  } @else {
                    <div
                      class="block-team__wall-avatar"
                      role="img"
                      [attr.aria-label]="entry.member.name"
                      [uioTooltip]="entry.member.name"
                      [triggerClass]="false"
                    >
                      <ng-container
                        [ngTemplateOutlet]="avatar"
                        [ngTemplateOutletContext]="{ $implicit: entry.member }"
                      />
                    </div>
                  }
                }
                @default {
                  <ng-container
                    [ngTemplateOutlet]="avatar"
                    [ngTemplateOutletContext]="{ $implicit: entry.member }"
                  />
                  <ng-container
                    [ngTemplateOutlet]="text"
                    [ngTemplateOutletContext]="{ $implicit: entry.member }"
                  />
                }
              }
            </li>
          }
          @if (invite()) {
            <li class="block-team__item block-team__item--invite">
              @if (variant() === "cards") {
                <div uioCard [padding]="'none'" class="block-team__card">
                  <ng-container [ngTemplateOutlet]="inviteSlot" />
                </div>
              } @else {
                <ng-container [ngTemplateOutlet]="inviteSlot" />
              }
            </li>
          }
        </ul>
      </div>
    </div>

    <!-- The invite sits in one of two places, and an ng-content fills only one. -->
    <ng-template #inviteSlot>
      <div class="block-team__invite"><ng-content select="[uioTeamInvite]" /></div>
    </ng-template>

    <!-- A member's avatar. Hidden from a screen reader: their name is beside it, or names it. -->
    <ng-template #avatar let-member>
      <div
        uioAvatar
        class="block-team__avatar"
        aria-hidden="true"
        [size]="'xl'"
        [name]="member.name"
        [src]="member.avatar"
        [alt]="''"
      ></div>
    </ng-template>

    <!-- The name and the role, stacked. -->
    <ng-template #text let-member>
      <div class="block-team__text">
        <p class="block-team__name text-strong-body-large">{{ member.name }}</p>
        @if (member.role != null) {
          <p class="block-team__role text-default-body-medium">{{ member.role }}</p>
        }
      </div>
    </ng-template>

    <!-- The bio, then the links: an icon alone, named by its label, or a text link. -->
    <ng-template #more let-entry>
      @if (entry.member.bio != null) {
        <p class="block-team__bio text-default-body-medium">{{ entry.member.bio }}</p>
      }
      @if (entry.links.length > 0) {
        <ul class="block-team__links">
          @for (link of entry.links; track link.key) {
            <li>
              <ng-container
                [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
                [ngTemplateOutletContext]="{ $implicit: link.link }"
                [ngTemplateOutletInjector]="link.injector"
              />
            </li>
          }
        </ul>
      }
    </ng-template>

    <ng-template #defaultLink let-link>
      @if (link.href !== undefined) {
        <a uioBlockLinkButton [href]="link.href"></a>
      } @else {
        <button uioBlockLinkButton></button>
      }
    </ng-template>

    <!-- A wall's link: the avatar, named in a Tooltip and by the link's own name. -->
    <ng-template #wallLink let-link>
      <a uioBlockLinkButton [href]="link.href" [uioTooltip]="link.label" [triggerClass]="false"></a>
    </ng-template>
  `,
})
export class UioTeam extends TitledBlockSection {
  /** The section's title, an `<h2>` unless `headingLevel` says otherwise. Without one there's no heading. */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The people, in reading order. */
  readonly members = input<readonly TeamMember[]>([]);
  /**
   * `grid` sets a large avatar over each name and role. `cards` puts each
   * person in a Card with their bio and links. `list` gives each a row: who
   * they are, their bio, then their links. `wall` packs the avatars alone,
   * each named in a Tooltip, for a group too big to introduce one by one.
   * Defaults to `grid`.
   */
  readonly variant = input<BlockTeamVariant>("grid");
  /**
   * Whether the heading, and a wall's avatars, centre or start at the edge. A
   * grid's people are always centred in their cells, and cards and rows always
   * start at the edge. Defaults to `center`.
   */
  readonly align = input<BlockAlign>("center");
  /**
   * `grid` and `cards` only: the columns at the widest. A grid goes two across
   * at first, three from sm and these from md; cards step as Grid does.
   * Defaults to 4, or 3 for `cards`.
   */
  readonly columns = input<BlockTeamColumns | undefined>(undefined);

  protected readonly actions = contentChild(UioTeamActions);
  protected readonly invite = contentChild(UioTeamInvite);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);
  private readonly avatarTemplate = viewChild.required<TemplateRef<unknown>>("avatar");

  private readonly injector = inject(Injector);

  protected readonly listClass = computed(() => {
    const variant = this.variant();
    const gridded = variant === "grid" || variant === "cards";
    return cx(
      gridded &&
        blockGridStyles({
          columns: teamColumns(variant, this.columns()),
          gap: variant === "grid" ? "lg" : "md",
        }),
      "block-team__list",
    );
  });

  /** Each member, its links kept by the member's key and each link's, as they are tracked. */
  protected readonly entries = blockLinkList<MemberEntry[]>(this.injector, (entry) => {
    const variant = this.variant();
    return this.members().map((member) => {
      const listed = variant === "cards" || variant === "list";
      const first = variant === "wall" ? teamWallLink(member.links) : undefined;
      const key = teamMemberKey(member);
      return {
        key,
        member,
        links: listed
          ? (member.links ?? []).map((link, index) => memberLink(entry, key, link, index))
          : [],
        // The link holds the avatar, so the member's name is its label and its name.
        wall: first
          ? entry(
              [key, "wall"],
              { ...first, label: member.name },
              {
                className: "block-team__wall-link",
                ariaLabel: member.name,
                content: () => ({
                  template: this.avatarTemplate(),
                  context: { $implicit: member },
                }),
              },
            )
          : undefined,
      };
    });
  });

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockTeamStyles({ variant: this.variant(), align: this.align() });
  }
}

/** One of a member's links: the icon alone, named by its label, or the label as a text link. */
function memberLink(
  entry: BlockLinkKeeper,
  member: string,
  link: TeamMemberLink,
  index: number,
): BlockLinkEntry & { key: string } {
  const key = link.id ?? link.label ?? String(index);
  const kept =
    link.icon != null
      ? entry([member, "link", key], link, {
          intent: "ghost",
          size: "sm",
          icon: link.icon,
          ariaLabel: link.label,
        })
      : entry([member, "link", key], link);
  return { ...kept, key };
}
