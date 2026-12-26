import {
  Component,
  Directive,
  Injector,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
} from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { UioSectionHeaderActions, UioTag, internalGlyph as glyph } from "@ui-organized/angular";
import {
  CHANGELOG_CHANGE_LABELS,
  CHANGELOG_CHANGE_VARIANTS,
  blockChangelogStyles,
  changelogReleaseId,
  groupChangelogChanges,
  type BlockAlign,
  type BlockChangelogChangeType,
  type BlockChangelogVariant,
} from "@ui-organized/blocks-core";
import { BlockHeading } from "./block-heading";
import {
  UioBlockLink,
  UioBlockLinkButton,
  blockLinkList,
  type BlockLinkEntry,
} from "./block-link";
import { TitledBlockSection } from "./block-section";
import type {
  BlockHeadingLevel,
  ChangelogChange,
  ChangelogItemContext,
  ChangelogRelease,
} from "./types";

/** Changelog's actions: buttons or links beside the heading, such as an RSS link. */
@Directive({ selector: "[uioChangelogActions]", standalone: true })
export class UioChangelogActions {}

/** Under the releases, such as a Pagination or a link to older ones. */
@Directive({ selector: "[uioChangelogFooter]", standalone: true })
export class UioChangelogFooter {}

/**
 * A release's longer prose, drawn from the release's `content` under its
 * summary: an `ng-template` given the release as `let-item` and its place as
 * `let-index="index"`. Only releases with `content` render it. The block
 * styles nothing inside it: use a Prose block for running text.
 *
 * ```html
 * <ng-template uioChangelogItemContent let-item>
 *   <div uioProse [innerHTML]="item.content"></div>
 * </ng-template>
 * ```
 */
@Directive({ selector: "ng-template[uioChangelogItemContent]", standalone: true })
export class UioChangelogItemContent {
  readonly template = inject<TemplateRef<ChangelogItemContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: UioChangelogItemContent,
    context: unknown,
  ): context is ChangelogItemContext {
    return true;
  }
}

/** The change link's icon, which the stylesheet turns to point up and out. */
const arrow = glyph("arrow-up");

type TagVariant = (typeof CHANGELOG_CHANGE_VARIANTS)[BlockChangelogChangeType];

/** A kind of change as its Tag draws it: the colour, and the block's word for it. */
interface KindEntry {
  variant: TagVariant;
  label: string;
}

/** One line of a release, with its link when it has an `href`. */
interface ChangeEntry {
  change: ChangelogChange;
  /** A flat list's Tag: the change's own kind. */
  kind: KindEntry | undefined;
  link: BlockLinkEntry | undefined;
}

/** A release, with what its template needs worked out once. */
interface ReleaseEntry {
  /** The release's key, its element's id and its anchor's target. */
  id: string;
  release: ChangelogRelease;
  content: ChangelogItemContext;
  /** The changes in the order given, for a flat list. */
  changes: ChangeEntry[];
  /** The changes gathered by kind. */
  groups: { key: string; kind: KindEntry | undefined; changes: ChangeEntry[] }[];
}

/**
 * A heading over a product's releases, newest first: each an article with its
 * version, date, a headline and what changed.
 *
 * Each release takes its `id` (or its version) as its element's id, and its
 * version is a heading holding a link to that anchor, so `/changelog#6.4.0`
 * lands on it and a reader can copy the link. The date is a `<time>`. A
 * release's changes are gathered by kind under a Tag each, or kept in the
 * order given with a Tag a line. The block sorts, dates and fetches nothing.
 * A change's link is an icon named by `changeLinkLabel` and the change's text:
 * give the block an `ng-template[uioBlockLink]` to render those as router
 * links. The title names the section, unless `aria-label` or
 * `aria-labelledby` on the host does.
 *
 * ```html
 * <section uioChangelog title="Changelog" [releases]="releases"></section>
 * ```
 */
