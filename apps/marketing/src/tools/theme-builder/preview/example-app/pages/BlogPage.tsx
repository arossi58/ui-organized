import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type FormEvent,
  type MouseEvent,
  type MutableRefObject,
} from "react";
import {
  Alert,
  AvatarLabel,
  Button,
  Clipboard,
  CodeBlock,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DateTimeInput,
  Divider,
  FileUpload,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Icon,
  Input,
  Kbd,
  Menu,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  Menubar,
  Pagination,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  SegmentedControl,
  Switch,
  Tag,
  TagGroup,
  TextArea,
  Toggle,
  Toolbar,
  ToolbarGroup,
  useToastManager,
} from "@ui-organized/react";
import {
  BlogPosts,
  CollectionHeader,
  DetailHeader,
  PageLoader,
  Prose,
  type BlogPost,
} from "@ui-organized/react-blocks";
import { useHighlighter } from "../../../../../docs/components/useHighlighter";
import { useBuilderStore } from "../../../state/themeState";
import { ME, TEAM, customerById, productById, usd, type TeamMember } from "../data";
import { BLOG_PHOTOS, POST_PHOTOS, personPhoto, type Photo } from "../photos";
import { useAppIcon } from "../icons";
import {
  ARTICLE,
  AUTHOR_BIO,
  COMMENTS,
  COMMENTS_SHOWN,
  JOURNAL_SECTIONS,
  MORE_POSTS,
  POST,
  POSTS_ON_FRONT_PAGE,
  POSTS_PER_PAGE,
  SCHEDULE_JSON,
  type ArticleBlock,
  type BlogComment,
} from "./BlogPage.data";
import { asButton, asCrumb, scrollIntoMain, underHeader, useViewTop } from "./SiteChrome";
import styles from "./BlogPage.module.css";

type View = "preview" | "edit";
type JournalSection = (typeof JOURNAL_SECTIONS)[number];

/** "Now" in the example app: Monday 30 November 2026, mid-morning. */
const NOW = "2026-11-30T10:00";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function parseLocal(iso: string) {
  const [date = "", time = "00:00"] = iso.split("T");
  const [y = 2026, m = 1, d = 1] = date.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return { y, m, d, time, weekday };
}

/** `2026-11-26T08:00` → `26 November 2026`. */
function longDate(iso: string): string {
  const { y, m, d } = parseLocal(iso);
  return `${d} ${MONTHS[m - 1]} ${y}`;
}

/** `2026-12-03T08:00` → `Thursday 3 December at 08:00`. */
function whenPhrase(iso: string): string {
  const { m, d, time, weekday } = parseLocal(iso);
  return `${WEEKDAYS[weekday]} ${d} ${MONTHS[m - 1]} at ${time}`;
}

function teamMember(id: string): TeamMember {
  return TEAM.find((m) => m.id === id) ?? TEAM[0]!;
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/** A code block highlighted by the docs site's bundled Shiki, once it loads. */
function Code(props: ComponentProps<typeof CodeBlock>) {
  const highlight = useHighlighter(props.language);
  return <CodeBlock {...props} highlight={highlight} />;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

/**
 * The Mossway Journal: the public site, and the CMS editor behind it. The
 * site is the Journal's index (a CollectionHeader that narrows a BlogPosts
 * list) and each post's own page under a DetailHeader. A thin admin strip
 * switches between the site and the editor of one post; that post's title,
 * excerpt, cover, comment setting and publish date are shared, so an edit
 * shows in Preview, on the index and on the post.
 */
export function BlogPage() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const [view, setView] = useState<View>("preview");
  // The public site opens on the Journal's index; `open` is the post on screen.
  const [open, setOpen] = useState<string | null>(null);
  const [title, setTitle] = useState(POST.title);
  const [dek, setDek] = useState(POST.dek);
  const [slug, setSlug] = useState(POST.slug);
  const [publishAt, setPublishAt] = useState(POST.publishedAt);
  const [allowComments, setAllowComments] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [cover, setCover] = useState<File | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  // The editor's body outlives a trip to Preview and back.
  const bodyHtml = useRef<string | null>(null);
  // The strip is sticky; the editor's toolbar sticks just below it.
  const stripRef = useRef<HTMLDivElement>(null);
  const [stripHeight, setStripHeight] = useState(0);
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip) return;
    const observer = new ResizeObserver(() => setStripHeight(strip.offsetHeight));
    observer.observe(strip);
    return () => observer.disconnect();
  }, []);

  // The upload is pretend, but it runs like one: a bar, then a thumbnail.
  useEffect(() => {
    if (progress === null || progress >= 100) return;
    const timer = window.setTimeout(() => {
      const next = Math.min(100, progress + 8 + Math.round(Math.random() * 6));
      setProgress(next);
      if (next === 100) {
        toast.add({ title: "Cover image uploaded", description: "It replaces the illustration on the public page.", type: "success" });
      }
    }, 140);
    return () => window.clearTimeout(timer);
  }, [progress, toast]);

  const uploaded = cover && progress === 100 ? cover : null;
  useEffect(() => {
    if (!uploaded) {
      setCoverUrl(null);
      return;
    }
    const url = URL.createObjectURL(uploaded);
    setCoverUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [uploaded]);

  const scheduled = publishAt > NOW;
  const touch = <T,>(set: (value: T) => void) => (value: T) => {
    set(value);
    setDirty(true);
  };

  const save = useCallback(() => {
    setDirty(false);
    toast.add({ title: "Draft saved", description: "Your changes are saved, but readers won't see them until you publish.", type: "success" });
  }, [toast]);

  const publish = useCallback(() => {
    setDirty(false);
    if (scheduled) {
      toast.add({ title: "Post scheduled", description: `Goes live ${whenPhrase(publishAt)} GMT.`, type: "success" });
    } else {
      toast.add({ title: "Changes published", description: `Live now at mossway.co/journal/${slug}.`, type: "success" });
    }
  }, [publishAt, scheduled, slug, toast]);

  // The strip names what is on screen: the editor's post, another post, or the index.
  const editing = view === "edit" || open === POST.id;
  const onScreen = editing ? undefined : MORE_POSTS.find((post) => post.id === open);

  return (
    <div className={styles.root} style={{ "--strip-h": `${stripHeight}px` } as CSSProperties}>
      <div ref={stripRef} className={styles.adminStrip}>
        <div className={styles.adminContext}>
          <Icon name={icon("blog")} size={16} className={styles.adminIcon} />
          <span className={styles.adminPath}>Journal</span>
          <Icon name={icon("chevronRight")} size={14} className={styles.adminIcon} />
          <span className={styles.adminTitle}>{onScreen?.title ?? (editing ? title : "All posts")}</span>
          {editing ? (
            <Tag size="sm" variant={scheduled ? "info" : "success"} appearance="subtle" dot>
              {scheduled ? `Scheduled for ${longDate(publishAt).replace(/ \d{4}$/, "")}` : "Published"}
            </Tag>
          ) : (
            <Tag size="sm" variant={onScreen ? "success" : "neutral"} appearance="subtle" dot={!!onScreen}>
              {onScreen ? "Published" : `${MORE_POSTS.length + 1} posts`}
            </Tag>
          )}
          {dirty && <span className={styles.adminDirty}>Unsaved changes</span>}
        </div>
        <SegmentedControl
          aria-label="View"
          size="sm"
          value={view}
          onValueChange={(v) => {
            // Back from the editor, Preview shows the post that was being edited.
            if (v === "preview" && view === "edit") setOpen(POST.id);
            setView(v as View);
          }}
          items={[
            { value: "preview", label: "Preview", icon: icon("eye") },
            { value: "edit", label: "Edit", icon: icon("edit") },
          ]}
        />
      </div>

      {view === "preview" ? (
        <JournalSite
          title={title}
          dek={dek}
          publishAt={publishAt}
          coverUrl={coverUrl}
          allowComments={allowComments}
          open={open}
          onOpen={setOpen}
        />
      ) : (
        <PostEditor
          title={title}
          onTitle={touch(setTitle)}
          dek={dek}
          onDek={touch(setDek)}
          slug={slug}
          onSlug={touch(setSlug)}
          publishAt={publishAt}
          onPublishAt={touch(setPublishAt)}
          allowComments={allowComments}
          onAllowComments={touch(setAllowComments)}
          cover={cover}
          progress={progress}
          onCover={(file) => {
            if (file === cover) return;
            setCover(file);
            setProgress(file ? 0 : null);
            setDirty(true);
          }}
          scheduled={scheduled}
          bodyHtml={bodyHtml}
          onBodyEdit={() => setDirty(true)}
          onSave={save}
          onPublish={publish}
          onPreview={() => {
            setOpen(POST.id);
            setView("preview");
          }}
        />
      )}
    </div>
  );
}

