import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
} from "react";
import {
  Alert,
  Breadcrumb,
  Button,
  CodeBlock,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  DescriptionList,
  Icon,
  Kbd,
  ScrollArea,
  SearchInput,
  SectionFooter,
  Steps,
  Tabs,
  Tag,
  Toggle,
  ToggleGroup,
  TreeView,
  useToastManager,
  type TreeViewNode,
} from "@ui-organized/react";
import { useHighlighter } from "../../../../../docs/components/useHighlighter";
import { useAppIcon, type AppIcon } from "../icons";
import {
  CURL_REQUEST,
  DOC_GROUPS,
  DOC_PAGES,
  ENV_FILE,
  EXAMPLE_RESPONSE,
  FIRST_REQUEST,
  INSTALL,
  QUICKSTART_SECTIONS,
  docById,
  type DocGroupId,
  type DocPage,
} from "./DocsPage.data";
import styles from "./DocsPage.module.css";

const GROUP_ICON: Record<DocGroupId, AppIcon> = {
  "getting-started": "rocket",
  devices: "cpu",
  api: "code",
  sdks: "terminal",
};

const GROUP_IDS = DOC_GROUPS.map((g) => g.id);
/** Every page in reading order, for previous and next. */
const ORDER = DOC_GROUPS.flatMap((g) => DOC_PAGES.filter((p) => p.group === g.id));
const isPage = (id: string) => DOC_PAGES.some((p) => p.id === id);
const firstInGroup = (group: DocGroupId) => ORDER.find((p) => p.group === group)!.id;
const groupLabel = (group: DocGroupId) => DOC_GROUPS.find((g) => g.id === group)!.label;

const sectionId = (id: string) => `docs-${id}`;

/** A code block highlighted by the docs site's bundled Shiki, once it loads. */
function Code(props: ComponentProps<typeof CodeBlock>) {
  const highlight = useHighlighter(props.language);
  return <CodeBlock {...props} highlight={highlight} />;
}

/** True while the reader is typing somewhere a "/" belongs. */
function isTyping(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
}

// ─── Page ─────────────────────────────────────────────────────────────────────

/**
 * docs.mossway.co: developer docs for the Mossway API and the Pod, with a
 * searchable tree on the left, the page in the middle and "On this page" on
 * the right. Choosing a page in the tree swaps the article; the Quickstart is
 * the one written out in full.
 */
