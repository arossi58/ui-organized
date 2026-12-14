import type { ExampleId } from "../../state/themeState";
import type { AppIcon } from "./icons";

export type PageGroup = "workspace" | "sites" | "brand" | "settings";

export interface ExamplePage {
  id: ExampleId;
  label: string;
  icon: AppIcon;
  group: PageGroup;
  /** Words the command menu should also find the page by. */
  keywords?: string[];
  /**
   * The page fills the main area's height and scrolls inside itself, the way a
   * helpdesk or mail client does, instead of growing and scrolling the page.
   */
  fill?: boolean;
}

/** Every page of the example app, in sidebar order. */
export const PAGES: ExamplePage[] = [
  { id: "overview", label: "Overview", icon: "overview", group: "workspace", keywords: ["dashboard", "home"] },
  { id: "analytics", label: "Analytics", icon: "analytics", group: "workspace", keywords: ["traffic", "customers", "charts"] },
  { id: "reports", label: "Reports", icon: "reports", group: "workspace", keywords: ["finance", "forecast", "charts"] },
  { id: "orders", label: "Orders", icon: "orders", group: "workspace", keywords: ["table", "fulfilment"] },
  { id: "inbox", label: "Inbox", icon: "inbox", group: "workspace", keywords: ["support", "tickets"], fill: true },
  { id: "schedule", label: "Schedule", icon: "schedule", group: "workspace", keywords: ["calendar", "events"] },
  { id: "projects", label: "Projects", icon: "grid", group: "workspace", keywords: ["kanban", "board", "tasks", "to-do", "todo"] },
  { id: "store", label: "Store", icon: "store", group: "sites", keywords: ["shop", "products", "ecommerce", "cart", "checkout"] },
  { id: "landing", label: "Landing page", icon: "landing", group: "sites", keywords: ["marketing", "website"] },
  { id: "about", label: "About", icon: "users", group: "sites", keywords: ["company", "team", "story"] },
  { id: "contact", label: "Contact", icon: "mail", group: "sites", keywords: ["support", "locations", "demo", "form"] },
  { id: "get-started", label: "Get started", icon: "rocket", group: "sites", keywords: ["onboarding", "setup", "wizard", "steps"] },
  { id: "blog", label: "Blog", icon: "blog", group: "sites", keywords: ["journal", "posts"] },
  { id: "work", label: "Work", icon: "image", group: "sites", keywords: ["portfolio", "case studies", "projects", "customers"] },
  { id: "events", label: "Events", icon: "mapPin", group: "sites", keywords: ["workshops", "open days", "countdown", "register"] },
  { id: "careers", label: "Careers", icon: "bookmark", group: "sites", keywords: ["jobs", "hiring", "openings", "roles"] },
  { id: "changelog", label: "Changelog", icon: "archive", group: "sites", keywords: ["releases", "what's new", "updates", "versions"] },
  { id: "links", label: "Links", icon: "link", group: "sites", keywords: ["link in bio", "social", "profile"] },
  { id: "status", label: "Status", icon: "wifi", group: "sites", keywords: ["uptime", "incidents", "outage", "maintenance", "services"] },
  { id: "sign-in", label: "Sign in", icon: "key", group: "sites", keywords: ["login", "sign up", "password", "reset", "verify", "auth"], fill: true },
  { id: "docs", label: "Docs", icon: "docs", group: "sites", keywords: ["developers", "api", "help"] },
  { id: "not-found", label: "Not found", icon: "compass", group: "sites", keywords: ["404", "error", "missing", "status"] },
  { id: "style-guide", label: "Style guide", icon: "styleGuide", group: "brand", keywords: ["brand", "tokens", "type"] },
  { id: "settings-profile", label: "Profile", icon: "user", group: "settings" },
  { id: "settings-workspace", label: "Workspace", icon: "workspace", group: "settings" },
  { id: "settings-security", label: "Security", icon: "security", group: "settings", keywords: ["password", "2fa"] },
  { id: "settings-billing", label: "Billing", icon: "billing", group: "settings", keywords: ["plan", "invoices"] },
  { id: "settings-notifications", label: "Notifications", icon: "notifications", group: "settings" },
];

export const GROUP_LABELS: Record<PageGroup, string> = {
  workspace: "Workspace",
  sites: "Sites",
  brand: "Brand",
  settings: "Settings",
};

export function pageById(id: ExampleId): ExamplePage {
  return PAGES.find((p) => p.id === id) ?? PAGES[0]!;
}
