import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import {
  Attachment,
  Avatar,
  Bubble,
  Button,
  Chip,
  ChipSegment,
  Combobox,
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroupLabel,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
  DescriptionList,
  Editable,
  EmptyState,
  Icon,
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
  SearchInput,
  Select,
  Tag,
  TagsInput,
  Toggle,
  useToastManager,
} from "@ui-organized/react";
import {
  ChatPanel,
  type ChatPanelConversation,
  type ChatPanelMessage,
  type ChatPanelProps,
  type ChatPanelSuggestion,
} from "@ui-organized/react-blocks";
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

/**
 * Mossway's helpdesk, on the ChatPanel block: the ticket list beside the
 * open ticket's thread, the customer's details in the panel's aside once it
 * is wide enough, and one list or thread at a time once it is narrow, with a
 * way back. The block holds nothing: the page keeps the tickets, each
 * ticket's draft, and the reply in flight. A reply "sends", the customer is
 * shown typing, and their answer streams in until it is done or Stop is
 * pressed.
 */

const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

type ChatStatus = NonNullable<ChatPanelProps["status"]>;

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

/** The latest message, as one line for the list: "Meadow: Hi Charmaine, thanks for…". */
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

/** The priorities worth a tag in the list. */
const PRIORITY_TAG: Partial<Record<TicketPriority, "error" | "caution">> = {
  urgent: "error",
  high: "caution",
};

// ─── The other side ───────────────────────────────────────────────────────────

/** What each customer writes back to the team's first reply. */
const CUSTOMER_REPLIES: Record<string, string> = {
  "MW-2291":
    "Thank you, that was quick! I'll keep an eye out for the parcel. Is there anything I should do with the old arm, or can it go in the recycling?",
  "MW-2296":
    "That did it. The sensor showed up as soon as I allowed Nearby devices, and the readings are coming in now.",
};

/** What they write after that, in turn. */
const FOLLOW_UPS = [
  "Perfect, thanks for explaining it so clearly. I'll let you know if anything else comes up with the garden.",
  "Thanks again. The basil looks happier already, and so am I.",
];

function customerReply(ticket: Ticket, customer: Customer, answered: number): string {
  const first =
    CUSTOMER_REPLIES[ticket.id] ??
    `Thanks, that helps a lot. I'll try it tonight and let you know how it goes. ${customer.name.split(" ")[0]}`;
  return answered === 0 ? first : FOLLOW_UPS[(answered - 1) % FOLLOW_UPS.length]!;
}

/** A reply's first moment on the wire, how long the customer "types", and the pace of their answer. */
const SEND_MS = 600;
const TYPING_MS = 1400;
const STREAM_STEP_MS = 90;
const STREAM_WORDS = 1;

const SUGGESTIONS: ChatPanelSuggestion[] = [
  { id: "looking", label: "Thanks, I'm looking into it now." },
  { id: "serial", label: "Could you send the serial number from under the base?" },
];

