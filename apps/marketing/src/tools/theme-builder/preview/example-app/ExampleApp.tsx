import {
  Fragment,
  Suspense,
  lazy,
  memo,
  useEffect,
  useId,
  useMemo,
  useState,
  type ComponentType,
} from "react";
import {
  AppHeader,
  AppShell,
  Avatar,
  AvatarLabel,
  Button,
  CommandMenu,
  Icon,
  Item,
  ItemGroup,
  Kbd,
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
  NavItem,
  NavSubItem,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Sidebar,
  Spinner,
  ToastProvider,
  TooltipProvider,
  Tour,
  useNavContext,
  type CommandMenuItem,
  type TourStep,
} from "@ui-organized/react";
import { PreviewOverlayProvider } from "@ui-organized/react/preview";
import { useBuilderStore, type ExampleId } from "../../state/themeState";
import { ExampleFrameContext } from "./frame";
import { useAppIcon } from "./icons";
import { COMPANY, ME } from "./data";
import { personPhoto } from "./photos";
import { GROUP_LABELS, PAGES, pageById, type PageGroup } from "./pages";
import styles from "./ExampleApp.module.css";

// ─── Pages ────────────────────────────────────────────────────────────────────
// Split per page: the charts and the data table are the heaviest parts of the
// builder, and only the page on screen needs them.

const named = <K extends string>(load: () => Promise<Record<K, ComponentType>>, name: K) =>
  lazy(() => load().then((m) => ({ default: m[name] })));

const PAGE_COMPONENTS: Record<ExampleId, ComponentType> = {
  overview: named(() => import("./pages/OverviewPage"), "OverviewPage"),
  analytics: named(() => import("./pages/AnalyticsPage"), "AnalyticsPage"),
  reports: named(() => import("./pages/ReportsPage"), "ReportsPage"),
  orders: named(() => import("./pages/OrdersPage"), "OrdersPage"),
  inbox: named(() => import("./pages/InboxPage"), "InboxPage"),
  schedule: named(() => import("./pages/SchedulePage"), "SchedulePage"),
  projects: named(() => import("./pages/ProjectsPage"), "ProjectsPage"),
  store: named(() => import("./pages/StorePage"), "StorePage"),
  landing: named(() => import("./pages/LandingPage"), "LandingPage"),
  about: named(() => import("./pages/AboutPage"), "AboutPage"),
  contact: named(() => import("./pages/ContactPage"), "ContactPage"),
  "get-started": named(() => import("./pages/GetStartedPage"), "GetStartedPage"),
  blog: named(() => import("./pages/BlogPage"), "BlogPage"),
  work: named(() => import("./pages/WorkPage"), "WorkPage"),
  events: named(() => import("./pages/EventsPage"), "EventsPage"),
  careers: named(() => import("./pages/CareersPage"), "CareersPage"),
  changelog: named(() => import("./pages/ChangelogPage"), "ChangelogPage"),
  links: named(() => import("./pages/LinksPage"), "LinksPage"),
  status: named(() => import("./pages/StatusPage"), "StatusPage"),
  "sign-in": named(() => import("./pages/SignInPage"), "SignInPage"),
  docs: named(() => import("./pages/DocsPage"), "DocsPage"),
  "not-found": named(() => import("./pages/NotFoundPage"), "NotFoundPage"),
  "style-guide": named(() => import("./pages/StyleGuidePage"), "StyleGuidePage"),
  "settings-profile": named(() => import("./pages/settings/ProfileSettings"), "ProfileSettings"),
  "settings-workspace": named(() => import("./pages/settings/WorkspaceSettings"), "WorkspaceSettings"),
  "settings-security": named(() => import("./pages/settings/SecuritySettings"), "SecuritySettings"),
  "settings-billing": named(() => import("./pages/settings/BillingSettings"), "BillingSettings"),
  "settings-notifications": named(() => import("./pages/settings/NotificationSettings"), "NotificationSettings"),
};

/** Below this preview width the app's sidebar folds to an icon rail. */
const RAIL_BELOW = 1040;