export function DocsPage() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const [pageId, setPageId] = useState("quickstart");
  const [expanded, setExpanded] = useState<string[]>(["getting-started", "api"]);
  const [query, setQuery] = useState("");
  const [navOpen, setNavOpen] = useState(false);
  const [step, setStep] = useState(0);
  const [responseOpen, setResponseOpen] = useState(false);
  const [feedback, setFeedback] = useState<string[]>([]);
  const [active, setActive] = useState("");
  const [pendingSection, setPendingSection] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  // SearchInput doesn't forward a ref under React 18, so "/" finds the field.
  const searchRef = useRef<HTMLDivElement>(null);

  const doc = docById(pageId);
  const index = ORDER.findIndex((p) => p.id === pageId);
  const prev = ORDER[index - 1];
  const next = ORDER[index + 1];
  const sections = pageId === "quickstart" ? QUICKSTART_SECTIONS : doc.sections.map((s) => ({ ...s, sub: false }));

  // ── Navigation ──────────────────────────────────────────────────────────
  const scrollToSection = (id: string, smooth = true) => {
    const el = document.getElementById(sectionId(id));
    const main = rootRef.current?.closest("main");
    if (!el || !main) return;
    const offset = (headerRef.current?.offsetHeight ?? 0) + 16;
    const top = main.scrollTop + el.getBoundingClientRect().top - main.getBoundingClientRect().top - offset;
    main.scrollTo({ top, behavior: smooth ? "smooth" : "auto" });
  };

  const go = (id: string, section?: string) => {
    const page = docById(id);
    setPageId(page.id);
    setFeedback([]);
    setNavOpen(false);
    setResponseOpen(false);
    setExpanded((e) => (e.includes(page.group) ? e : [...e, page.group]));
    setPendingSection(section ?? "");
  };

  // After a page change, land at its top, or at the section asked for.
  useEffect(() => {
    if (pendingSection === null) return;
    if (pendingSection) scrollToSection(pendingSection);
    else rootRef.current?.closest("main")?.scrollTo({ top: 0 });
    setPendingSection(null);
  }, [pendingSection]);

  // "On this page" follows the scroll: the last section whose heading has
  // passed under the site header is the current one.
  useEffect(() => {
    const main = rootRef.current?.closest("main");
    if (!main) return;
    const ids = sections.map((s) => s.id);
    let frame = 0;
    const measure = () => {
      frame = 0;
      const line = main.getBoundingClientRect().top + (headerRef.current?.offsetHeight ?? 0) + 48;
      let current = ids[0] ?? "";
      for (const id of ids) {
        const el = document.getElementById(sectionId(id));
        if (el && el.getBoundingClientRect().top <= line) current = id;
      }
      if (main.scrollTop + main.clientHeight >= main.scrollHeight - 4) current = ids[ids.length - 1] ?? current;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    main.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      main.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pageId]);

  // "/" jumps to search, as on most docs sites, unless the reader is typing.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      const target = event.target as Node | null;
      if (target !== document.body && !rootRef.current?.contains(target)) return;
      event.preventDefault();
      setNavOpen(true);
      searchRef.current?.querySelector("input")?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  // ── Tree and search ─────────────────────────────────────────────────────
  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () =>
      DOC_PAGES.filter(
        (p) => !q || p.title.toLowerCase().includes(q) || p.lede.toLowerCase().includes(q) || groupLabel(p.group).toLowerCase().includes(q),
      ),
    [q],
  );
  const tree: TreeViewNode[] = useMemo(
    () =>
      DOC_GROUPS.map((g) => ({
        id: g.id,
        label: g.label,
        icon: icon(GROUP_ICON[g.id]),
        children: matches.filter((p) => p.group === g.id).map((p) => ({ id: p.id, label: p.title })),
      })).filter((g) => g.children.length > 0),
    [icon, matches],
  );

  const onSearchKey = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter" && matches[0]) go(matches[0].id);
    if (event.key === "Escape") setQuery("");
  };

  const rate = (value: string[]) => {
    setFeedback(value);
    if (value[0] === "yes") {
      toast.add({ title: "Thanks for the feedback", description: "Glad it helped. We'll keep pages like this one short.", type: "success" });
    } else if (value[0] === "no") {
      toast.add({
        title: "Thanks for telling us",
        description: "We read every response. If something is missing, write to docs@mossway.co.",
        type: "info",
      });
    }
  };

  return (
    <div ref={rootRef} className={styles.root}>
      {/* ── Site header ──────────────────────────────────────────────────── */}
      <header ref={headerRef} className={styles.header}>
        <Button
          intent="ghost"
          size="sm"
          icon={icon(navOpen ? "close" : "list")}
          aria-label={navOpen ? "Hide navigation" : "Show navigation"}
          aria-expanded={navOpen}
          aria-controls="docs-nav"
          className={styles.menuButton}
          onClick={() => setNavOpen((o) => !o)}
        />
        <div className={styles.brand}>
          <span className={styles.brandMark} aria-hidden="true">
            <Icon name={icon("leaf")} size={16} />
          </span>
          <span className={styles.brandName}>Mossway</span>
          <span className={styles.brandDocs}>Docs</span>
        </div>
        <nav aria-label="Docs sections" className={styles.topNav}>
          <ul className={styles.topNavList}>
            {DOC_GROUPS.map((g) => (
              <li key={g.id}>
                <button
                  type="button"
                  className={styles.topNavLink}
                  aria-current={doc.group === g.id ? "true" : undefined}
                  onClick={() => go(firstInGroup(g.id))}
                >
                  {g.id === "getting-started" ? "Guides" : g.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className={styles.headerEnd}>
          <Tag size="sm" variant="neutral" appearance="outline" className={styles.version}>
            API v2
          </Tag>
          <Button
            size="sm"
            icon={icon("key")}
            onClick={() => {
              setStep(0);
              if (pageId === "quickstart") scrollToSection("setup");
              else go("quickstart", "setup");
            }}
          >
            Get an API key
          </Button>
        </div>
      </header>

      <div className={styles.layout}>
        {/* ── Left nav ─────────────────────────────────────────────────── */}
        <aside id="docs-nav" className={styles.nav} data-open={navOpen || undefined} aria-label="Documentation">
          <div ref={searchRef} className={styles.search}>
            <SearchInput
              label="Search docs"
              size="sm"
              placeholder="Pages, endpoints, devices"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onClear={() => setQuery("")}
              onKeyDown={onSearchKey}
              helperText={q && matches.length === 0 ? `No pages match "${query.trim()}". Try "schedule" or "key".` : undefined}
            />
            <p className={styles.searchHint}>
              Press <Kbd keys={["/"]} size="sm" /> to search from anywhere
            </p>
          </div>
          {tree.length > 0 && (
            <TreeView
              label="Documentation"
              size="sm"
              items={tree}
              selectedValue={[pageId]}
              onSelectionChange={(value) => {
                const id = value[0];
                if (id && isPage(id) && id !== pageId) go(id);
              }}
              expandedValue={q ? GROUP_IDS : expanded}
              onExpandedChange={(value) => {
                if (!q) setExpanded(value);
              }}
              className={styles.tree}
            />
          )}
        </aside>

        {/* ── Article ──────────────────────────────────────────────────── */}
        <div className={styles.content}>
          <article className={styles.article} aria-labelledby="docs-title">
            <Breadcrumb
              className={styles.crumbs}
              items={[
                {
                  label: (
                    <button type="button" className={styles.crumbLink} onClick={() => go("introduction")}>
                      Docs
                    </button>
                  ),
                },
                {
                  label: (
                    <button type="button" className={styles.crumbLink} onClick={() => go(firstInGroup(doc.group))}>
                      {groupLabel(doc.group)}
                    </button>
                  ),
                },
                { label: doc.title },
              ]}
            />
            <h1 id="docs-title" className={styles.title}>
              {doc.title}
            </h1>
            <p className={styles.lede}>{doc.lede}</p>
            <p className={styles.meta}>
              <Icon name={icon("clock")} size={14} />
              Updated {doc.updated}
            </p>

            {pageId === "quickstart" ? (
              <Quickstart
                step={step}
                onStep={setStep}
                responseOpen={responseOpen}
                onResponseOpen={setResponseOpen}
                go={go}
              />
            ) : (
              <ReferencePage doc={doc} />
            )}

            <SectionFooter
              divided
              className={styles.pageFooter}
              actions={
                <>
                  {prev && (
                    <Button intent="secondary" size="sm" icon={icon("arrowLeft")} onClick={() => go(prev.id)}>
                      {prev.title}
                    </Button>
                  )}
                  {next && (
                    <Button intent="secondary" size="sm" icon={icon("arrowRight")} iconPosition="right" onClick={() => go(next.id)}>
                      {next.title}
                    </Button>
                  )}
                </>
              }
            >
              <div className={styles.helpful}>
                <span id="docs-helpful">Was this page helpful?</span>
                <ToggleGroup aria-labelledby="docs-helpful" value={feedback} onValueChange={rate}>
                  <Toggle value="yes" size="sm" icon={icon("thumbsUp")} aria-label="Yes, it helped" />
                  <Toggle value="no" size="sm" icon={icon("thumbsDown")} aria-label="No, it didn't help" />
                </ToggleGroup>
              </div>
            </SectionFooter>
            <p className={styles.legal}>© 2026 Mossway Ltd. Code samples are MIT licensed.</p>
          </article>
        </div>

        {/* ── On this page ─────────────────────────────────────────────── */}
        <aside className={styles.rail} aria-labelledby="docs-on-this-page">
          <p id="docs-on-this-page" className={styles.railTitle}>
            On this page
          </p>
          <ScrollArea className={styles.railScroll}>
            <ul className={styles.railList}>
              {sections.map((s) => (
                <li key={s.id}>
                  <button
                    type="button"
                    className={styles.railLink}
                    data-sub={s.sub || undefined}
                    aria-current={active === s.id ? "location" : undefined}
                    onClick={() => {
                      if (s.id === "response") setResponseOpen(true);
                      scrollToSection(s.id);
                    }}
                  >
                    {s.title}
                  </button>
                </li>
              ))}
            </ul>
          </ScrollArea>
          <p className={styles.status}>
            <span className={styles.statusDot} aria-hidden="true" />
            All systems normal
          </p>
        </aside>
      </div>
    </div>
  );
}

// ─── Quickstart ───────────────────────────────────────────────────────────────

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section className={styles.section}>
      <h2 id={sectionId(id)} className={styles.h2}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function ParamTerm({ name, type, where, required }: { name: string; type: string; where: string; required?: boolean }) {
  return (
    <span className={styles.param}>
      <code className={styles.paramName}>{name}</code>
      <span className={styles.paramMeta}>
        {type}, {where}
        {required && <span className={styles.required}> · required</span>}
      </span>
    </span>
  );
}

interface QuickstartProps {
  step: number;
  onStep: (step: number) => void;
  responseOpen: boolean;
  onResponseOpen: (open: boolean) => void;
  go: (id: string, section?: string) => void;
}

function Quickstart({ step, onStep, responseOpen, onResponseOpen, go }: QuickstartProps) {
  const icon = useAppIcon();
  const toast = useToastManager();

  return (
    <>
      <Section id="before" title="Before you start">
        <Alert variant="info" title="You'll need a paired Pod, or the sandbox">
          Any Pod 2 or Pod Max on firmware 3.2 or later works. No hardware yet? Use the sandbox garden{" "}
          <code>gdn_sandbox</code>, which returns live readings from a Pod in our office.
        </Alert>
      </Section>

      <Section id="setup" title="Set up in three steps">
        <Steps
          size="sm"
          step={step}
          onStepChange={onStep}
          onStepComplete={() =>
            toast.add({ title: "Quickstart complete", description: "Your key works and your Pod is talking.", type: "success" })
          }
          className={styles.steps}
          steps={[
            {
              title: "Create a key",
              content: (
                <div className={styles.stepPanel}>
                  <p className={styles.para}>
                    In the Mossway dashboard, open Settings, then Developers, then API keys. Or press{" "}
                    <Kbd keys={["mod", "k"]} size="sm" /> in the dashboard and type “keys” to jump straight there.
                  </p>
                  <p className={styles.para}>
                    Choose New key, name it after the app that will use it, and keep the <code>readings:read</code>{" "}
                    scope. Then put it in a <code>.env</code> file beside your code:
                  </p>
                  <Code code={ENV_FILE} language="sh" title=".env" />
                  <p className={styles.note}>Test keys start with mw_test_ and only see the sandbox. Never commit this file.</p>
                </div>
              ),
            },
            {
              title: "Install the SDK",
              content: (
                <div className={styles.stepPanel}>
                  <p className={styles.para}>The SDK runs on Node 18 and later, Deno and Bun. Use whichever package manager your project does.</p>
                  <Tabs
                    size="small"
                    variant="bordered"
                    tabs={(Object.keys(INSTALL) as (keyof typeof INSTALL)[]).map((manager) => ({
                      value: manager,
                      label: manager,
                      content: <Code code={INSTALL[manager]} language="sh" variant="terminal" />,
                    }))}
                  />
                </div>
              ),
            },
            {
              title: "Make a request",
              content: (
                <div className={styles.stepPanel}>
                  <p className={styles.para}>
                    Save this as <code>readings.ts</code> and run it with <code>npx tsx readings.ts</code>.
                  </p>
                  <Code code={FIRST_REQUEST} language="ts" title="readings.ts" lineNumbers highlightLines="5-7" />
                  <p className={styles.para}>
                    You should see <code>Soil moisture: 42%</code>, the Pod's last reading from the past ten minutes.
                  </p>
                </div>
              ),
            },
          ]}
          completedContent={
            <div className={styles.done}>
              <span className={styles.doneIcon} aria-hidden="true">
                <Icon name={icon("success")} size={20} />
              </span>
              <div>
                <p className={styles.doneTitle}>You're connected</p>
                <p className={styles.doneText}>
                  Your key works and your Pod is talking. The request below is what the SDK sent, if you'd rather call the API
                  directly.
                </p>
              </div>
            </div>
          }
        />
      </Section>

      <Section id="request" title="Read the latest reading">
        <p className={styles.para}>
          The SDK call is a thin wrapper over one HTTP request. Here it is with curl, so you can try it from a
          terminal. Copy it, paste it with <Kbd keys={["mod", "v"]} size="sm" />, and press{" "}
          <Kbd keys={["enter"]} size="sm" />.
        </p>
        <Code code={CURL_REQUEST} language="sh" title="GET /v2/gardens/{garden_id}/readings/latest" />

        <h3 id={sectionId("parameters")} className={styles.h3}>
          Parameters
        </h3>
        <DescriptionList
          divided
          className={styles.params}
          items={[
            {
              term: <ParamTerm name="garden_id" type="string" where="path" required />,
              details: "The garden to read, such as gdn_8Kq2Lw. List yours with GET /v2/gardens.",
            },
            {
              term: <ParamTerm name="sensors" type="string[]" where="query" />,
              details: "Which values to return: any of moisture, light, temperature and nutrients. Defaults to all four.",
            },
            {
              term: <ParamTerm name="pod" type="string" where="query" />,
              details: "Read one Pod, such as pod_3, instead of the garden's most recent reading.",
            },
            {
              term: <ParamTerm name="units" type="string" where="query" />,
              details: "metric or imperial. Changes temperature only. Defaults to metric.",
            },
          ]}
        />

        <h3 id={sectionId("response")} className={styles.h3}>
          Response
        </h3>
        <p className={styles.para}>
          Returns a reading object. <code>moisture</code> is a percentage of the probe's range, and{" "}
          <code>taken_at</code> is always UTC.
        </p>
        <Collapsible open={responseOpen} onOpenChange={onResponseOpen} className={styles.response}>
          <CollapsibleTrigger className={styles.responseTrigger}>
            <Icon name={icon("chevronRight")} size={16} className={styles.responseChevron} />
            Example response
            <span className={styles.responseStatus}>200 OK</span>
          </CollapsibleTrigger>
          <CollapsibleContent className={styles.responseBody}>
            <Code code={EXAMPLE_RESPONSE} language="json" />
          </CollapsibleContent>
        </Collapsible>
      </Section>

      <Section id="rate-limits" title="Rate limits">
        <Alert variant="warning" title="Test keys allow 60 requests a minute">
          Live keys allow 600. Past the limit the API answers 429 Too Many Requests with a Retry-After header, and the SDK
          waits and retries once for you. Readings only change every ten minutes, so poll no faster than that, or use
          webhooks.
        </Alert>
      </Section>

      <Section id="next" title="Next steps">
        <ul className={styles.nextList}>
          {[
            { id: "schedules", icon: "sun" as const, title: "Set a light schedule", text: "Change when a Pod's light comes on, and for how long." },
            { id: "webhooks", icon: "zap" as const, title: "Get readings pushed to you", text: "Subscribe to reading.created instead of polling." },
            { id: "authentication", icon: "lock" as const, title: "Go live", text: "Swap your test key for a live one with the scopes it needs." },
          ].map((n) => (
            <li key={n.id}>
              <button type="button" className={styles.nextCard} onClick={() => go(n.id)}>
                <span className={styles.nextIcon} aria-hidden="true">
                  <Icon name={icon(n.icon)} size={18} />
                </span>
                <span className={styles.nextText}>
                  <span className={styles.nextTitle}>{n.title}</span>
                  <span className={styles.nextDesc}>{n.text}</span>
                </span>
                <Icon name={icon("chevronRight")} size={16} className={styles.nextChevron} />
              </button>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}

// ─── Every other page ─────────────────────────────────────────────────────────

function ReferencePage({ doc }: { doc: DocPage }) {
  const [method, path] = doc.endpoint?.split(" ") ?? [];
  return (
    <>
      {method && path && (
        <p className={styles.endpoint}>
          <Tag size="sm" variant={method === "GET" ? "info" : "success"} appearance="subtle">
            {method}
          </Tag>
          <code>{path}</code>
        </p>
      )}
      {doc.sections.map((s) => (
        <Section key={s.id} id={s.id} title={s.title}>
          {s.paragraphs.map((p) => (
            <p key={p} className={styles.para}>
              {p}
            </p>
          ))}
          {s.code && (
            <Code
              code={s.code.code}
              language={s.code.language}
              title={s.code.title}
              variant={s.code.language === "sh" ? "terminal" : "default"}
            />
          )}
        </Section>
      ))}
    </>
  );
}
