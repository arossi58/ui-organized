import {
  Component,
  Directive,
  Injector,
  computed,
  contentChild,
  inject,
  input,
} from "@angular/core";
import { UioAvatarLabel, UioSectionHeaderActions } from "@ui-organized/angular";
import {
  blockBlogPostsStyles,
  blockGridStyles,
  blogPostKey,
  blogPostLayout,
  blogPostsColumns,
  cx,
  type BlockAlign,
  type BlockBlogPostsColumns,
  type BlockBlogPostsVariant,
} from "@ui-organized/blocks-core";
import { BlockEntry } from "./block-entry";
import { BlockHeading } from "./block-heading";
import { UioBlockLink, blockLinkEntries } from "./block-link";
import { TitledBlockSection } from "./block-section";
import type { BlockHeadingLevel, BlogPost } from "./types";

/** BlogPosts' actions: buttons or links beside the heading. */
@Directive({ selector: "[uioBlogPostsActions]", standalone: true })
export class UioBlogPostsActions {}

/** Shown in place of the list when `posts` is empty, such as a line and a link. */
@Directive({ selector: "[uioBlogPostsNoPosts]", standalone: true })
export class UioBlogPostsNoPosts {}

/** Under the list, such as a Pagination or a "Load more" button. */
@Directive({ selector: "[uioBlogPostsFooter]", standalone: true })
export class UioBlogPostsFooter {}

/**
 * A heading over a list of posts: equal cards, a row each, or the first post
 * large over the rest.
 *
 * The posts are a list, so a screen reader hears how many there are, and each
 * is an article whose title is a heading one level below the section's. A post
 * with an `href` is one link, its title, stretched over the whole card: give
 * the block an `ng-template[uioBlockLink]` to render those as router links.
 * The block shows the posts it is given: it doesn't fetch, sort, page or
 * filter them. The title names the section, unless `aria-label` or
 * `aria-labelledby` on the host does.
 *
 * ```html
 * <section uioBlogPosts title="From the blog" [posts]="posts"></section>
 * ```
 */