// ─── Public site ──────────────────────────────────────────────────────────────

/** A post as the index and its own page need it, whichever post it is. */
interface JournalEntry {
  id: string;
  title: string;
  /** Its name in a breadcrumb, where the whole title may not fit. */
  crumb: string;
  excerpt: string;
  section: JournalSection;
  tags: string[];
  author: TeamMember;
  date: string;
  dateTime: string;
  minutes: number;
  photo: Photo;
  url: string;
}

/** How long the pretend server takes to answer with another section's posts. */
const LOAD_MS = 450;

const fold = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

/**
 * The posts that hold every word of `query` in their title, excerpt, tags or
 * author's name, ignoring case and accents. This is `filterBlogPosts` from
 * `@ui-organized/blocks-core`, restated: the blocks package does not pass it
 * on, and an app that depends on the blocks alone cannot import the core.
 */
function searchPosts(posts: JournalEntry[], query: string): JournalEntry[] {
  const terms = fold(query).split(/\s+/).filter(Boolean);
  if (terms.length === 0) return posts;
  return posts.filter((post) => {
    const text = fold([post.title, post.excerpt, ...post.tags, post.author.name].join(" "));
    return terms.every((term) => text.includes(term));
  });
}

interface SiteProps {
  title: string;
  dek: string;
  publishAt: string;
  coverUrl: string | null;
  allowComments: boolean;
  /** The post on screen, or `null` for the Journal's index. */
  open: string | null;
  onOpen: (id: string | null) => void;
}