@Component({
  selector: "[uioChangelog]",
  host: {
    // `align` is an input; left as an attribute it right-aligns a div's text (#293).
    "[attr.align]": "null",
  },
  standalone: true,
  imports: [BlockHeading, NgTemplateOutlet, UioBlockLinkButton, UioSectionHeaderActions, UioTag],
  template: `
    <div [class]="innerClass()">
      <div class="block-changelog__layout">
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
              <div uioSectionHeaderActions><ng-content select="[uioChangelogActions]" /></div>
            }
          </div>
        }
        <ol class="block-changelog__list">
          @for (entry of entries(); track entry.id) {
            <li class="block-changelog__item">
              <article class="block-changelog__release" [attr.id]="entry.id">
                <div class="block-changelog__meta">
                  @switch (versionLevel()) {
                    @case (1) {
                      <h1 class="block-changelog__version text-strong-heading-small">
                        <a class="block-changelog__anchor" [attr.href]="'#' + entry.id">{{
                          entry.release.version
                        }}</a>
                      </h1>
                    }
                    @case (2) {
                      <h2 class="block-changelog__version text-strong-heading-small">
                        <a class="block-changelog__anchor" [attr.href]="'#' + entry.id">{{
                          entry.release.version
                        }}</a>
                      </h2>
                    }
                    @case (4) {
                      <h4 class="block-changelog__version text-strong-heading-small">
                        <a class="block-changelog__anchor" [attr.href]="'#' + entry.id">{{
                          entry.release.version
                        }}</a>
                      </h4>
                    }
                    @case (5) {
                      <h5 class="block-changelog__version text-strong-heading-small">
                        <a class="block-changelog__anchor" [attr.href]="'#' + entry.id">{{
                          entry.release.version
                        }}</a>
                      </h5>
                    }
                    @case (6) {
                      <h6 class="block-changelog__version text-strong-heading-small">
                        <a class="block-changelog__anchor" [attr.href]="'#' + entry.id">{{
                          entry.release.version
                        }}</a>
                      </h6>
                    }
                    @default {
                      <h3 class="block-changelog__version text-strong-heading-small">
                        <a class="block-changelog__anchor" [attr.href]="'#' + entry.id">{{
                          entry.release.version
                        }}</a>
                      </h3>
                    }
                  }
                  @if (entry.release.badge != null) {
                    <span
                      uioTag
                      class="block-changelog__badge"
                      [variant]="'brand'"
                      [appearance]="'subtle'"
                      [size]="'sm'"
                      >{{ entry.release.badge }}</span
                    >
                  }
                  @if (entry.release.date != null) {
                    <time
                      class="block-changelog__date text-default-body-small"
                      [attr.datetime]="entry.release.dateTime ?? null"
                      >{{ entry.release.date }}</time
                    >
                  }
                </div>
                <div class="block-changelog__body">
                  @if (entry.release.title != null) {
                    <p class="block-changelog__title text-strong-body-large">
                      {{ entry.release.title }}
                    </p>
                  }
                  @if (entry.release.summary != null) {
                    <p class="block-changelog__summary text-default-body-medium">
                      {{ entry.release.summary }}
                    </p>
                  }
                  @if (entry.release.content != null && itemContent(); as own) {
                    <div class="block-changelog__content">
                      <ng-container
                        [ngTemplateOutlet]="own.template"
                        [ngTemplateOutletContext]="entry.content"
                      />
                    </div>
                  }
                  @if (entry.changes.length > 0) {
                    @if (groupChanges()) {
                      <ul class="block-changelog__groups">
                        @for (group of entry.groups; track group.key) {
                          <li class="block-changelog__group">
                            <ng-container
                              [ngTemplateOutlet]="kindTag"
                              [ngTemplateOutletContext]="{ $implicit: group.kind }"
                            />
                            <ul class="block-changelog__changes text-default-body-medium">
                              @for (line of group.changes; track $index) {
                                <li class="block-changelog__change">
                                  <ng-container
                                    [ngTemplateOutlet]="changeLine"
                                    [ngTemplateOutletContext]="{ $implicit: line }"
                                  />
                                </li>
                              }
                            </ul>
                          </li>
                        }
                      </ul>
                    } @else {
                      <ul
                        class="block-changelog__changes block-changelog__changes--flat text-default-body-medium"
                      >
                        @for (line of entry.changes; track $index) {
                          <li class="block-changelog__change">
                            <ng-container
                              [ngTemplateOutlet]="kindTag"
                              [ngTemplateOutletContext]="{ $implicit: line.kind }"
                            />
                            <span class="block-changelog__change-main">
                              <ng-container
                                [ngTemplateOutlet]="changeLine"
                                [ngTemplateOutletContext]="{ $implicit: line }"
                              />
                            </span>
                          </li>
                        }
                      </ul>
                    }
                  }
                </div>
              </article>
            </li>
          }
        </ol>
        @if (footer()) {
          <div class="block-changelog__footer"><ng-content select="[uioChangelogFooter]" /></div>
        }
      </div>
    </div>

    <!-- A kind of change, as a Tag. Nothing for a change that names none. -->
    <ng-template #kindTag let-kind>
      @if (kind) {
        <span
          uioTag
          class="block-changelog__kind"
          [variant]="kind.variant"
          [appearance]="'subtle'"
          [size]="'sm'"
          >{{ kind.label }}</span
        >
      }
    </ng-template>

    <!-- A change: its text, then its link, an icon named by the label and the text. -->
    <ng-template #changeLine let-line>
      <span class="block-changelog__change-text">{{ line.change.text }}</span>
      @if (line.link; as link) {
        <ng-container
          [ngTemplateOutlet]="linkTemplate() ?? defaultLink"
          [ngTemplateOutletContext]="{ $implicit: link.link }"
          [ngTemplateOutletInjector]="link.injector"
        />
      }
    </ng-template>

    <ng-template #defaultLink let-link>
      <a uioBlockLinkButton [href]="link.href"></a>
    </ng-template>
  `,
})
export class UioChangelog extends TitledBlockSection {
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and a version takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each version is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The releases, newest first. The block doesn't sort them. */
  readonly releases = input<readonly ChangelogRelease[]>([]);
  /**
   * `rail` sets each release beside a rail that holds its version and date,
   * once the section is 45rem wide. `list` sets one under another, the version
   * and date on a line. Defaults to `rail`.
   */
  readonly variant = input<BlockChangelogVariant>("rail");
  /**
   * The Tag text of each kind of change, in place of "Added", "Changed",
   * "Fixed", "Removed" and "Security". Give only the ones to change.
   */
  readonly changeLabels = input<Partial<Record<BlockChangelogChangeType, string>> | undefined>(
    undefined,
  );
  /**
   * Gather a release's changes by kind, under a Tag each. Off, they stay in
   * the order given, with a Tag a line. Defaults to true.
   */
  readonly groupChanges = input(true);
  /**
   * The start of a change link's accessible name, before the change's text.
   * Defaults to "View change".
   */
  readonly changeLinkLabel = input("View change");
  /** Whether the heading and the releases centre or start at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");

  protected readonly actions = contentChild(UioChangelogActions);
  protected readonly footer = contentChild(UioChangelogFooter);
  protected readonly itemContent = contentChild(UioChangelogItemContent);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);

  /** One level under the section's title, or the section's own level without one. */
  protected readonly versionLevel = computed(() =>
    this.title() != null ? Math.min(this.headingLevel() + 1, 6) : this.headingLevel(),
  );