/** Unread customer messages: those since the team last wrote back. */
function unreadCount(ticket: Ticket): number {
  if (!ticket.unread) return 0;
  let count = 0;
  for (let i = ticket.entries.length - 1; i >= 0; i--) {
    const entry = ticket.entries[i]!;
    if (entry.type !== "message") continue;
    if (entry.author !== "customer") {
      if (!entry.internal) break;
      continue;
    }
    count += 1;
  }
  return Math.max(count, 1);
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const FIRST_TICKET = "MW-2291";

interface DraftFile extends TicketAttachment {
  id: string;
  progress: number;
}

/** The reply in flight: which ticket it belongs to, and where it is. */
interface Flight {
  ticketId: string;
  status: ChatStatus;
  typing: boolean;
  /** The customer's answer as it streams in. */
  messageId?: string;
}

export function InboxPage() {
  const icon = useAppIcon();
  const toast = useToastManager();

  const [tickets, setTickets] = useState<Ticket[]>(() =>
    TICKETS.map((t) => (t.id === FIRST_TICKET ? { ...t, unread: false } : t)),
  );
  const [selectedId, setSelectedId] = useState<string>(FIRST_TICKET);
  const [view, setView] = useState<View>("open");
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<Filter[]>(INITIAL_FILTERS);
  const [openFilter, setOpenFilter] = useState<string | null>(null);

  // Each ticket keeps its own unsent reply, as a helpdesk does.
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [internal, setInternal] = useState(false);
  const [files, setFiles] = useState<DraftFile[]>([]);
  const [flight, setFlight] = useState<Flight | null>(null);
  const sent = useRef(0);
  // How many answers each ticket has had, so the next one says something new.
  const answered = useRef<Record<string, number>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const timers = useRef(new Set<number>());

  useEffect(() => {
    const live = timers.current;
    return () => live.forEach((t) => window.clearTimeout(t));
  }, []);

  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
  };
  const stopTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.clear();
  };

  const inView = useMemo(() => tickets.filter(VIEWS[view].test), [tickets, view]);
  const visible = useMemo(
    () =>
      inView
        .filter((t) => filters.every((f) => matches(t, f)) && matchesQuery(t, query))
        .sort((a, b) => lastActivity(b).localeCompare(lastActivity(a))),
    [inView, filters, query],
  );
  const selected = tickets.find((t) => t.id === selectedId) ?? null;
  // The panel opens the first ticket shown when the chosen one is filtered out.
  const openTicket = visible.find((t) => t.id === selectedId) ?? visible[0] ?? null;

  const updateTicket = (id: string, change: (t: Ticket) => Ticket) =>
    setTickets((ts) => ts.map((t) => (t.id === id ? change(t) : t)));

  const select = (id: string) => {
    setSelectedId(id);
    setFiles([]);
    setTickets((ts) => ts.map((t) => (t.id === id && t.unread ? { ...t, unread: false } : t)));
  };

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

  // ── Sending ────────────────────────────────────────────────────────────────

  const ticket = openTicket;
  const customer = ticket ? customerById(ticket.customerId) : null;
  const inFlight = flight && ticket && flight.ticketId === ticket.id ? flight : null;
  const uploading = files.some((f) => f.progress < 100);

  const streamAnswer = (ticketId: string, messageId: string, words: string[], shown: number) => {
    const next = Math.min(words.length, shown + STREAM_WORDS);
    updateTicket(ticketId, (t) => ({
      ...t,
      entries: t.entries.map((e) =>
        e.id === messageId && e.type === "message"
          ? { ...e, body: [words.slice(0, next).join(" ")] }
          : e,
      ),
    }));
    if (next < words.length)
      later(() => streamAnswer(ticketId, messageId, words, next), STREAM_STEP_MS);
    else setFlight(null);
  };

  const send = (text: string) => {
    if (!ticket || !customer) return;
    const body = text.trim();
    if (!body || uploading) return;
    const ticketId = ticket.id;
    const note = internal;
    sent.current += 1;
    const message: TicketMessage = {
      type: "message",
      id: `sent-${sent.current}`,
      author: ME.id,
      at: nowStamp(sent.current),
      body: body
        .split(/\n{2,}/)
        .map((l) => l.trim())
        .filter(Boolean),
      internal: note,
      attachments: files.length ? files.map(({ name, size }) => ({ name, size })) : undefined,
    };
    updateTicket(ticketId, (t) => ({ ...t, entries: [...t.entries, message] }));
    setDrafts((d) => ({ ...d, [ticketId]: "" }));
    setFiles([]);
    setFlight({ ticketId, status: "sending", typing: false });

    later(() => {
      // A note stays with the team: nobody answers it.
      if (note) {
        setFlight(null);
        return;
      }
      setFlight({ ticketId, status: "sending", typing: true });
      later(() => {
        const messageId = `reply-${sent.current}`;
        updateTicket(ticketId, (t) => ({
          ...t,
          entries: [
            ...t.entries,
            {
              type: "message",
              id: messageId,
              author: "customer",
              at: nowStamp(sent.current + 1),
              body: [""],
            },
          ],
        }));
        setFlight({ ticketId, status: "streaming", typing: false, messageId });
        const count = answered.current[ticketId] ?? 0;
        answered.current[ticketId] = count + 1;
        streamAnswer(ticketId, messageId, customerReply(ticket, customer, count).split(" "), 0);
      }, TYPING_MS);
    }, SEND_MS);
  };

  // Stop keeps what has arrived, and drops an answer that hadn't started.
  const stop = () => {
    if (!flight) return;
    stopTimers();
    const { ticketId, messageId } = flight;
    if (messageId) {
      updateTicket(ticketId, (t) => ({
        ...t,
        entries: t.entries.filter(
          (e) => !(e.id === messageId && e.type === "message" && !e.body.join("").trim()),
        ),
      }));
    }
    setFlight(null);
  };

  const attach = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = [...(event.target.files ?? [])];
    event.target.value = "";
    for (const file of picked) {
      const id = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setFiles((fs) => [...fs, { id, name: file.name, size: file.size, progress: 0 }]);
      // Nothing leaves the page: the upload is acted out, a few steps a second.
      for (let step = 1; step <= 5; step++) {
        later(
          () => setFiles((fs) => fs.map((f) => (f.id === id ? { ...f, progress: step * 20 } : f))),
          220 * step,
        );
      }
    }
  };

  // ── The ticket's actions ───────────────────────────────────────────────────

  const note = (id: string, text: string) =>
    updateTicket(id, (t) => ({
      ...t,
      entries: [
        ...t.entries,
        { type: "event", id: `ev-${Date.now()}`, at: nowStamp(sent.current), text },
      ],
    }));

  const setPriority = (t: Ticket, priority: TicketPriority) => {
    if (priority === t.priority) return;
    updateTicket(t.id, (x) => ({ ...x, priority }));
    note(t.id, `${ME.name} set priority to ${PRIORITY_LABELS[priority]}`);
  };

  const setStatus = (t: Ticket, status: TicketStatus) => {
    updateTicket(t.id, (x) => ({ ...x, status }));
    note(t.id, `${ME.name} set status to ${STATUS_LABELS[status]}`);
    if (status === "solved") {
      toast.add({
        title: `${t.id} solved`,
        description: `${customerById(t.customerId).name.split(" ")[0]} gets a short satisfaction survey tomorrow morning.`,
        type: "success",
      });
    }
  };

  const setAssignee = (t: Ticket, id: string) => {
    const member = teammate(id || null);
    updateTicket(t.id, (x) => ({ ...x, assignee: member?.id ?? null }));
    if (!member) note(t.id, `${ME.name} unassigned this ticket`);
    else if (member.id === ME.id) note(t.id, `${ME.name} took this ticket`);
    else note(t.id, `${ME.name} assigned this to ${member.name}`);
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

  const quote = (t: Ticket, message: TicketMessage) => {
    const first = message.body.find((line) => line.length > 24) ?? message.body[0] ?? "";
    setInternal(false);
    setDrafts((d) => ({ ...d, [t.id]: `> ${first}\n\n${d[t.id] ?? ""}` }));
    focusComposer();
  };

  const focusComposer = () =>
    requestAnimationFrame(() =>
      document
        .querySelector<HTMLTextAreaElement>(`.${styles.panel} .block-chat-panel__prompt textarea`)
        ?.focus(),
    );

  // ── What the panel shows ───────────────────────────────────────────────────

  const conversations: ChatPanelConversation[] = visible.map((t) => {
    const who = customerById(t.customerId);
    const variant = PRIORITY_TAG[t.priority];
    return {
      id: t.id,
      title: who.name,
      preview: `${t.subject}: ${previewOf(t, who)}`,
      date: listTime(lastActivity(t)),
      dateTime: lastActivity(t),
      person: { name: who.name, avatar: personPhoto(who.name) },
      unread: unreadCount(t),
      badge: variant ? PRIORITY_LABELS[t.priority] : undefined,
      badgeTone: variant,
    };
  });

  const entries = ticket?.entries ?? [];
  const messages: ChatPanelMessage[] = entries.map((entry) => {
    if (entry.type === "event") {
      return { id: entry.id, role: "system", text: `${entry.text}, ${threadTime(entry.at)}` };
    }
    const fromCustomer = entry.author === "customer";
    const author = authorOf(entry, customer!);
    const own = entry.author === ME.id;
    return {
      id: entry.id,
      role: fromCustomer ? "assistant" : "user",
      text: entry.body.join("\n\n"),
      author: fromCustomer ? { name: author.name, avatar: personPhoto(author.name) } : undefined,
      // The panel names only the other side's messages, and the whole team
      // writes from this side, so a teammate's name goes beside the time.
      date: fromCustomer
        ? threadTime(entry.at)
        : `${own ? "You" : author.name.split(" ")[0]}, ${threadTime(entry.at)}`,
      dateTime: entry.at,
    };
  });

  const byId = new Map(entries.map((e) => [e.id, e]));

  const listHeader = (
    <div className={styles.listTools}>
      <Select
        variant="ghost"
        size="sm"
        label="View"
        value={view}
        onValueChange={(v) => setView(v as View)}
        options={VIEW_ORDER.map((v) => ({ value: v, label: `${VIEWS[v].label} (${counts[v]})` }))}
      />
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
  );

  const filterMenu = (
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
  );

  const first = customer?.name.split(" ")[0] ?? "";

  return (
    <div className={styles.root}>
      <PageHeader title="Inbox" />
      <ChatPanel
        className={styles.panel}
        title="Support tickets"
        listTitle="Tickets"
        listActions={filterMenu}
        listHeader={listHeader}
        conversations={conversations}
        conversationId={ticket?.id ?? null}
        onConversationChange={select}
        unreadCountLabel="Unread: {count}"
        emptyConversations={
          <ListEmpty
            view={view}
            narrowed={inView.length > 0}
            onClear={clearFilters}
            onView={setView}
          />
        }
        backLabel="All tickets"
        threadTitle={ticket?.subject}
        threadDescription={
          ticket ? (
            <>
              {ticket.id} · {customer!.name} · {ticket.channel} · Opened{" "}
              {threadTime(ticket.entries[0]?.at ?? NOW)}
            </>
          ) : undefined
        }
        threadActions={
          ticket && (
            <TicketActions
              key={ticket.id}
              ticket={ticket}
              onStatus={(s) => setStatus(ticket, s)}
              onAssignee={(id) => setAssignee(ticket, id)}
              onLabels={(labels) => updateTicket(ticket.id, (t) => ({ ...t, labels }))}
              onSubject={(subject) => updateTicket(ticket.id, (t) => ({ ...t, subject }))}
            />
          )
        }
        messages={messages}
        messageContent={(m) => {
          const entry = byId.get(m.id);
          if (!entry || entry.type !== "message" || !ticket) return null;
          // An answer still arriving keeps the panel's own bubble.
          if (inFlight?.messageId === m.id) return null;
          return (
            <MessageEntry
              message={entry}
              onCopy={() => copy(entry)}
              onQuote={() => quote(ticket, entry)}
              priority={ticket.priority}
              onPriority={(p) => setPriority(ticket, p)}
            />
          );
        }}
        messageActions={(m) => {
          const entry = byId.get(m.id);
          if (!entry || entry.type !== "message" || !ticket || inFlight?.messageId === m.id)
            return null;
          return (
            <MessageMenu
              label={`Actions for ${authorOf(entry, customer!).name}'s message, ${threadTime(entry.at)}`}
              internal={!!entry.internal}
              onCopy={() => copy(entry)}
              onQuote={() => quote(ticket, entry)}
              priority={ticket.priority}
              onPriority={(p) => setPriority(ticket, p)}
            />
          );
        }}
        emptyMessages={<p className={styles.noMessages}>No messages on this ticket yet.</p>}
        typing={inFlight?.typing ? { label: `${first} is typing` } : undefined}
        composer={{
          label: internal ? "Internal note" : `Reply to ${customer?.name ?? "the customer"}`,
          placeholder: internal ? "Add a note only the team can see" : `Reply to ${first}`,
          submitLabel: internal ? "Add note" : "Send reply",
          stopLabel: `Stop ${first}'s reply`,
        }}
        draft={ticket ? (drafts[ticket.id] ?? "") : ""}
        onDraftChange={(text) => ticket && setDrafts((d) => ({ ...d, [ticket.id]: text }))}
        onMessageSend={send}
        status={inFlight?.status ?? "idle"}
        onStop={stop}
        suggestions={internal ? undefined : SUGGESTIONS}
        suggestionsLabel="Quick replies"
        logLabel="Conversation: {title}"
        composerTools={
          <div className={styles.tools}>
            <Menu>
              <MenuTrigger
                render={
                  <Button
                    intent="ghost"
                    size="sm"
                    icon={icon("bookmark")}
                    aria-label="Saved replies"
                  />
                }
              />
              <MenuContent>
                <MenuGroup>
                  <MenuGroupLabel>Saved replies</MenuGroupLabel>
                  {SAVED_REPLIES.map((r) => (
                    <MenuItem
                      key={r.id}
                      onSelect={() => {
                        if (!ticket) return;
                        setDrafts((d) => {
                          const now = d[ticket.id] ?? "";
                          return {
                            ...d,
                            [ticket.id]: now.trim() ? `${now.trimEnd()}\n\n${r.text}` : r.text,
                          };
                        });
                        focusComposer();
                      }}
                    >
                      {r.label}
                    </MenuItem>
                  ))}
                </MenuGroup>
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
              Internal
            </Toggle>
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
        }
        disabled={selected?.status === "solved" && ticket?.id === selected.id}
        disabledNote="This ticket is solved. Reopen it from its status to reply."
        aside={customer && <CustomerCard customer={customer} orderId={ticket?.orderId} />}
      />
    </div>
  );
}