function JournalSite({ title, dek, publishAt, coverUrl, allowComments, open, onOpen }: SiteProps) {
  const icon = useAppIcon();
  const toast = useToastManager();
  // The tab that is chosen, and the section whose posts have "arrived": the
  // list waits a moment behind the tab, as it would on a server's answer.
  const [section, setSection] = useState<JournalSection | null>(null);
  const [listed, setListed] = useState<JournalSection | null>(null);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [email, setEmail] = useState("");
  const footerRef = useRef<HTMLElement>(null);
  const rootRef = useViewTop<HTMLDivElement>(open);
  const loadTimer = useRef<number>();
  useEffect(() => () => window.clearTimeout(loadTimer.current), []);
  const loading = section !== listed;

  const entries = useMemo<JournalEntry[]>(
    () => [
      {
        id: POST.id,
        title,
        crumb: POST.shortTitle,
        excerpt: dek,
        section: POST.section as JournalSection,
        tags: POST.tags,
        author: teamMember(POST.authorId),
        date: longDate(publishAt),
        dateTime: publishAt,
        minutes: POST.readMinutes,
        photo: coverUrl ? { ...BLOG_PHOTOS.cover, src: coverUrl, alt: "" } : BLOG_PHOTOS.cover,
        url: POST.url,
      },
      ...MORE_POSTS.map((post) => ({
        ...post,
        crumb: post.title,
        tags: [post.section],
        author: teamMember(post.authorId),
        photo: POST_PHOTOS[post.id] ?? BLOG_PHOTOS.cover,
        url: `https://mossway.co/journal/${post.id}`,
      })),
    ],
    [title, dek, publishAt, coverUrl],
  );

  /** Choose a section on the index: the tab moves now, its posts a moment later. */
  const browse = (next: JournalSection | null) => {
    setSection(next);
    window.clearTimeout(loadTimer.current);
    loadTimer.current = window.setTimeout(() => {
      setListed(next);
      setPage(1);
    }, LOAD_MS);
  };

  /** Leave a post for the index, at one of its sections or all of them. */
  const leave = (next: JournalSection | null) => {
    window.clearTimeout(loadTimer.current);
    setSection(next);
    setListed(next);
    setQuery("");
    setPage(1);
    onOpen(null);
  };

  const subscribe = (event: FormEvent) => {
    event.preventDefault();
    if (!email.trim()) return;
    toast.add({
      title: "Check your inbox",
      description: `We sent a confirmation link to ${email.trim()}.`,
      type: "success",
    });
    setEmail("");
  };

  const card = (entry: JournalEntry): BlogPost => ({
    id: entry.id,
    title: entry.title,
    excerpt: entry.excerpt,
    // The title beside it says what the post is; the photo is decoration here.
    image: { src: entry.photo.src, alt: "", width: entry.photo.width, height: entry.photo.height },
    tags: [entry.section],
    author: {
      name: entry.author.name,
      description: entry.author.role,
      avatar: personPhoto(entry.author.id),
    },
    date: entry.date,
    dateTime: entry.dateTime,
    detail: `${entry.minutes} min read`,
    render: asButton(),
    onClick: () => onOpen(entry.id),
  });

  const current = open ? entries.find((entry) => entry.id === open) : undefined;

  // ── The index ────────────────────────────────────────────────────────────
  const words = query.trim();
  const found = searchPosts(listed ? entries.filter((e) => e.section === listed) : entries, words);
  // With nothing narrowing it, the first page leads with the newest post.
  const front = !listed && !words;
  const perPage = front ? POSTS_ON_FRONT_PAGE : POSTS_PER_PAGE;
  const pages = Math.max(1, Math.ceil(found.length / perPage));
  const at = Math.min(page, pages);
  const shown = found.slice((at - 1) * perPage, at * perPage);
  const count = `${found.length} ${found.length === 1 ? "post" : "posts"}`;
  const summary = words
    ? `${count} for “${words}”${listed ? ` in ${listed}` : ""}`
    : listed
      ? `${count} in ${listed}`
      : `${count}, newest first`;

  return (
    <div ref={rootRef} className={styles.site}>
      {/* ── Masthead ─────────────────────────────────────────────────────── */}
      <header className={styles.masthead}>
        <div className={styles.mastheadInner}>
          <button
            type="button"
            className={styles.brand}
            onClick={() => leave(null)}
            aria-label="The Mossway Journal, all posts"
          >
            <span className={styles.brandMark} aria-hidden="true">
              <Icon name={icon("leaf")} size={16} />
            </span>
            <span className={styles.brandName}>
              The Mossway <em>Journal</em>
            </span>
          </button>
          <Button size="sm" onClick={() => scrollIntoMain(footerRef.current)}>
            Subscribe
          </Button>
        </div>
      </header>

      {current ? (
        <JournalPostPage
          key={current.id}
          entry={current}
          entries={entries}
          allowComments={allowComments}
          card={card}
          onLeave={leave}
        />
      ) : (
        <>
          <CollectionHeader
            padding="sm"
            eyebrow="The Mossway Journal"
            title="Growing guides, recipes and notes from the workshop"
            description="Written by the people who make the Pod, and tested on our own counters first."
            categories={JOURNAL_SECTIONS.map((s) => ({ id: s, label: s }))}
            allLabel="All posts"
            filterLabel="Section"
            category={section}
            onCategoryChange={(id) => browse(id as JournalSection | null)}
            search={{ label: "Search the Journal", placeholder: "Search the Journal" }}
            query={query}
            onQueryChange={(next) => {
              setQuery(next);
              setPage(1);
            }}
          />

          {/* The section's posts "load": the list dims under a spinner until they arrive. */}
          <PageLoader loading={loading} label="Loading posts">
            <BlogPosts
              className={underHeader}
              padding="sm"
              // The CollectionHeader above is the page's heading, so the list has a name and no title.
              aria-label={words ? "Search results" : (listed ?? "Latest posts")}
              variant={front && at === 1 ? "featured" : "grid"}
              posts={shown.map(card)}
              noPosts={
                <div className={styles.noPosts}>
                  <p>Nothing in the Journal matches “{words}”. Try a herb, a recipe or a name.</p>
                  <Button intent="secondary" size="sm" onClick={() => setQuery("")}>
                    Clear the search
                  </Button>
                </div>
              }
              footer={
                <div className={styles.pager}>
                  {/* The count is the page's to announce: the header that narrows the list doesn't own it. */}
                  <p className={styles.pagerLabel} role="status">
                    {summary}
                    {pages > 1 && `. Page ${at} of ${pages}`}
                  </p>
                  {pages > 1 && <Pagination page={at} count={pages} onPageChange={setPage} />}
                </div>
              }
            />
          </PageLoader>
        </>
      )}

      {/* ── Footer ───────────────────────────────────────────────────────── */}
      <footer ref={footerRef} className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.newsletter}>
            <h2 className={styles.footerHeading}>Get the Journal by email</h2>
            <p className={styles.footerText}>
              One growing guide and one recipe, every other Thursday. No sales, ever.
            </p>
            <form className={styles.newsletterForm} onSubmit={subscribe}>
              <Input
                label="Email address"
                type="email"
                size="md"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={styles.newsletterInput}
              />
              <Button type="submit" disabled={!email.trim()}>
                Subscribe
              </Button>
            </form>
          </div>
          <p className={styles.legal}>© 2026 Mossway Ltd · mossway.co/journal</p>
        </div>
      </footer>
    </div>
  );
}

// ─── A post ───────────────────────────────────────────────────────────────────

/**
 * One post's page. The post the editor has open is the long one, with its
 * cover under the heading and its comments; the others are a cover with the
 * heading over it and a couple of paragraphs.
 */