@Component({
  selector: "[uioBlogPosts]",
  standalone: true,
  imports: [BlockEntry, BlockHeading, UioAvatarLabel, UioSectionHeaderActions],
  template: `
    <div [class]="innerClass()">
      <div class="block-blog-posts__layout">
        @if (title() != null) {
          <div
            uioBlockHeading
            [size]="'lg'"
            [align]="align()"
            [eyebrow]="eyebrow()"
            [title]="title()!"
            [description]="description()"
            [headingLevel]="headingLevel()"
            [titleId]="titleId"
          >
            @if (actions()) {
              <div uioSectionHeaderActions><ng-content select="[uioBlogPostsActions]" /></div>
            }
          </div>
        }
        @if (entries().length > 0) {
          <ul [class]="listClass()">
            @for (entry of entries(); track entry.key) {
              <li
                [class]="
                  entry.layout === 'feature'
                    ? 'block-blog-posts__item block-blog-posts__item--featured'
                    : 'block-blog-posts__item'
                "
              >
                <article
                  uioBlockEntry
                  [layout]="entry.layout"
                  [level]="postLevel()"
                  [image]="entry.post.image"
                  [tags]="entry.post.tags"
                  [tagsFirst]="true"
                  [title]="entry.post.title"
                  [text]="entry.post.excerpt"
                  [link]="entry.link"
                  [linkTemplate]="linkTemplate()"
                >
                  <!-- The byline: who wrote it, then when, then a short fact. -->
                  @if (
                    entry.post.author != null ||
                    entry.post.date != null ||
                    entry.post.detail != null
                  ) {
                    <div class="block-entry__meta">
                      @if (entry.post.author; as author) {
                        <div
                          uioAvatarLabel
                          class="block-entry__author"
                          [size]="'sm'"
                          [name]="author.name"
                          [description]="author.description"
                          [src]="author.avatar"
                        ></div>
                      }
                      @if (entry.post.date != null || entry.post.detail != null) {
                        <p class="block-entry__facts text-default-body-small">
                          @if (entry.post.date != null) {
                            @if (entry.post.dateTime != null) {
                              <time
                                class="block-entry__date"
                                [attr.datetime]="entry.post.dateTime"
                                >{{ entry.post.date }}</time
                              >
                            } @else {
                              <span class="block-entry__date">{{ entry.post.date }}</span>
                            }
                          }
                          @if (entry.post.detail != null) {
                            <span class="block-entry__detail">{{ entry.post.detail }}</span>
                          }
                        </p>
                      }
                    </div>
                  }
                </article>
              </li>
            }
          </ul>
        } @else if (noPosts()) {
          <div class="block-blog-posts__empty"><ng-content select="[uioBlogPostsNoPosts]" /></div>
        }
        @if (footer()) {
          <div class="block-blog-posts__footer"><ng-content select="[uioBlogPostsFooter]" /></div>
        }
      </div>
    </div>
  `,
})
export class UioBlogPosts extends TitledBlockSection {
  /** A word or two above the title naming the section's topic, such as "Blog". */
  readonly eyebrow = input<string | undefined>(undefined);
  /**
   * The section's title, an `<h2>` unless `headingLevel` says otherwise.
   * Without one there's no heading, and a post's title takes its level.
   */
  readonly title = input<string | undefined>(undefined);
  /** A sentence or two under the title. */
  readonly description = input<string | undefined>(undefined);
  /** The title's heading level; each post's title is one below it. Defaults to 2. */
  readonly headingLevel = input<BlockHeadingLevel>(2);
  /** The posts, in the order to show them. The block doesn't sort, page or filter them. */
  readonly posts = input<readonly BlogPost[]>([]);
  /**
   * `grid` sets the posts in equal cards. `list` gives each a row, with the
   * image at the start from 45rem and above the text below it. `featured`
   * draws the first post large, its image beside its text from 45rem, and the
   * rest as a grid. Defaults to `grid`.
   */
  readonly variant = input<BlockBlogPostsVariant>("grid");
  /**
   * The columns of a `grid`, and of a `featured` block's rest, at the widest:
   * one at first, then as Grid steps them. Defaults to 3.
   */
  readonly columns = input<BlockBlogPostsColumns | undefined>(undefined);
  /** Whether the heading centres or starts at the edge. Defaults to `start`. */
  readonly align = input<BlockAlign>("start");

  protected readonly actions = contentChild(UioBlogPostsActions);
  protected readonly noPosts = contentChild(UioBlogPostsNoPosts);
  protected readonly footer = contentChild(UioBlogPostsFooter);
  private readonly linkOverride = contentChild(UioBlockLink);
  protected readonly linkTemplate = computed(() => this.linkOverride()?.template ?? null);

  private readonly injector = inject(Injector);

  /** One level under the section's title, or the section's own level without one. */
  protected readonly postLevel = computed(
    () =>
      (this.title() != null
        ? Math.min(this.headingLevel() + 1, 6)
        : this.headingLevel()) as BlockHeadingLevel,
  );

  protected readonly listClass = computed(() =>
    cx(
      this.variant() !== "list" &&
        blockGridStyles({ columns: blogPostsColumns(this.columns()), gap: "md" }),
      "block-blog-posts__list",
    ),
  );

  /** Each post with its key, its layout, and its link when it has an `href`. */
  protected readonly entries = computed(() => {
    const variant = this.variant();
    return this.posts().map((post, index) => ({
      key: blogPostKey(post, index),
      post,
      layout: blogPostLayout(variant, index),
      link:
        post.href != null
          ? blockLinkEntries(
              [{ id: post.id, label: post.title, href: post.href, onClick: post.onClick }],
              this.injector,
              { className: "block-entry__link" },
            )[0]
          : undefined,
    }));
  });

  protected override hasTitle(): boolean {
    return this.title() != null;
  }

  protected override blockClass(): string {
    return blockBlogPostsStyles({ variant: this.variant(), align: this.align() });
  }
}
