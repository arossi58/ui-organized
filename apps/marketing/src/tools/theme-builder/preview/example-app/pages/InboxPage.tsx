import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type RefObject,
} from "react";
import {
  Attachment,
  Avatar,
  Button,
  Chip,
  Combobox,
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroupLabel,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  ChipSegment,
  DescriptionList,
  Divider,
  Editable,
  EmptyState,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Icon,
  Item,
  ItemGroup,
  Kbd,
  Marker,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuTrigger,
  PageHeader,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  ScrollArea,
  SearchInput,
  Select,
  Spinner,
  Splitter,
  Tag,
  TagsInput,
  TextArea,
  Toggle,
  ToggleGroup,
  Toolbar,
  useToastManager,
} from "@ui-organized/react";
import { useBuilderStore } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import { ME, TEAM, customerById, type Customer } from "../data";
import { personPhoto } from "../photos";
import {
  CHANNELS,
  NOW,
  PRIORITIES,
  PRIORITY_LABELS,
  SAVED_REPLIES,
  STATUS_LABELS,
  TICKETS,
  type Ticket,
  type TicketAttachment,
  type TicketMessage,
  type TicketPriority,
  type TicketStatus,
} from "./InboxPage.data";
import styles from "./InboxPage.module.css";

const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

// ─── Dates ────────────────────────────────────────────────────────────────────
// Ticket times are local wall-clock strings (`2026-11-30T10:18`), read as
// calendar values so no reader's time zone moves them.

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parts(iso: string) {
  const [date = "", time = ""] = iso.split("T");
  const [y, m, d] = date.split("-").map(Number);
  const utc = new Date(Date.UTC(y!, m! - 1, d!));
  return {
    y: y!,
    m: m!,
    d: d!,
    time: time.slice(0, 5),
    day: utc.getUTCDay(),
    serial: utc.getTime() / 86_400_000,
  };
}

const TODAY = parts(NOW);

/** For the ticket list: `10:18` today, `Sat` this week, `26 Nov` before that. */
function listTime(iso: string): string {
  const p = parts(iso);
  const ago = TODAY.serial - p.serial;
  if (ago === 0) return p.time;
  if (ago < 6) return WEEKDAYS[p.day]!;
  return `${p.d} ${MONTHS[p.m - 1]}`;
}

/** For a message: `Today, 10:18`, `Yesterday, 19:12`, `Sat 28 Nov, 19:12`. */
function threadTime(iso: string): string {
  const p = parts(iso);
  const ago = TODAY.serial - p.serial;
  if (ago === 0) return `Today, ${p.time}`;
  if (ago === 1) return `Yesterday, ${p.time}`;
  return `${WEEKDAYS[p.day]} ${p.d} ${MONTHS[p.m - 1]}, ${p.time}`;
}

function monthYear(isoDate: string): string {
  const p = parts(isoDate);
  return `${MONTHS_LONG[p.m - 1]} ${p.y}`;
}