  /**
   * Each release with its id, its content's context and its changes, flat and
   * by kind. A change's link is kept by its release's id and its place.
   */
  protected readonly entries = blockLinkList<ReleaseEntry[]>(this.injector, (entry) => {
    const labels = this.changeLabels();
    const linkLabel = this.changeLinkLabel();
    const kind = (type: BlockChangelogChangeType | undefined): KindEntry | undefined =>
      type != null && type in CHANGELOG_CHANGE_LABELS
        ? {
            variant: CHANGELOG_CHANGE_VARIANTS[type],
            label: labels?.[type] ?? CHANGELOG_CHANGE_LABELS[type],
          }
        : undefined;
    return this.releases().map((release, index) => {
      const id = changelogReleaseId(release);
      const changes = (release.changes ?? []).map<ChangeEntry>((change, at) => ({
        change,
        kind: kind(change.type),
        link:
          change.href != null
            ? entry(
                [id, at],
                { label: "", href: change.href },
                {
                  intent: "ghost",
                  size: "sm",
                  icon: arrow,
                  className: "block-changelog__change-link",
                  ariaLabel: `${linkLabel}: ${change.text}`,
                },
              )
            : undefined,
      }));
      const lines = new Map(changes.map((line) => [line.change, line]));
      return {
        id,
        release,
        content: { $implicit: release, index },
        changes,
        groups: groupChangelogChanges(release.changes).map((group) => ({
          key: group.type ?? "",
          kind: kind(group.type),
          changes: group.changes.map((change) => lines.get(change)!),
        })),
      };
    });
  });

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockChangelogStyles({ variant: this.variant(), align: this.align() });
  }
}