// ─── Beside the thread ────────────────────────────────────────────────────────

const STATUS_OPTIONS = (Object.keys(STATUS_LABELS) as TicketStatus[]).map((s) => ({
  value: s,
  label: STATUS_LABELS[s],
}));
const TEAM_OPTIONS = TEAM.map((m) => ({ value: m.id, label: m.name }));

/** The status, and the rest of the ticket's details a click away. */
function TicketActions({
  ticket,
  onStatus,
  onAssignee,
  onLabels,
  onSubject,
}: {
  ticket: Ticket;
  onStatus: (s: TicketStatus) => void;
  onAssignee: (id: string) => void;
  onLabels: (labels: string[]) => void;
  onSubject: (subject: string) => void;
}) {
  const icon = useAppIcon();
  const assignee = teammate(ticket.assignee);
  // The assignee list opens inside the popover. Portalled beside it instead,
  // it would sit on the same tier and under it, behind the Labels field.
  const [detailsEl, setDetailsEl] = useState<HTMLDivElement | null>(null);
  return (
    <div className={styles.threadActions}>
      <Select
        className={styles.statusField}
        variant="ghost"
        size="sm"
        label="Status"
        options={STATUS_OPTIONS}
        value={ticket.status}
        onValueChange={(v) => onStatus(v as TicketStatus)}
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
            <Editable
              label="Subject"
              defaultValue={ticket.subject}
              placeholder="Add a subject"
              submitMode="both"
              maxLength={90}
              onValueCommit={(value) => {
                const subject = value.trim();
                if (subject && subject !== ticket.subject) onSubject(subject);
              }}
            />
            <Combobox
              portalContainer={detailsEl}
              size="sm"
              label="Assignee"
              options={TEAM_OPTIONS}
              defaultValue={ticket.assignee ?? undefined}
              placeholder="Unassigned"
              emptyMessage="Nobody on the team by that name."
              onValueChange={onAssignee}
            />
            <TagsInput
              size="sm"
              label="Labels"
              defaultValue={ticket.labels}
              placeholder="Add a label"
              max={5}
              onValueChange={onLabels}
            />
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

/** Who the ticket is with, in the panel's aside. */
function CustomerCard({ customer, orderId }: { customer: Customer; orderId?: string }) {
  const go = useBuilderStore((s) => s.setActiveExample);
  return (
    <div className={styles.customer}>
      <div className={styles.customerHead}>
        <Avatar name={customer.name} src={personPhoto(customer.name)} size="md" />
        <div className={styles.customerName}>
          <span className="text-strong-body-medium">{customer.name}</span>
          <span className={styles.customerEmail}>{customer.email}</span>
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
      {orderId && (
        <Button intent="link" size="sm" onClick={() => go("orders")}>
          Order {orderId}
        </Button>
      )}
    </div>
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
 * A message's bubble, which the panel takes in place of its own so it can
 * carry paragraphs, quotes, attachments and the internal-note mark.
 * Right-click opens its context menu; the same actions sit behind the visible
 * "more" button under it, for keyboards and touch.
 */
function MessageEntry({
  message,
  onCopy,
  onQuote,
  priority,
  onPriority,
}: {
  message: TicketMessage;
  onCopy: () => void;
  onQuote: () => void;
  priority: TicketPriority;
  onPriority: (p: TicketPriority) => void;
}) {
  const icon = useAppIcon();
  const fromCustomer = message.author === "customer";
  return (
    <ContextMenu>
      <ContextMenuTrigger className={styles.entry}>
        {message.internal && (
          <Tag size="sm" variant="caution" appearance="subtle" icon={icon("lock")}>
            Internal note
          </Tag>
        )}
        <Bubble variant={message.internal ? "outline" : fromCustomer ? "neutral" : "brand"}>
          <MessageBody message={message} />
        </Bubble>
        {message.attachments && (
          <div className={styles.attachments}>
            {message.attachments.map((a) => (
              <Attachment key={a.name} variant="chip" name={a.name} size={a.size} />
            ))}
          </div>
        )}
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem icon={icon("copy")} onSelect={onCopy}>
          Copy text
        </ContextMenuItem>
        {!message.internal && (
          <ContextMenuItem icon={icon("undo")} onSelect={onQuote}>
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
  );
}

function MessageMenu({
  label,
  internal,
  onCopy,
  onQuote,
  priority,
  onPriority,
}: {
  label: string;
  internal: boolean;
  onCopy: () => void;
  onQuote: () => void;
  priority: TicketPriority;
  onPriority: (p: TicketPriority) => void;
}) {
  const icon = useAppIcon();
  return (
    <Menu>
      <MenuTrigger
        render={<Button intent="ghost" size="sm" icon={icon("more")} aria-label={label} />}
      />
      <MenuContent align="end">
        <MenuItem icon={icon("copy")} onSelect={onCopy}>
          Copy text
        </MenuItem>
        {!internal && (
          <MenuItem icon={icon("undo")} onSelect={onQuote}>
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
      description: "Pick up an unassigned ticket, or ask Carmela to pass one over.",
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