// ─── Brand ────────────────────────────────────────────────────────────────────

function Logo() {
  const icon = useAppIcon();
  return (
    <span className={styles.logo}>
      <span className={styles.logoMark} aria-hidden="true">
        <Icon name={icon("leaf")} size={16} />
      </span>
      <span className={styles.logoText}>{COMPANY.name}</span>
    </span>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

/** A group heading; on the icon rail only its rule shows, as the label has nothing to align to. */
function NavGroupHeading({ label }: { label: string }) {
  const { collapsed } = useNavContext();
  return (
    <div className={styles.navGroup} role="presentation">
      {!collapsed && <span className={styles.navGroupLabel}>{label}</span>}
    </div>
  );
}

function AppSidebar({ collapsed, onCollapsedChange }: { collapsed: boolean; onCollapsedChange: (c: boolean) => void }) {
  const icon = useAppIcon();
  const active = useBuilderStore((s) => s.activeExample);
  const go = useBuilderStore((s) => s.setActiveExample);
  const inSettings = active.startsWith("settings-");
  const [settingsOpen, setSettingsOpen] = useState(inSettings);

  // Arriving on a settings page from anywhere else (the command menu, a link)
  // opens the group, so the current page is never hidden in a closed one.
  useEffect(() => {
    if (inSettings) setSettingsOpen(true);
  }, [inSettings]);

  const groups: PageGroup[] = ["workspace", "sites", "brand"];

  return (
    <Sidebar
      data-tour="nav"
      navLabel="Mossway"
      collapsible
      collapsed={collapsed}
      onCollapsedChange={onCollapsedChange}
      footer={
        collapsed ? (
          <Avatar name={ME.name} src={personPhoto(ME.name)} size="sm" status={ME.status} statusLabel="Online" />
        ) : (
          <AvatarLabel name={ME.name} src={personPhoto(ME.name)} description={ME.email} size="sm" status={ME.status} statusLabel="Online" />
        )
      }
    >
      {groups.map((group) => (
        <Fragment key={group}>
          {group !== "workspace" && <NavGroupHeading label={GROUP_LABELS[group]} />}
          {PAGES.filter((p) => p.group === group).map((page) => (
            <NavItem
              key={page.id}
              label={page.label}
              icon={icon(page.icon)}
              selected={active === page.id}
              onClick={() => go(page.id)}
            />
          ))}
        </Fragment>
      ))}

      <NavGroupHeading label="Account" />
      <NavItem
        label="Settings"
        icon={icon("settings")}
        selected={inSettings && collapsed}
        expanded={settingsOpen}
        onExpandedChange={setSettingsOpen}
        onClick={() => {
          if (!inSettings) go("settings-profile");
        }}
      >
        {PAGES.filter((p) => p.group === "settings").map((page) => (
          <NavSubItem
            key={page.id}
            label={page.label}
            selected={active === page.id}
            onClick={() => go(page.id)}
          />
        ))}
      </NavItem>
    </Sidebar>
  );
}

// ─── Header ───────────────────────────────────────────────────────────────────

const NOTIFICATIONS = [
  { id: "n1", title: "Order #10482 is ready to ship", time: "4 min ago", icon: "orders" as const },
  { id: "n2", title: "Livia Soprano replied to ticket MW-2291", time: "22 min ago", icon: "chat" as const },
  { id: "n3", title: "Soil Sensor is out of stock", time: "1 hr ago", icon: "warning" as const },
];

function NotificationsPopover() {
  const icon = useAppIcon();
  return (
    <Popover>
      <PopoverTrigger
        render={<Button intent="ghost" size="sm" icon={icon("notifications")} aria-label="Notifications, 3 unread" />}
      />
      <PopoverContent align="end" className={styles.notifications}>
        <PopoverTitle className={styles.notificationsTitle}>Notifications</PopoverTitle>
        <ItemGroup divided>
          {NOTIFICATIONS.map((n) => (
            <Item key={n.id} size="sm" icon={icon(n.icon)} title={n.title} description={n.time} />
          ))}
        </ItemGroup>
      </PopoverContent>
    </Popover>
  );
}

function AppTopBar({ onSearch, onTour }: { onSearch: () => void; onTour: () => void }) {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);

  return (
    <AppHeader
      // In the header, not the sidebar: the header spans the app's full width
      // above the rail, which is where a product's mark sits.
      logo={<Logo />}
      actions={
        <div className={styles.headerActions}>
          <button type="button" className={styles.searchButton} onClick={onSearch} data-tour="search">
            <Icon name={icon("search")} size={16} />
            <span className={styles.searchLabel}>Search Mossway</span>
            <Kbd keys={["mod", "k"]} size="sm" />
          </button>

          <NotificationsPopover />

          <Menu>
            <MenuTrigger render={<Button intent="ghost" size="sm" icon={icon("help")} aria-label="Help" />} />
            <MenuContent align="end">
              <MenuItem icon={icon("compass")} onSelect={onTour}>
                Take a tour
              </MenuItem>
              <MenuItem icon={icon("docs")} onSelect={() => go("docs")}>
                Read the docs
              </MenuItem>
              <MenuItem icon={icon("chat")} onSelect={() => go("inbox")}>
                Contact support
              </MenuItem>
            </MenuContent>
          </Menu>

          <Menu>
            <MenuTrigger
              className={styles.avatarTrigger}
              aria-label={`Account: ${ME.name}`}
            >
              <Avatar name={ME.name} src={personPhoto(ME.name)} size="sm" />
            </MenuTrigger>
            <MenuContent align="end">
              <MenuGroup>
                <MenuGroupLabel>{ME.email}</MenuGroupLabel>
                <MenuItem icon={icon("user")} onSelect={() => go("settings-profile")}>
                  Profile
                </MenuItem>
                <MenuItem icon={icon("billing")} onSelect={() => go("settings-billing")}>
                  Billing
                </MenuItem>
              </MenuGroup>
              <MenuSeparator />
              <MenuItem icon={icon("logout")} onSelect={() => go("sign-in")}>
                Sign out
              </MenuItem>
            </MenuContent>
          </Menu>
        </div>
      }
    />
  );
}

// ─── Command menu and tour ────────────────────────────────────────────────────

function useCommands(): CommandMenuItem[] {
  const icon = useAppIcon();
  return useMemo(
    () => [
      ...PAGES.map((p) => ({
        value: `page:${p.id}`,
        label: p.group === "settings" ? `Settings: ${p.label}` : p.label,
        group: "Go to",
        icon: icon(p.icon),
        keywords: p.keywords,
      })),
      { value: "action:new-order", label: "Create order", group: "Actions", icon: icon("plus"), shortcut: ["mod", "shift", "o"] },
      { value: "action:new-event", label: "Schedule event", group: "Actions", icon: icon("schedule") },
      { value: "action:invite", label: "Invite teammate", group: "Actions", icon: icon("users"), keywords: ["team", "member"] },
    ],
    [icon],
  );
}

function tourTarget(frame: HTMLElement | null, name: string) {
  return () => frame?.querySelector<HTMLElement>(`[data-tour="${name}"]`) ?? null;
}

function useTourSteps(frame: HTMLElement | null): TourStep[] {
  return useMemo(
    () => [
      {
        id: "welcome",
        title: "Welcome to Mossway",
        description: "A quick look round the workspace. It takes three steps.",
        // Every action named: the documented default of "next" is not applied.
        actions: [{ label: "Skip", action: "skip" }, { label: "Start", action: "next" }],
      },
      {
        id: "nav",
        title: "Everything in one place",
        description: "Run the business from Workspace, and edit the store, site, blog and docs under Sites.",
        target: tourTarget(frame, "nav"),
        placement: "right",
      },
      {
        id: "search",
        title: "Jump anywhere",
        description: "Search finds any page or action. Press ⌘K from anywhere.",
        target: tourTarget(frame, "search"),
        placement: "bottom",
        actions: [{ label: "Back", action: "prev" }, { label: "Done", action: "dismiss" }],
      },
    ],
    [frame],
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

function PageFallback() {
  return (
    <div className={styles.loading} role="status">
      <Spinner size="md" decorative />
      Loading…
    </div>
  );
}

function ExampleShell({ frame }: { frame: HTMLElement }) {
  const active = useBuilderStore((s) => s.activeExample);
  const go = useBuilderStore((s) => s.setActiveExample);
  const mainId = useId();
  const [commandOpen, setCommandOpen] = useState(false);
  const [tourStep, setTourStep] = useState<string | null>(null);
  const commands = useCommands();
  const tourSteps = useTourSteps(frame);

  // Folds to the rail when the preview is narrow, and opens again when it
  // widens. A click on the toggle wins until the width next crosses the line.
  const [collapsed, setCollapsed] = useState(() => frame.clientWidth < RAIL_BELOW);
  useEffect(() => {
    let narrow = frame.clientWidth < RAIL_BELOW;
    const observer = new ResizeObserver(([entry]) => {
      const nowNarrow = (entry?.contentRect.width ?? 0) < RAIL_BELOW;
      if (nowNarrow !== narrow) {
        narrow = nowNarrow;
        setCollapsed(nowNarrow);
      }
    });
    observer.observe(frame);
    return () => observer.disconnect();
  }, [frame]);

  // A new page starts at its top, as it would after a navigation.
  useEffect(() => {
    document.getElementById(mainId)?.scrollTo({ top: 0 });
  }, [active, mainId]);

  // An id the app has no page for (a stale link, a command it no longer has)
  // gets the site's own "page not found", as a route that matches nothing would.
  const Page = PAGE_COMPONENTS[active] ?? PAGE_COMPONENTS["not-found"];

  return (
    <AppShell
      className={styles.shell}
      layout="rail"
      scroll="main"
      mainId={mainId}
      header={<AppTopBar onSearch={() => setCommandOpen(true)} onTour={() => setTourStep("welcome")} />}
      sidebar={<AppSidebar collapsed={collapsed} onCollapsedChange={setCollapsed} />}
    >
      <div className={`${styles.page} ${pageById(active).fill ? styles.pageFill : ""}`} data-tour="page">
        <Suspense fallback={<PageFallback />}>
          <Page />
        </Suspense>
      </div>

      <CommandMenu
        items={commands}
        open={commandOpen}
        onOpenChange={setCommandOpen}
        hotkey="mod+k"
        label="Search Mossway"
        placeholder="Search pages and actions…"
        onSelect={(value) => {
          if (value.startsWith("page:")) go(value.slice("page:".length) as ExampleId);
          else if (value === "action:new-order") go("orders");
          else if (value === "action:new-event") go("schedule");
          else if (value === "action:invite") go("settings-workspace");
        }}
      />
      <Tour steps={tourSteps} stepId={tourStep} onStepChange={setTourStep} size="sm" />
    </AppShell>
  );
}

/**
 * The example app the theme builder's preview always shows: Mossway's
 * workspace, with its own sidebar of pages that are each a different kind of
 * site. Between them they use every component in the design system, which
 * `coverage.test.ts` holds them to.
 *
 * Memoised and prop-free: a theme edit re-renders the preview around it to
 * rewrite its custom properties, and the app itself has nothing to redo.
 */
export const ExampleApp = memo(function ExampleApp() {
  // State, not a ref: Ark reads an overlay's `container` once, keyed on the ref
  // object, so the providers mount only after the frame exists.
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const frameRef = useMemo(() => (frame ? { current: frame } : undefined), [frame]);

  return (
    <div ref={setFrame} className={styles.frame}>
      {frame && frameRef && (
        <ExampleFrameContext.Provider value={frame}>
          <PreviewOverlayProvider contain={false} container={frameRef}>
            <TooltipProvider>
              <ToastProvider>
                <ExampleShell frame={frame} />
              </ToastProvider>
            </TooltipProvider>
          </PreviewOverlayProvider>
        </ExampleFrameContext.Provider>
      )}
    </div>
  );
});