/** The wall-clock time a reply sent now carries: the page's 10:40, then a minute on per message. */
function nowStamp(offset: number): string {
  const [h, m] = TODAY.time.split(":").map(Number);
  const total = h! * 60 + m! + offset;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${NOW.slice(0, 10)}T${hh}:${mm}`;
}

const lastActivity = (t: Ticket) => t.entries[t.entries.length - 1]?.at ?? "";

/** The latest message, as one line for the list: "Hana: Hi Isabel, thanks for…". */
function previewOf(ticket: Ticket, customer: Customer): string {
  const messages = ticket.entries.filter((e): e is TicketMessage => e.type === "message");
  const last = messages[messages.length - 1];
  if (!last) return "";
  const text = last.body.join(" ");
  if (last.author === "customer") return text;
  const who = authorOf(last, customer).name.split(" ")[0];
  return `${last.internal ? `Note from ${who}` : who}: ${text}`;
}

// ─── People ───────────────────────────────────────────────────────────────────

function teammate(id: string | null) {
  return TEAM.find((m) => m.id === id) ?? null;
}

function authorOf(message: TicketMessage, customer: Customer) {
  if (message.author === "customer") return { name: customer.name, role: "Customer" };
  const member = teammate(message.author);
  return { name: member?.name ?? "Mossway", role: member?.role ?? "Team" };
}

// ─── Views and filters ────────────────────────────────────────────────────────

type View = "open" | "mine" | "unassigned" | "solved";

const VIEWS: Record<View, { label: string; test: (t: Ticket) => boolean }> = {
  open: { label: "All open", test: (t) => t.status !== "solved" },
  mine: { label: "Assigned to me", test: (t) => t.status !== "solved" && t.assignee === ME.id },
  unassigned: { label: "Unassigned", test: (t) => t.status !== "solved" && t.assignee === null },
  solved: { label: "Solved", test: (t) => t.status === "solved" },
};

const VIEW_ORDER: View[] = ["open", "mine", "unassigned", "solved"];

type FilterField = "priority" | "channel" | "label";

interface Filter {
  id: string;
  field: FilterField;
  values: string[];
}

const FIELD_LABELS: Record<FilterField, string> = {
  priority: "Priority",
  channel: "Channel",
  label: "Label",
};

const INITIAL_FILTERS: Filter[] = [
  { id: "f-priority", field: "priority", values: ["urgent", "high", "normal"] },
];

function fieldOptions(field: FilterField, tickets: Ticket[]): { value: string; label: string }[] {
  if (field === "priority") return PRIORITIES.map((p) => ({ value: p, label: PRIORITY_LABELS[p] }));
  if (field === "channel") return CHANNELS.map((c) => ({ value: c, label: c }));
  const labels = [...new Set(tickets.flatMap((t) => t.labels))].sort((a, b) => a.localeCompare(b));
  return labels.map((l) => ({ value: l, label: l }));
}

function matches(ticket: Ticket, filter: Filter): boolean {
  // A filter with nothing chosen yet is incomplete and narrows nothing.
  if (filter.values.length === 0) return true;
  if (filter.field === "priority") return filter.values.includes(ticket.priority);
  if (filter.field === "channel") return filter.values.includes(ticket.channel);
  return ticket.labels.some((l) => filter.values.includes(l));
}

function matchesQuery(ticket: Ticket, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const customer = customerById(ticket.customerId);
  return [ticket.id, ticket.subject, customer.name, customer.email].some((s) =>
    s.toLowerCase().includes(q),
  );
}

// ─── Layout ───────────────────────────────────────────────────────────────────

/** Below this width the two panes take turns: the list, then a thread with a way back. */
const SPLIT_FROM = 860;
const PANE_SIZES = [38, 62];

function useWidth(ref: RefObject<HTMLElement | null>): number | null {
  const [width, setWidth] = useState<number | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry?.borderBoxSize?.[0]?.inlineSize ?? el.getBoundingClientRect().width),
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}

const PRIORITY_TAG: Partial<Record<TicketPriority, "error" | "caution">> = {
  urgent: "error",
  high: "caution",
};

function PriorityTag({ priority }: { priority: TicketPriority }) {
  const variant = PRIORITY_TAG[priority];
  if (!variant) return null;
  return (
    <Tag size="sm" variant={variant} appearance="subtle">
      {PRIORITY_LABELS[priority]}
    </Tag>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const FIRST_TICKET = "MW-2291";

export function InboxPage() {
  const icon = useAppIcon();
  const rootRef = useRef<HTMLDivElement>(null);
  const width = useWidth(rootRef);
  const split = width === null || width >= SPLIT_FROM;

  const [tickets, setTickets] = useState<Ticket[]>(() =>
    TICKETS.map((t) => (t.id === FIRST_TICKET ? { ...t, unread: false } : t)),
  );
  const [selectedId, setSelectedId] = useState<string | null>(FIRST_TICKET);
  // On a narrow page the list and the thread take turns.
  const [showThread, setShowThread] = useState(false);
  const [view, setView] = useState<View>("open");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filter[]>(INITIAL_FILTERS);
  const [openFilter, setOpenFilter] = useState<string | null>(null);

  const inView = useMemo(() => tickets.filter(VIEWS[view].test), [tickets, view]);
  const visible = useMemo(
    () =>
      inView
        .filter((t) => filters.every((f) => matches(t, f)) && matchesQuery(t, query))
        .sort((a, b) => lastActivity(b).localeCompare(lastActivity(a))),
    [inView, filters, query],
  );
  const selected = tickets.find((t) => t.id === selectedId) ?? null;

  const select = (id: string) => {
    setSelectedId(id);
    setShowThread(true);
    setTickets((ts) => ts.map((t) => (t.id === id && t.unread ? { ...t, unread: false } : t)));
  };

  const updateTicket = (id: string, change: (t: Ticket) => Ticket) =>
    setTickets((ts) => ts.map((t) => (t.id === id ? change(t) : t)));

  const addFilter = (field: FilterField) => {
    const id = `f-${field}`;
    setFilters((fs) => [...fs, { id, field, values: [] }]);
    // Open its values straight away, once the Add filter menu has closed and
    // handed focus back.
    window.setTimeout(() => setOpenFilter(id), 0);
  };

  const toggleFilterValue = (id: string, value: string, on: boolean) =>
    setFilters((fs) =>
      fs.map((f) =>
        f.id === id
          ? { ...f, values: on ? [...f.values, value] : f.values.filter((v) => v !== value) }
          : f,
      ),
    );

  const clearFilters = () => {
    setFilters([]);
    setQuery("");
  };

  const counts = useMemo(
    () =>
      Object.fromEntries(
        VIEW_ORDER.map((v) => [v, tickets.filter(VIEWS[v].test).length]),
      ) as Record<View, number>,
    [tickets],
  );

  // ── The list pane ──────────────────────────────────────────────────────────

  const listPane = (
    <section className={styles.listPane} aria-labelledby="inbox-tickets-heading">
      <h2 id="inbox-tickets-heading" className={styles.srOnly}>
        Tickets
      </h2>
      <div className={styles.listHeader}>
        <div className={styles.listHeaderRow}>
          <Select
            variant="ghost"
            size="sm"
            label="View"
            value={view}
            onValueChange={(v) => setView(v as View)}
            options={VIEW_ORDER.map((v) => ({
              value: v,
              label: `${VIEWS[v].label} (${counts[v]})`,
            }))}
          />
          <Menu>
            <MenuTrigger
              render={
                <Button intent="ghost" size="sm" icon={icon("filter")}>
                  Filter
                </Button>
              }
            />
            <MenuContent align="end">
              <MenuGroup>
                <MenuGroupLabel>Add a filter</MenuGroupLabel>
                {(Object.keys(FIELD_LABELS) as FilterField[]).map((field) => (
                  <MenuItem
                    key={field}
                    disabled={filters.some((f) => f.field === field)}
                    onSelect={() => addFilter(field)}
                  >
                    {FIELD_LABELS[field]}
                  </MenuItem>
                ))}
              </MenuGroup>
            </MenuContent>
          </Menu>
        </div>
        <SearchInput
          size="sm"
          aria-label="Search tickets"
          placeholder="Search by customer, subject or ID"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onClear={() => setQuery("")}
        />
        {filters.length > 0 && (
          <div className={styles.chips} role="group" aria-label="Active filters">
            {filters.map((filter) => {
              const options = fieldOptions(filter.field, tickets);
              const chosen = options.filter((o) => filter.values.includes(o.value));
              const label = FIELD_LABELS[filter.field];
              return (
                <Chip
                  key={filter.id}
                  label={label}
                  operator={chosen.length > 1 ? "is any of" : "is"}
                  selected={openFilter === filter.id}
                  incomplete={chosen.length === 0}
                  onRemove={() => setFilters((fs) => fs.filter((f) => f.id !== filter.id))}
                  removeLabel={`Remove the ${label.toLowerCase()} filter`}
                >
                  <Menu
                    open={openFilter === filter.id}
                    onOpenChange={(open) => setOpenFilter(open ? filter.id : null)}
                  >
                    <MenuTrigger
                      render={
                        <ChipSegment
                          part="value"
                          aria-label={`${label}: ${chosen.map((o) => o.label).join(", ") || "choose a value"}`}
                        >
                          {chosen.length ? chosen.map((o) => o.label).join(", ") : "Choose a value"}
                        </ChipSegment>
                      }
                    />
                    <MenuContent>
                      <MenuGroup>
                        <MenuGroupLabel>{label}</MenuGroupLabel>
                        {options.map((o) => (
                          <MenuCheckboxItem
                            key={o.value}
                            value={o.value}
                            checked={filter.values.includes(o.value)}
                            onCheckedChange={(on) => toggleFilterValue(filter.id, o.value, on)}
                          >
                            {o.label}
                          </MenuCheckboxItem>
                        ))}
                      </MenuGroup>
                    </MenuContent>
                  </Menu>
                </Chip>
              );
            })}
          </div>
        )}
      </div>

      {visible.length > 0 ? (
        <ScrollArea className={styles.listScroll}>
          <ItemGroup divided>
            {visible.map((t) => {
              const customer = customerById(t.customerId);
              const preview = previewOf(t, customer);
              const isSelected = t.id === selectedId;
              return (
                <Item
                  key={t.id}
                  size="sm"
                  className={cx(
                    styles.ticket,
                    isSelected && styles.ticketSelected,
                    t.unread && styles.ticketUnread,
                  )}
                  media={<Avatar name={customer.name} src={personPhoto(customer.name)} size="sm" />}
                  title={
                    <>
                      <span className={styles.ticketCustomer}>{customer.name}</span>
                      <span className={styles.ticketSubject}>{t.subject}</span>
                    </>
                  }
                  linkRender={
                    <button
                      type="button"
                      className={styles.ticketButton}
                      aria-current={isSelected ? "true" : undefined}
                      aria-label={`${t.unread ? "Unread. " : ""}${customer.name}: ${t.subject}`}
                      onClick={() => select(t.id)}
                    />
                  }
                  description={<span className={styles.ticketPreview}>{preview}</span>}
                  actions={
                    <span className={styles.ticketMeta}>
                      <time dateTime={lastActivity(t)} className={styles.ticketTime}>
                        {listTime(lastActivity(t))}
                      </time>
                      {t.unread ? (
                        <span className={styles.unreadDot} aria-hidden="true" />
                      ) : (
                        <PriorityTag priority={t.priority} />
                      )}
                    </span>
                  }
                />
              );
            })}
          </ItemGroup>
        </ScrollArea>
      ) : (
        <div className={styles.listEmpty}>
          <ListEmpty
            view={view}
            narrowed={inView.length > 0}
            onClear={clearFilters}
            onView={setView}
          />
        </div>
      )}
    </section>
  );

  // ── The thread pane ────────────────────────────────────────────────────────

  const threadPane = selected ? (
    <Thread
      key={selected.id}
      ticket={selected}
      update={(change) => updateTicket(selected.id, change)}
      onBack={split ? undefined : () => setShowThread(false)}
    />
  ) : (
    <div className={styles.threadEmpty}>
      <EmptyState
        size="md"
        icon={icon("inbox")}
        title="No ticket open"
        description="Choose a ticket from the list to read the conversation."
      />
    </div>
  );

  return (
    <div ref={rootRef} className={styles.root}>
      <PageHeader title="Inbox" />
      <div className={styles.desk}>
        {split ? (
          <Splitter
            panels={[
              { id: "tickets", label: "ticket list", content: listPane, minSize: 32, maxSize: 50 },
              { id: "thread", label: "conversation", content: threadPane, minSize: 50 },
            ]}
            defaultSize={PANE_SIZES}
          />
        ) : showThread && selected ? (
          threadPane
        ) : (
          listPane
        )}
      </div>
    </div>
  );
}

// ─── Empty list ───────────────────────────────────────────────────────────────

function ListEmpty({
  view,
  narrowed,
  onClear,
  onView,
}: {
  view: View;
  narrowed: boolean;
  onClear: () => void;
  onView: (v: View) => void;
}) {
  const icon = useAppIcon();
  if (narrowed) {
    return (
      <EmptyState
        size="sm"
        headingLevel={3}
        icon={icon("search")}
        title="No tickets match"
        description={`Nothing in ${VIEWS[view].label.toLowerCase()} matches your search and filters.`}
        actions={
          <Button size="sm" intent="secondary" onClick={onClear}>
            Clear filters
          </Button>
        }
      />
    );
  }
  const copy: Record<View, { title: string; description: string; action?: [string, View] }> = {
    open: {
      title: "Inbox zero",
      description: "Every customer has an answer. Time to water the basil.",
    },
    mine: {
      title: "Nothing assigned to you",
      description: "Pick up an unassigned ticket, or ask Jordan to pass one over.",
      action: ["View unassigned", "unassigned"],
    },
    unassigned: {
      title: "Every ticket has an owner",
      description: "New tickets wait here until someone on the team picks them up.",
      action: ["View all open", "open"],
    },
    solved: { title: "Nothing solved yet", description: "Solved tickets stay here for 30 days." },
  };
  const { title, description, action } = copy[view];
  return (
    <EmptyState
      size="sm"
      headingLevel={3}
      icon={icon(view === "unassigned" ? "users" : "inbox")}
      title={title}
      description={description}
      actions={
        action && (
          <Button size="sm" intent="secondary" onClick={() => onView(action[1])}>
            {action[0]}
          </Button>
        )
      }
    />
  );
}

// ─── Thread ───────────────────────────────────────────────────────────────────

const STATUS_OPTIONS = (Object.keys(STATUS_LABELS) as TicketStatus[]).map((s) => ({
  value: s,
  label: STATUS_LABELS[s],
}));
const TEAM_OPTIONS = TEAM.map((m) => ({ value: m.id, label: m.name }));

interface DraftFile extends TicketAttachment {
  id: string;
  progress: number;
}

function Thread({
  ticket,
  update,
  onBack,
}: {
  ticket: Ticket;
  update: (change: (t: Ticket) => Ticket) => void;
  onBack?: () => void;
}) {
  const icon = useAppIcon();
  const toast = useToastManager();
  const go = useBuilderStore((s) => s.setActiveExample);
  const customer = customerById(ticket.customerId);
  const headingId = useId();

  const [draft, setDraft] = useState("");
  const [formats, setFormats] = useState<string[]>([]);
  const [internal, setInternal] = useState(false);
  const [sending, setSending] = useState<TicketMessage | null>(null);
  const [files, setFiles] = useState<DraftFile[]>([]);
  const sent = useRef(0);
  const composerRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const live = timers.current;
    return () => live.forEach((t) => window.clearInterval(t));
  }, []);

  // The newest message is the one to read: keep the thread scrolled to it.
  // The viewport is scrolled directly, so nothing outside the pane moves.
  useEffect(() => {
    const viewport = endRef.current?.closest<HTMLElement>(".scroll-area__viewport");
    if (viewport) viewport.scrollTop = viewport.scrollHeight;
  }, [ticket.entries.length, sending]);

  // TextArea is a function component without a forwarded ref, so the field is
  // found inside the composer instead.
  const replyField = () => composerRef.current?.querySelector("textarea") ?? null;

  const note = (text: string) =>
    update((t) => ({
      ...t,
      entries: [
        ...t.entries,
        { type: "event", id: `ev-${Date.now()}`, at: nowStamp(sent.current), text },
      ],
    }));

  const setPriority = (priority: TicketPriority) => {
    if (priority === ticket.priority) return;
    update((t) => ({ ...t, priority }));
    note(`${ME.name} set priority to ${PRIORITY_LABELS[priority]}`);
  };

  const setStatus = (status: TicketStatus) => {
    update((t) => ({ ...t, status }));
    note(`${ME.name} set status to ${STATUS_LABELS[status]}`);
    if (status === "solved") {
      toast.add({
        title: `${ticket.id} solved`,
        description: `${customer.name.split(" ")[0]} gets a short satisfaction survey tomorrow morning.`,
        type: "success",
      });
    }
  };

  const setAssignee = (id: string) => {
    const member = teammate(id || null);
    update((t) => ({ ...t, assignee: member?.id ?? null }));
    if (!member) note(`${ME.name} unassigned this ticket`);
    else if (member.id === ME.id) note(`${ME.name} took this ticket`);
    else note(`${ME.name} assigned this to ${member.name}`);
  };

  const copy = async (message: TicketMessage) => {
    try {
      await navigator.clipboard.writeText(message.body.join("\n\n"));
      toast.add({
        title: "Copied",
        description: "The message is on your clipboard.",
        type: "success",
      });
    } catch {
      toast.add({
        title: "Couldn't copy",
        description: "This browser blocked access to the clipboard.",
        type: "error",
      });
    }
  };

  const reply = (message: TicketMessage) => {
    const first = message.body.find((line) => line.length > 24) ?? message.body[0] ?? "";
    setInternal(false);
    setDraft((d) => `> ${first}\n\n${d}`);
    requestAnimationFrame(() => {
      const el = replyField();
      if (!el) return;
      el.focus();
      el.setSelectionRange(el.value.length, el.value.length);
    });
  };

  const attach = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = [...(event.target.files ?? [])];
    event.target.value = "";
    for (const file of picked) {
      const id = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setFiles((fs) => [...fs, { id, name: file.name, size: file.size, progress: 0 }]);
      // Nothing leaves the page: the upload is acted out, a few steps a second.
      const timer = window.setInterval(() => {
        setFiles((fs) =>
          fs.map((f) => (f.id === id ? { ...f, progress: Math.min(100, f.progress + 20) } : f)),
        );
      }, 220);
      timers.current.add(timer);
      window.setTimeout(() => {
        window.clearInterval(timer);
        timers.current.delete(timer);
      }, 220 * 6);
    }
  };

  const uploading = files.some((f) => f.progress < 100);
  const canSend = draft.trim().length > 0 && !sending && !uploading;

  const send = () => {
    if (!canSend) return;
    const text = draft.trim();
    // Paragraphs split on blank lines; a list takes one point per line.
    const body = formats.includes("list")
      ? text
          .split("\n")
          .map((l) => l.replace(/^[-•*]\s*/, "").trim())
          .filter(Boolean)
      : text
          .split(/\n{2,}/)
          .map((l) => l.trim())
          .filter(Boolean);
    sent.current += 1;
    const message: TicketMessage = {
      type: "message",
      id: `sent-${sent.current}`,
      author: ME.id,
      at: nowStamp(sent.current),
      body,
      internal,
      attachments: files.length ? files.map(({ name, size }) => ({ name, size })) : undefined,
      format: {
        bold: formats.includes("bold"),
        italic: formats.includes("italic"),
        list: formats.includes("list"),
      },
    };
    setSending(message);
    window.setTimeout(() => {
      update((t) => ({ ...t, entries: [...t.entries, message] }));
      setSending(null);
      setDraft("");
      setFiles([]);
    }, 900);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      send();
    }
  };

  const order = ticket.orderId;
  const opened = ticket.entries[0]?.at ?? NOW;
  const assignee = teammate(ticket.assignee);
  // The assignee list opens inside the popover. Portalled beside it instead,
  // it would sit on the same tier and under it, behind the Labels field.
  const [detailsEl, setDetailsEl] = useState<HTMLDivElement | null>(null);

  return (
    <section className={styles.thread} aria-labelledby={headingId}>
      <header className={styles.threadHeader}>
        {onBack && (
          <Button
            intent="ghost"
            size="sm"
            icon={icon("arrowLeft")}
            onClick={onBack}
            className={styles.back}
          >
            All tickets
          </Button>
        )}
        <h2 id={headingId} className={styles.srOnly}>
          {ticket.id}: {ticket.subject}
        </h2>
        {/* Two lines: what the ticket is, with what you change most beside it,
            then where it came from. Assignee and labels sit in a popover, one
            click away, instead of a third row of fields. */}
        <div className={styles.titleRow}>
          <Editable
            className={styles.subject}
            label="Subject"
            defaultValue={ticket.subject}
            placeholder="Add a subject"
            submitMode="both"
            maxLength={90}
            onValueCommit={(value) => {
              const subject = value.trim();
              if (subject && subject !== ticket.subject) update((t) => ({ ...t, subject }));
            }}
          />
          <div className={styles.titleActions}>
            <Select
              className={styles.statusField}
              variant="ghost"
              size="sm"
              label="Status"
              options={STATUS_OPTIONS}
              defaultValue={ticket.status}
              onValueChange={(v) => setStatus(v as TicketStatus)}
            />
            <Popover>
              <PopoverTrigger
                className={styles.detailsTrigger}
                aria-label={`Ticket details. Assigned to ${assignee?.name ?? "nobody"}`}
                render={<Button intent="secondary" size="sm" />}
              >
                {assignee ? (
                  <Avatar name={assignee.name} src={personPhoto(assignee.id)} alt="" size="xs" />
                ) : (
                  <Icon name={icon("user")} size={16} />
                )}
                {assignee ? assignee.name.split(" ")[0] : "Unassigned"}
              </PopoverTrigger>
              <PopoverContent align="end">
                <div ref={setDetailsEl} className={styles.details}>
                  <PopoverTitle className={styles.detailsTitle}>Ticket details</PopoverTitle>
                  <Combobox
                    portalContainer={detailsEl}
                    size="sm"
                    label="Assignee"
                    options={TEAM_OPTIONS}
                    defaultValue={ticket.assignee ?? undefined}
                    placeholder="Unassigned"
                    emptyMessage="Nobody on the team by that name."
                    onValueChange={setAssignee}
                  />
                  <TagsInput
                    size="sm"
                    label="Labels"
                    defaultValue={ticket.labels}
                    placeholder="Add a label"
                    max={5}
                    onValueChange={(labels) => update((t) => ({ ...t, labels }))}
                  />
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        {/* A div, not a paragraph: the customer's hover card is a block. */}
        <div className={styles.threadMeta}>
          <span className={styles.ticketId}>{ticket.id}</span>
          <HoverCard openDelay={300}>
            <HoverCardTrigger className={styles.customerTrigger}>{customer.name}</HoverCardTrigger>
            <HoverCardContent align="start" className={styles.customerCard}>
              <div className={styles.customerCardHead}>
                <Avatar name={customer.name} src={personPhoto(customer.name)} size="md" />
                <div className={styles.customerCardName}>
                  <span className="text-strong-body-medium">{customer.name}</span>
                  <span className={styles.customerCardEmail}>{customer.email}</span>
                </div>
              </div>
              <DescriptionList
                size="sm"
                items={[
                  { term: "Location", details: `${customer.city}, ${customer.country}` },
                  { term: "Orders", details: String(customer.orders) },
                  { term: "Customer since", details: monthYear(customer.since) },
                ]}
              />
            </HoverCardContent>
          </HoverCard>
          <span className={styles.metaPart}>
            <Icon name={icon(ticket.channel === "Email" ? "mail" : "chat")} size={16} />
            {ticket.channel}
          </span>
          {order && (
            <Button intent="link" size="sm" onClick={() => go("orders")}>
              Order {order}
            </Button>
          )}
          <span className={styles.metaPart}>Opened {threadTime(opened)}</span>
          <PriorityTag priority={ticket.priority} />
        </div>
      </header>

      <ScrollArea className={styles.messages}>
        <ol className={styles.entries} aria-label={`Conversation with ${customer.name}`}>
          {ticket.entries.map((entry) =>
            entry.type === "event" ? (
              <li key={entry.id}>
                <Marker>
                  {entry.text} · <time dateTime={entry.at}>{threadTime(entry.at)}</time>
                </Marker>
              </li>
            ) : (
              <MessageEntry
                key={entry.id}
                message={entry}
                customer={customer}
                priority={ticket.priority}
                onCopy={() => copy(entry)}
                onReply={() => reply(entry)}
                onPriority={setPriority}
              />
            ),
          )}
          {sending && (
            <li className={styles.entry}>
              <div
                className={cx(
                  styles.message,
                  styles.messageSending,
                  sending.internal && styles.messageInternal,
                )}
              >
                <Avatar name={ME.name} src={personPhoto(ME.name)} size="sm" />
                <div className={styles.messageMain}>
                  <div className={styles.messageHead}>
                    <span className={styles.author}>{ME.name}</span>
                    <span className={styles.sendingLabel}>
                      <Spinner
                        size="sm"
                        label={sending.internal ? "Adding note" : "Sending reply"}
                      />
                      <span aria-hidden="true">{sending.internal ? "Adding note" : "Sending"}</span>
                    </span>
                  </div>
                  <MessageBody message={sending} />
                </div>
              </div>
            </li>
          )}
        </ol>
        <div ref={endRef} />
      </ScrollArea>

      <div ref={composerRef} className={cx(styles.composer, internal && styles.composerInternal)}>
        <TextArea
          className={cx(
            styles.reply,
            formats.includes("bold") && styles.replyBold,
            formats.includes("italic") && styles.replyItalic,
          )}
          aria-label={internal ? "Internal note" : `Reply to ${customer.name}`}
          placeholder={
            internal
              ? "Add a note only the team can see"
              : `Reply to ${customer.name.split(" ")[0]}${formats.includes("list") ? ", one point per line" : ""}`
          }
          rows={2}
          resize="vertical"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
        />

        {files.length > 0 && (
          <div className={styles.draftFiles}>
            {files.map((f) => (
              <Attachment
                key={f.id}
                variant="chip"
                name={f.name}
                size={f.size}
                status={f.progress < 100 ? "uploading" : "done"}
                progress={f.progress}
                onRemove={() => setFiles((fs) => fs.filter((x) => x.id !== f.id))}
              />
            ))}
          </div>
        )}

        <div className={styles.composerFooter}>
          <Toolbar aria-label="Reply tools" className={styles.toolbar}>
            <ToggleGroup
              multiple
              value={formats}
              onValueChange={setFormats}
              aria-label="Text style"
            >
              <Toggle value="bold" size="sm" icon={icon("bold")} aria-label="Bold" />
              <Toggle value="italic" size="sm" icon={icon("italic")} aria-label="Italic" />
              <Toggle value="list" size="sm" icon={icon("list")} aria-label="Bulleted list" />
            </ToggleGroup>
            <Divider orientation="vertical" className={styles.toolbarRule} />
            <Menu>
              <MenuTrigger
                render={
                  <Button intent="ghost" size="sm" icon={icon("bookmark")}>
                    Saved replies
                  </Button>
                }
              />
              <MenuContent>
                {SAVED_REPLIES.map((r) => (
                  <MenuItem
                    key={r.id}
                    onSelect={() => {
                      setDraft((d) => (d.trim() ? `${d.trimEnd()}\n\n${r.text}` : r.text));
                      requestAnimationFrame(() => replyField()?.focus());
                    }}
                  >
                    {r.label}
                  </MenuItem>
                ))}
              </MenuContent>
            </Menu>
            <Button
              intent="ghost"
              size="sm"
              icon={icon("paperclip")}
              aria-label="Attach files"
              onClick={() => fileRef.current?.click()}
            />
            <input
              ref={fileRef}
              type="file"
              multiple
              hidden
              aria-label="Attach files"
              onChange={attach}
            />
            <Toggle size="sm" icon={icon("lock")} pressed={internal} onPressedChange={setInternal}>
              Internal note
            </Toggle>
          </Toolbar>
          <span className={styles.hint}>
            <Kbd keys={["mod", "enter"]} size="sm" /> to send
          </span>
          <Button
            size="sm"
            icon={icon("send")}
            loading={sending !== null}
            disabled={!canSend && !sending}
            onClick={send}
          >
            {internal ? "Add note" : "Send"}
          </Button>
        </div>
      </div>
    </section>
  );
}

// ─── Messages ─────────────────────────────────────────────────────────────────

function MessageBody({ message }: { message: TicketMessage }) {
  const className = cx(
    styles.messageText,
    message.format?.bold && styles.textBold,
    message.format?.italic && styles.textItalic,
  );
  if (message.format?.list) {
    return (
      <ul className={cx(className, styles.messageList)}>
        {message.body.map((line, i) => (
          <li key={i}>{line}</li>
        ))}
      </ul>
    );
  }
  return (
    <div className={className}>
      {message.body.map((line, i) =>
        line.startsWith("> ") ? (
          <blockquote key={i} className={styles.quote}>
            {line.slice(2)}
          </blockquote>
        ) : (
          <p key={i}>{line}</p>
        ),
      )}
    </div>
  );
}

/**
 * One message. Right-click opens its context menu; the same actions sit behind
 * the visible "more" button, for keyboards and touch. The button is a sibling
 * of the context menu, not inside it, so the two menus never nest.
 */
function MessageEntry({
  message,
  customer,
  priority,
  onCopy,
  onReply,
  onPriority,
}: {
  message: TicketMessage;
  customer: Customer;
  priority: TicketPriority;
  onCopy: () => void;
  onReply: () => void;
  onPriority: (p: TicketPriority) => void;
}) {
  const icon = useAppIcon();
  const author = authorOf(message, customer);
  const fromCustomer = message.author === "customer";

  return (
    <li className={styles.entry}>
      <ContextMenu>
        <ContextMenuTrigger
          className={cx(
            styles.message,
            fromCustomer && styles.messageCustomer,
            message.internal && styles.messageInternal,
          )}
        >
          <Avatar name={author.name} src={personPhoto(author.name)} size="sm" />
          <div className={styles.messageMain}>
            <div className={styles.messageHead}>
              <span className={styles.author}>{author.name}</span>
              <span className={styles.role}>{author.role}</span>
              {message.internal && (
                <Tag size="sm" variant="caution" appearance="subtle" icon={icon("lock")}>
                  Internal note
                </Tag>
              )}
              <time dateTime={message.at} className={styles.time}>
                {threadTime(message.at)}
              </time>
            </div>
            <MessageBody message={message} />
            {message.attachments && (
              <div className={styles.attachments}>
                {message.attachments.map((a) => (
                  <Attachment key={a.name} variant="chip" name={a.name} size={a.size} />
                ))}
              </div>
            )}
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem icon={icon("copy")} onSelect={onCopy}>
            Copy text
          </ContextMenuItem>
          {!message.internal && (
            <ContextMenuItem icon={icon("undo")} onSelect={onReply}>
              Reply with quote
            </ContextMenuItem>
          )}
          <ContextMenuSeparator />
          {/* The radio group is the labelled group itself, so it is not wrapped in another. */}
          <ContextMenuRadioGroup
            value={priority}
            onValueChange={(v) => onPriority(v as TicketPriority)}
          >
            <ContextMenuGroupLabel>Ticket priority</ContextMenuGroupLabel>
            {PRIORITIES.map((p) => (
              <ContextMenuRadioItem key={p} value={p}>
                {PRIORITY_LABELS[p]}
              </ContextMenuRadioItem>
            ))}
          </ContextMenuRadioGroup>
        </ContextMenuContent>
      </ContextMenu>

      <div className={styles.messageActions}>
        <Menu>
          <MenuTrigger
            render={
              <Button
                intent="ghost"
                size="sm"
                icon={icon("more")}
                aria-label={`Actions for ${author.name}'s message, ${threadTime(message.at)}`}
              />
            }
          />
          <MenuContent align="end">
            <MenuItem icon={icon("copy")} onSelect={onCopy}>
              Copy text
            </MenuItem>
            {!message.internal && (
              <MenuItem icon={icon("undo")} onSelect={onReply}>
                Reply with quote
              </MenuItem>
            )}
            <MenuSeparator />
            <MenuRadioGroup value={priority} onValueChange={(v) => onPriority(v as TicketPriority)}>
              <MenuGroupLabel>Ticket priority</MenuGroupLabel>
              {PRIORITIES.map((p) => (
                <MenuRadioItem key={p} value={p}>
                  {PRIORITY_LABELS[p]}
                </MenuRadioItem>
              ))}
            </MenuRadioGroup>
          </MenuContent>
        </Menu>
      </div>
    </li>
  );
}