function JournalPostPage({
  entry,
  entries,
  allowComments,
  card,
  onLeave,
}: {
  entry: JournalEntry;
  entries: JournalEntry[];
  allowComments: boolean;
  card: (entry: JournalEntry) => BlogPost;
  onLeave: (section: JournalSection | null) => void;
}) {
  const icon = useAppIcon();
  const long = entry.id === POST.id;
  const short = MORE_POSTS.find((post) => post.id === entry.id);
  const { author } = entry;
  const authorPosts = entries.filter((e) => e.author.id === author.id).length;
  // Three more to read: the same section's first, then the newest.
  const others = entries.filter((e) => e.id !== entry.id);
  const more = [
    ...others.filter((e) => e.section === entry.section),
    ...others.filter((e) => e.section !== entry.section),
  ].slice(0, 3);

  return (
    <>
      <article className={styles.article}>
        <DetailHeader
          layout={long ? "stacked" : "cover"}
          align={long ? "center" : "start"}
          width="md"
          padding="sm"
          breadcrumbs={[
            { label: "Journal", render: asCrumb(), onClick: () => onLeave(null) },
            { label: entry.section, render: asCrumb(), onClick: () => onLeave(entry.section) },
            { label: entry.crumb },
          ]}
          tags={entry.tags}
          title={entry.title}
          description={entry.excerpt}
          byline={{
            author: {
              name: author.name,
              description: author.role,
              avatar: personPhoto(author.id),
            },
            date: entry.date,
            dateTime: entry.dateTime,
            detail: `${entry.minutes} min read`,
          }}
          actions={
            <Popover>
              <PopoverTrigger render={<Button intent="secondary" size="sm" icon={icon("share")} />}>
                Share
              </PopoverTrigger>
              <PopoverContent side="bottom" align="start">
                <PopoverTitle>Share this post</PopoverTitle>
                <div className={styles.share}>
                  <Clipboard
                    label="Post link"
                    value={entry.url}
                    size="sm"
                    helperText="Anyone with the link can read it."
                  />
                </div>
              </PopoverContent>
            </Popover>
          }
          media={
            // The editor's upload replaces the long post's stock cover.
            <img
              className={styles.coverImage}
              src={entry.photo.src}
              alt={entry.photo.alt}
              width={entry.photo.width}
              height={entry.photo.height}
              decoding="async"
            />
          }
        />

        {/* Plain elements, set by Prose; the lede, the pull quote and the cards keep their own look. */}
        <Prose size="lg" className={styles.body}>
          {long
            ? ARTICLE.map((block, i) => <ArticleBlockView key={i} block={block} />)
            : short?.body.map((text, i) => (
                <p key={i} className={i === 0 ? styles.lede : undefined}>
                  {text}
                </p>
              ))}
        </Prose>

        <footer className={styles.articleFoot}>
          <TagGroup tag={long ? "Growing guide" : "Filed under"}>
            {long ? POST.topics : entry.section}
          </TagGroup>
          <HoverCard openDelay={250} closeDelay={150}>
            <HoverCardTrigger className={styles.authorTrigger}>
              <AvatarLabel
                name={author.name}
                src={personPhoto(author.id)}
                description={`${author.role} at Mossway`}
                size="md"
              />
            </HoverCardTrigger>
            <HoverCardContent side="top" align="start">
              <div className={styles.bio}>
                <p className={styles.bioName}>{author.name}</p>
                <p className={styles.bioRole}>{author.role} at Mossway</p>
                {author.id === POST.authorId && <p className={styles.bioText}>{AUTHOR_BIO}</p>}
                <p className={styles.bioMeta}>
                  {authorPosts} {authorPosts === 1 ? "post" : "posts"} in the Journal
                </p>
              </div>
            </HoverCardContent>
          </HoverCard>
        </footer>
      </article>

      {long && <Comments allowComments={allowComments} />}

      <BlogPosts
        tone="subtle"
        title="More from the Journal"
        actions={
          <Button intent="secondary" size="sm" onClick={() => onLeave(null)}>
            All posts
          </Button>
        }
        posts={more.map(card)}
      />
    </>
  );
}

// ─── Article body ─────────────────────────────────────────────────────────────

function ArticleBlockView({ block }: { block: ArticleBlock }) {
  switch (block.kind) {
    case "lede":
      return <p className={styles.lede}>{block.text}</p>;
    case "p":
      return <p>{block.text}</p>;
    case "h2":
      return <h2>{block.text}</h2>;
    case "h3":
      return <h3>{block.text}</h3>;
    case "quote":
      return (
        <figure className={styles.pullQuote}>
          <blockquote>
            <p>“{block.text}”</p>
          </blockquote>
          <figcaption>{block.cite}</figcaption>
        </figure>
      );
    case "ul":
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ol>
      );
    case "figure":
      return (
        <figure>
          <div className={styles.compare} aria-hidden="true">
            <div className={styles.comparePane}>
              <img className={styles.comparePhoto} src={BLOG_PHOTOS.windowsill.src} alt="" loading="lazy" decoding="async" />
              <span className={styles.compareLabel}>Windowsill, 8 h</span>
            </div>
            <div className={styles.comparePane}>
              <img className={styles.comparePhoto} src={BLOG_PHOTOS.thriving.src} alt="" loading="lazy" decoding="async" />
              <span className={styles.compareLabel}>Pod, 14 h</span>
            </div>
          </div>
          <figcaption>{block.caption}</figcaption>
        </figure>
      );
    case "aside":
      return <TechAside />;
    case "product":
      return <ProductCallout />;
  }
}

function TechAside() {
  const icon = useAppIcon();
  return (
    <aside className={styles.aside} aria-labelledby="journal-aside">
      <p className={styles.asideEyebrow}>
        <Icon name={icon("cpu")} size={16} />
        Under the hood
      </p>
      <h3 id="journal-aside" className={styles.asideTitle}>
        How the Pod's light schedule works
      </h3>
      <p className={styles.asidePara}>
        Each Pod keeps its schedule on the device, so it carries on if your Wi-Fi drops. The app writes a small config
        like this one, the Pod reads it at midnight, and it ramps the light over half an hour at each end of the day,
        the way a real sunrise does.
      </p>
      <Code
        code={SCHEDULE_JSON}
        language="json"
        title="kitchen.schedule.json"
        lineNumbers
        highlightLines="5"
      />
      <p className={styles.asidePara}>
        <code>photoperiod</code> is the length of the lit day. <code>followSunrise</code> moves the start with your local
        sunrise, and <code>earliestStart</code> stops a late winter sunrise from cutting the day short.
      </p>
      <Alert variant="info" title="Changes apply from the next sunrise">
        The Pod finishes today's cycle before it switches schedule, so you'll see the longer day from tomorrow morning.
      </Alert>
    </aside>
  );
}

function ProductCallout() {
  const icon = useAppIcon();
  const setActiveExample = useBuilderStore((s) => s.setActiveExample);
  const pod = productById("pod-2");
  const seeds = productById("herb-pack");
  return (
    <div className={styles.product}>
      <div className={styles.productArt} aria-hidden="true">
        <span className={styles.productLamp} />
        <span className={styles.productArm} />
        <span className={styles.productBase} />
        <span className={styles.productLeaves} />
      </div>
      <div className={styles.productText}>
        <p className={styles.productEyebrow}>Grown for this guide</p>
        <p className={styles.productName}>
          {pod.name}, {usd.format(pod.price)}
        </p>
        <p className={styles.productBlurb}>
          {pod.blurb} Pair it with {seeds.name} ({usd.format(seeds.price)}) for nine herbs, basil included.
        </p>
      </div>
      <Button
        intent="secondary"
        size="sm"
        icon={icon("arrowRight")}
        iconPosition="right"
        onClick={() => setActiveExample("store")}
      >
        See it in the Store
      </Button>
    </div>
  );
}

// ─── Comments ─────────────────────────────────────────────────────────────────

function Comments({ allowComments }: { allowComments: boolean }) {
  const icon = useAppIcon();
  const toast = useToastManager();
  const [posted, setPosted] = useState<BlogComment[]>([]);
  const [liked, setLiked] = useState<Set<string>>(() => new Set());
  const [showAll, setShowAll] = useState(false);
  const [draft, setDraft] = useState("");
  // TextArea doesn't forward a ref under React 18, so the form finds its field.
  const formRef = useRef<HTMLFormElement>(null);

  const visible = [...posted, ...COMMENTS.slice(0, COMMENTS_SHOWN)];
  const hidden = COMMENTS.slice(COMMENTS_SHOWN);
  const total = posted.length + COMMENTS.length;

  const like = (id: string, on: boolean) =>
    setLiked((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const reply = (name: string) => {
    setDraft((d) => (d.startsWith(`@${name}`) ? d : `@${name} ${d}`));
    formRef.current?.querySelector("textarea")?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setPosted((p) => [{ id: `new-${Date.now()}`, teamId: ME.id, when: "Just now", text, likes: 0 }, ...p]);
    setDraft("");
    toast.add({ title: "Comment posted", description: "It's live on the post now.", type: "success" });
  };

  const item = (c: BlogComment) => (
    <CommentItem key={c.id} comment={c} liked={liked.has(c.id)} onLike={(on) => like(c.id, on)} onReply={reply} />
  );

  return (
    <section className={styles.comments} aria-labelledby="journal-comments">
      <h2 id="journal-comments" className={styles.sectionHeading}>
        {total} comments
      </h2>
      <ol className={styles.commentList}>{visible.map(item)}</ol>
      {hidden.length > 0 && (
        <Collapsible open={showAll} onOpenChange={setShowAll} className={styles.moreComments}>
          <CollapsibleTrigger className={styles.moreTrigger}>
            {showAll ? `Hide ${hidden.length} comments` : `Show ${hidden.length} more comments`}
            <Icon name={icon("chevronDown")} size={16} className={styles.moreChevron} />
          </CollapsibleTrigger>
          <CollapsibleContent>
            <ol className={styles.commentList}>{hidden.map(item)}</ol>
          </CollapsibleContent>
        </Collapsible>
      )}

      {allowComments ? (
        <form ref={formRef} className={styles.replyForm} onSubmit={submit}>
          <TextArea
            label="Add a comment"
            placeholder="What worked for your basil this winter?"
            rows={3}
            resize="vertical"
            maxLength={1000}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            helperText={`Commenting as ${ME.name}. ${draft.length}/1000 characters.`}
          />
          <div className={styles.replyActions}>
            <Button type="submit" disabled={!draft.trim()}>
              Post comment
            </Button>
          </div>
        </form>
      ) : (
        <p className={styles.commentsClosed}>Comments are closed on this post.</p>
      )}
    </section>
  );
}

function CommentItem({
  comment,
  liked,
  onLike,
  onReply,
}: {
  comment: BlogComment;
  liked: boolean;
  onLike: (on: boolean) => void;
  onReply: (name: string) => void;
}) {
  const icon = useAppIcon();
  const staff = comment.teamId ? teamMember(comment.teamId) : null;
  const customer = comment.customerId ? customerById(comment.customerId) : null;
  const name = staff?.name ?? customer?.name ?? "Reader";
  const first = name.split(" ")[0]!;
  const likes = comment.likes + (liked ? 1 : 0);
  return (
    <li className={styles.comment}>
      <div className={styles.commentHead}>
        <AvatarLabel
          size="sm"
          name={name}
          src={personPhoto(staff?.id ?? customer?.id)}
          description={staff ? `${staff.role} at Mossway` : `${customer?.city}, ${customer?.country}`}
        />
        {staff && (
          <Tag size="sm" variant="brand" appearance="subtle">
            {staff.id === POST.authorId ? "Author" : "Mossway"}
          </Tag>
        )}
        <span className={styles.commentWhen}>{comment.when}</span>
      </div>
      <p className={styles.commentText}>{comment.text}</p>
      <div className={styles.commentActions}>
        <Toggle
          size="sm"
          icon={icon("heart")}
          pressed={liked}
          onPressedChange={onLike}
          aria-label={`Like ${first}'s comment, ${likes} ${likes === 1 ? "like" : "likes"}`}
        >
          {likes}
        </Toggle>
        <Button intent="ghost" size="sm" icon={icon("chat")} onClick={() => onReply(first)}>
          Reply
        </Button>
      </div>
    </li>
  );
}

// ─── Editor ───────────────────────────────────────────────────────────────────

/** The article as editable HTML. Images, code and product cards are locked cards. */
function articleHtml(): string {
  const card = (kind: string, text: string) =>
    `<div contenteditable="false" class="${styles.edCard}"><span class="${styles.edCardKind}">${kind}</span><span>${escapeHtml(text)}</span></div>`;
  return ARTICLE.map((b) => {
    switch (b.kind) {
      case "lede":
        return `<p class="${styles.edLede}">${escapeHtml(b.text)}</p>`;
      case "p":
        return `<p>${escapeHtml(b.text)}</p>`;
      case "h2":
        return `<h2>${escapeHtml(b.text)}</h2>`;
      case "h3":
        return `<h3>${escapeHtml(b.text)}</h3>`;
      case "quote":
        return `<blockquote>${escapeHtml(b.text)}</blockquote>`;
      case "ul":
      case "ol":
        return `<${b.kind}>${b.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</${b.kind}>`;
      case "figure":
        return card("Image", `basil-windowsill-vs-pod.png. ${b.caption}`);
      case "aside":
        return card("Callout", "How the Pod's light schedule works, with kitchen.schedule.json and a note");
      case "product":
        return card("Product card", "Mossway Pod 2 and Herb Seed Pods");
    }
  }).join("");
}

/** The article as Markdown, for File ▸ Copy as Markdown. */
function articleMarkdown(title: string, dek: string): string {
  const lines = [`# ${title}`, "", `_${dek}_`, ""];
  for (const b of ARTICLE) {
    if (b.kind === "lede" || b.kind === "p") lines.push(b.text, "");
    else if (b.kind === "h2") lines.push(`## ${b.text}`, "");
    else if (b.kind === "h3") lines.push(`### ${b.text}`, "");
    else if (b.kind === "quote") lines.push(`> ${b.text}`, "");
    else if (b.kind === "ul") lines.push(...b.items.map((i) => `- ${i}`), "");
    else if (b.kind === "ol") lines.push(...b.items.map((i, n) => `${n + 1}. ${i}`), "");
    else if (b.kind === "aside") lines.push("```json", SCHEDULE_JSON, "```", "");
  }
  return lines.join("\n");
}

const BLOCK_LABEL: Record<string, string> = {
  p: "Paragraph",
  h2: "Heading 2",
  h3: "Heading 3",
  blockquote: "Quote",
};

interface Format {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  bullets: boolean;
  numbers: boolean;
  block: string;
}

const PLAIN: Format = { bold: false, italic: false, underline: false, bullets: false, numbers: false, block: "p" };

interface EditorProps {
  title: string;
  onTitle: (v: string) => void;
  dek: string;
  onDek: (v: string) => void;
  slug: string;
  onSlug: (v: string) => void;
  publishAt: string;
  onPublishAt: (v: string) => void;
  allowComments: boolean;
  onAllowComments: (v: boolean) => void;
  cover: File | null;
  progress: number | null;
  onCover: (file: File | null) => void;
  scheduled: boolean;
  bodyHtml: MutableRefObject<string | null>;
  onBodyEdit: () => void;
  onSave: () => void;
  onPublish: () => void;
  onPreview: () => void;
}

function PostEditor(props: EditorProps) {
  const { title, onTitle, dek, onDek, slug, onSlug, publishAt, onPublishAt, allowComments, onAllowComments } = props;
  const icon = useAppIcon();
  const toast = useToastManager();
  const bodyRef = useRef<HTMLDivElement>(null);
  const rangeRef = useRef<Range | null>(null);
  const [initialHtml] = useState(() => props.bodyHtml.current ?? articleHtml());
  const [format, setFormat] = useState<Format>(PLAIN);
  const [words, setWords] = useState(0);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkHref, setLinkHref] = useState("");

  const countWords = useCallback(() => {
    const body = bodyRef.current;
    const text = (body?.innerText ?? body?.textContent ?? "").trim();
    setWords(text ? text.split(/\s+/).length : 0);
  }, []);

  const readFormat = useCallback(() => {
    const block = String(document.queryCommandValue("formatBlock") || "p").toLowerCase().replace(/[<>]/g, "");
    setFormat({
      bold: document.queryCommandState("bold"),
      italic: document.queryCommandState("italic"),
      underline: document.queryCommandState("underline"),
      bullets: document.queryCommandState("insertUnorderedList"),
      numbers: document.queryCommandState("insertOrderedList"),
      block: block === "div" ? "p" : block,
    });
  }, []);

  // Follow the caret: remember where it is (a toolbar click must not lose it)
  // and light up the buttons for the formatting under it.
  useEffect(() => {
    countWords();
    const onSelection = () => {
      const sel = document.getSelection();
      const body = bodyRef.current;
      if (!sel || !body || sel.rangeCount === 0 || !body.contains(sel.anchorNode)) return;
      rangeRef.current = sel.getRangeAt(0).cloneRange();
      readFormat();
    };
    document.addEventListener("selectionchange", onSelection);
    return () => document.removeEventListener("selectionchange", onSelection);
  }, [countWords, readFormat]);

  const changed = () => {
    if (bodyRef.current) props.bodyHtml.current = bodyRef.current.innerHTML;
    countWords();
    props.onBodyEdit();
  };

  /** Runs an editing command where the caret was, even from a menu. */
  const run = (command: string, value?: string) => {
    const body = bodyRef.current;
    if (!body) return;
    body.focus();
    const sel = document.getSelection();
    if (sel && rangeRef.current) {
      sel.removeAllRanges();
      sel.addRange(rangeRef.current);
    }
    document.execCommand(command, false, value);
    readFormat();
    changed();
  };

  const block = (tag: string) => run("formatBlock", format.block === tag && tag !== "p" ? "p" : tag);

  const applyLink = (event: FormEvent) => {
    event.preventDefault();
    const raw = linkHref.trim();
    if (!raw) return;
    const href = /^https?:\/\//.test(raw) ? raw : `https://${raw}`;
    setLinkOpen(false);
    setLinkHref("");
    if (rangeRef.current && !rangeRef.current.collapsed) run("createLink", href);
    else run("insertHTML", `<a href="${escapeHtml(href)}">${escapeHtml(raw)}</a>`);
  };

  // Keep the body's selection when a toolbar control is pressed.
  const keepSelection = (event: MouseEvent) => {
    if (!(event.target as HTMLElement).closest("input, textarea")) event.preventDefault();
  };

  // ⌘S / Ctrl+S saves while focus is anywhere in the editor.
  const editorRef = useRef<HTMLDivElement>(null);
  const saveRef = useRef(props.onSave);
  saveRef.current = props.onSave;
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "s") return;
      if (!editorRef.current?.contains(event.target as Node)) return;
      event.preventDefault();
      saveRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const copyMarkdown = () => {
    void navigator.clipboard
      ?.writeText(articleMarkdown(title, dek))
      .then(() => toast.add({ title: "Copied as Markdown", description: `${words} words, ready to paste.`, type: "success" }))
      .catch(() => toast.add({ title: "Couldn't copy", description: "Your browser blocked the clipboard.", type: "error" }));
  };

  const uploadName = props.cover?.name;
  const coverFiles = useMemo(() => (props.cover ? [props.cover] : []), [props.cover]);

  return (
    <div ref={editorRef} className={styles.editor}>
      <div className={styles.editorBar}>
        <h1 className={styles.editorHeading}>Edit post</h1>
        <Menubar aria-label="Editor" className={styles.menubar}>
          <Menu>
            <MenuTrigger className="menubar__trigger">File</MenuTrigger>
            <MenuContent>
              <MenuItem icon={icon("check")} onSelect={props.onSave} className={styles.shortcutItem}>
                <span className={styles.menuLabel}>Save draft</span>
                <Kbd keys={["mod", "s"]} size="sm" />
              </MenuItem>
              <MenuItem icon={icon("eye")} onSelect={props.onPreview}>
                Preview
              </MenuItem>
              <MenuSeparator />
              <MenuItem icon={icon("copy")} onSelect={copyMarkdown}>
                Copy as Markdown
              </MenuItem>
              <MenuItem
                icon={icon("link")}
                onSelect={() => {
                  void navigator.clipboard?.writeText(`https://mossway.co/journal/${slug}`).catch(() => undefined);
                  toast.add({ title: "Link copied", description: `mossway.co/journal/${slug}`, type: "success" });
                }}
              >
                Copy post link
              </MenuItem>
            </MenuContent>
          </Menu>
          <Menu>
            <MenuTrigger className="menubar__trigger">Edit</MenuTrigger>
            <MenuContent>
              <MenuItem icon={icon("undo")} onSelect={() => run("undo")} className={styles.shortcutItem}>
                <span className={styles.menuLabel}>Undo</span>
                <Kbd keys={["mod", "z"]} size="sm" />
              </MenuItem>
              <MenuItem icon={icon("redo")} onSelect={() => run("redo")} className={styles.shortcutItem}>
                <span className={styles.menuLabel}>Redo</span>
                <Kbd keys={["shift", "mod", "z"]} size="sm" />
              </MenuItem>
              <MenuSeparator />
              <MenuItem onSelect={() => run("selectAll")} className={styles.shortcutItem}>
                <span className={styles.menuLabel}>Select all</span>
                <Kbd keys={["mod", "a"]} size="sm" />
              </MenuItem>
              <MenuItem onSelect={() => run("removeFormat")}>Clear formatting</MenuItem>
            </MenuContent>
          </Menu>
          <Menu>
            <MenuTrigger className="menubar__trigger">Insert</MenuTrigger>
            <MenuContent>
              <MenuItem icon={icon("quote")} onSelect={() => run("formatBlock", "blockquote")}>
                Pull quote
              </MenuItem>
              <MenuItem
                icon={icon("info")}
                onSelect={() => run("insertHTML", `<p class="${styles.edCallout}">Tip: </p>`)}
              >
                Callout
              </MenuItem>
              <MenuItem
                icon={icon("code")}
                onSelect={() => run("insertHTML", `<pre>{ "plant": "basil" }</pre><p><br></p>`)}
              >
                Code block
              </MenuItem>
              <MenuItem
                icon={icon("bag")}
                onSelect={() => run("insertHTML", articleCard("Product card", "Herb Seed Pods"))}
              >
                Product card
              </MenuItem>
              <MenuSeparator />
              <MenuItem icon={icon("rows")} onSelect={() => run("insertHorizontalRule")}>
                Divider
              </MenuItem>
            </MenuContent>
          </Menu>
          <Menu>
            <MenuTrigger className="menubar__trigger">Format</MenuTrigger>
            <MenuContent>
              <MenuItem icon={icon("bold")} onSelect={() => run("bold")} className={styles.shortcutItem}>
                <span className={styles.menuLabel}>Bold</span>
                <Kbd keys={["mod", "b"]} size="sm" />
              </MenuItem>
              <MenuItem icon={icon("italic")} onSelect={() => run("italic")} className={styles.shortcutItem}>
                <span className={styles.menuLabel}>Italic</span>
                <Kbd keys={["mod", "i"]} size="sm" />
              </MenuItem>
              <MenuItem icon={icon("underline")} onSelect={() => run("underline")} className={styles.shortcutItem}>
                <span className={styles.menuLabel}>Underline</span>
                <Kbd keys={["mod", "u"]} size="sm" />
              </MenuItem>
              <MenuSeparator />
              <MenuItem onSelect={() => block("p")}>Paragraph</MenuItem>
              <MenuItem onSelect={() => block("h2")}>Heading 2</MenuItem>
              <MenuItem onSelect={() => block("h3")}>Heading 3</MenuItem>
              <MenuSeparator />
              <MenuItem icon={icon("list")} onSelect={() => run("insertUnorderedList")}>
                Bulleted list
              </MenuItem>
              <MenuItem onSelect={() => run("insertOrderedList")}>Numbered list</MenuItem>
            </MenuContent>
          </Menu>
        </Menubar>
        <div className={styles.editorActions}>
          <Button intent="secondary" size="sm" onClick={props.onSave}>
            Save draft
          </Button>
          <Button size="sm" icon={props.scheduled ? icon("clock") : icon("send")} onClick={props.onPublish}>
            {props.scheduled ? "Schedule" : "Publish"}
          </Button>
        </div>
      </div>

      <div className={styles.editorGrid}>
        <div className={styles.canvas}>
          <Toolbar aria-label="Formatting" className={styles.toolbar} onMouseDown={keepSelection}>
            <ToolbarGroup>
              <Button intent="ghost" size="sm" icon={icon("undo")} aria-label="Undo" onClick={() => run("undo")} />
              <Button intent="ghost" size="sm" icon={icon("redo")} aria-label="Redo" onClick={() => run("redo")} />
            </ToolbarGroup>
            <Divider orientation="vertical" className={styles.toolbarRule} />
            <Menu>
              <MenuTrigger
                aria-label={`Text style: ${BLOCK_LABEL[format.block] ?? "Paragraph"}`}
                render={<Button intent="ghost" size="sm" icon={icon("chevronDown")} iconPosition="right" className={styles.blockPicker} />}
              >
                {BLOCK_LABEL[format.block] ?? "Paragraph"}
              </MenuTrigger>
              <MenuContent>
                <MenuItem onSelect={() => block("p")}>Paragraph</MenuItem>
                <MenuItem onSelect={() => block("h2")}>Heading 2</MenuItem>
                <MenuItem onSelect={() => block("h3")}>Heading 3</MenuItem>
                <MenuItem onSelect={() => block("blockquote")}>Quote</MenuItem>
              </MenuContent>
            </Menu>
            <Divider orientation="vertical" className={styles.toolbarRule} />
            <ToolbarGroup aria-label="Text style">
              <Toggle size="sm" icon={icon("bold")} aria-label="Bold" pressed={format.bold} onPressedChange={() => run("bold")} />
              <Toggle size="sm" icon={icon("italic")} aria-label="Italic" pressed={format.italic} onPressedChange={() => run("italic")} />
              <Toggle
                size="sm"
                icon={icon("underline")}
                aria-label="Underline"
                pressed={format.underline}
                onPressedChange={() => run("underline")}
              />
            </ToolbarGroup>
            <Divider orientation="vertical" className={styles.toolbarRule} />
            <ToolbarGroup aria-label="Blocks">
              <Toggle
                size="sm"
                icon={icon("list")}
                aria-label="Bulleted list"
                pressed={format.bullets}
                onPressedChange={() => run("insertUnorderedList")}
              />
              <Toggle
                size="sm"
                icon={icon("quote")}
                aria-label="Quote"
                pressed={format.block === "blockquote"}
                onPressedChange={() => block("blockquote")}
              />
              <Popover open={linkOpen} onOpenChange={setLinkOpen}>
                <PopoverTrigger render={<Button intent="ghost" size="sm" icon={icon("link")} aria-label="Add link" />} />
                <PopoverContent side="bottom" align="start">
                  <PopoverTitle>Add link</PopoverTitle>
                  <form className={styles.linkForm} onSubmit={applyLink}>
                    <Input
                      label="Link address"
                      size="sm"
                      placeholder="mossway.co/store"
                      value={linkHref}
                      onChange={(e) => setLinkHref(e.target.value)}
                    />
                    <Button type="submit" size="sm" disabled={!linkHref.trim()}>
                      Apply
                    </Button>
                  </form>
                </PopoverContent>
              </Popover>
            </ToolbarGroup>
            <span className={styles.wordCount}>
              {words.toLocaleString("en-US")} words · {Math.max(1, Math.round(words / 200))} min read
            </span>
          </Toolbar>

          <div className={styles.paper}>
            <textarea
              className={styles.titleField}
              aria-label="Post title"
              rows={2}
              value={title}
              onChange={(e) => onTitle(e.target.value)}
            />
            {/* The same Prose as the published article, so the draft reads as it will. */}
            <Prose
              size="lg"
              ref={bodyRef}
              className={styles.bodyField}
              contentEditable
              suppressContentEditableWarning
              role="textbox"
              aria-multiline="true"
              aria-label="Post body"
              spellCheck
              onInput={changed}
              dangerouslySetInnerHTML={{ __html: initialHtml }}
            />
          </div>
        </div>

        <aside className={styles.settings} aria-labelledby="journal-settings">
          <h2 id="journal-settings" className={styles.settingsHeading}>
            Post settings
          </h2>
          <FileUpload
            label="Cover image"
            accept="image/*"
            maxFiles={1}
            maxFileSize={8 * 1024 * 1024}
            size="sm"
            dropzoneLabel="Drop an image here"
            triggerLabel="Choose image"
            helperText={uploadName ? undefined : "JPG or PNG, at least 1600 × 900, up to 8 MB."}
            acceptedFiles={coverFiles}
            onFileChange={({ acceptedFiles }) => props.onCover(acceptedFiles[0] ?? null)}
            fileStatus={(file) =>
              file === props.cover && props.progress !== null && props.progress < 100
                ? { progress: props.progress }
                : undefined
            }
          />
          <Input
            label="URL"
            size="sm"
            startAddon="/journal/"
            value={slug}
            onChange={(e) => onSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"))}
          />
          <TextArea
            label="Excerpt"
            size="sm"
            rows={4}
            resize="vertical"
            maxLength={220}
            value={dek}
            onChange={(e) => onDek(e.target.value)}
            helperText={`Shown under the title and in search results. ${dek.length}/220.`}
          />
          <DateTimeInput
            label="Publish date (GMT)"
            size="sm"
            step={900}
            value={publishAt}
            onChange={(e) => e.target.value && onPublishAt(e.target.value)}
            helperText={
              props.scheduled
                ? `Goes live ${whenPhrase(publishAt)}.`
                : "Pick a future date to take the post down until then."
            }
          />
          <Switch label="Allow comments" checked={allowComments} onCheckedChange={onAllowComments} />
          <p className={styles.settingsNote}>
            Turning comments off hides the form. The 11 comments already posted stay visible to readers.
          </p>
        </aside>
      </div>
    </div>
  );
}

function articleCard(kind: string, text: string): string {
  return `<div contenteditable="false" class="${styles.edCard}"><span class="${styles.edCardKind}">${kind}</span><span>${escapeHtml(text)}</span></div><p><br></p>`;
}
