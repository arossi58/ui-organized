import { useId, useMemo, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import {
  AvatarGroup,
  Button,
  Calendar,
  Card,
  DateInput,
  DatePicker,
  DateTimeInput,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
  Icon,
  Input,
  Listbox,
  PageHeader,
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  SegmentedControl,
  Select,
  Switch,
  useToastManager,
} from "@ui-organized/react";
import { GanttChart } from "@ui-organized/react-charts";
import { useAppIcon } from "../icons";
import { ME, TEAM } from "../data";
import { personPhoto } from "../photos";
import {
  CALENDARS,
  EVENTS,
  LAUNCH_PLAN,
  NOW_TIME,
  TODAY,
  type CalendarEvent,
  type CalendarId,
} from "./SchedulePage.data";
import styles from "./SchedulePage.module.css";

const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(" ");

// ─── Dates ────────────────────────────────────────────────────────────────────
// Everything is an ISO calendar date counted in whole UTC days, so no reader's
// time zone can move an event to the wrong column.

const DAY_MS = 86_400_000;
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const ymd = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return { y: y!, m: m!, d: d! };
};
const serial = (iso: string) => {
  const { y, m, d } = ymd(iso);
  return Date.UTC(y, m - 1, d) / DAY_MS;
};
const fromSerial = (n: number) => new Date(n * DAY_MS).toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => fromSerial(serial(iso) + n);
const weekdayOf = (iso: string) => new Date(serial(iso) * DAY_MS).getUTCDay();
/** Weeks start on Monday, as the team's do. */
const mondayOf = (iso: string) => addDays(iso, -((weekdayOf(iso) + 6) % 7));

function addMonths(iso: string, n: number): string {
  const { y, m, d } = ymd(iso);
  const first = new Date(Date.UTC(y, m - 1 + n, 1));
  const lastDay = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return fromSerial(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), Math.min(d, lastDay)) / DAY_MS);
}

/** `Thursday 3 December`. */
const longDate = (iso: string) => {
  const { m, d } = ymd(iso);
  return `${WEEKDAYS[weekdayOf(iso)]} ${d} ${MONTHS[m - 1]}`;
};
/** `Thu 3 Dec`. */
const shortDate = (iso: string) => {
  const { m, d } = ymd(iso);
  return `${WEEKDAYS[weekdayOf(iso)]!.slice(0, 3)} ${d} ${MONTHS[m - 1]!.slice(0, 3)}`;
};

const ordinal = (n: number) => {
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${s}`;
};

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h! * 60 + m!;
};
const clock = (total: number) =>
  `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

const occursOn = (e: CalendarEvent, iso: string) => {
  const s = serial(iso);
  return s >= serial(e.date) && s <= serial(e.until ?? e.date);
};

function rangeLabel(view: ViewMode, selected: string): string {
  const { y, m } = ymd(selected);
  if (view === "day") return `${longDate(selected)} ${y}`;
  if (view === "month") return `${MONTHS[m - 1]} ${y}`;
  const start = mondayOf(selected);
  const end = addDays(start, 6);
  const a = ymd(start);
  const b = ymd(end);
  if (a.y !== b.y) return `${a.d} ${MONTHS[a.m - 1]} ${a.y} to ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${MONTHS[a.m - 1]} to ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  return `${a.d} to ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
}

// ─── Calendars and people ─────────────────────────────────────────────────────

const calendarOf = (id: CalendarId) => CALENDARS.find((c) => c.id === id) ?? CALENDARS[0]!;
const chartVar = (id: CalendarId) => ({ "--event": `var(--color-chart-${calendarOf(id).chart})` }) as CSSProperties;
const person = (id: string) => TEAM.find((m) => m.id === id);

function whenText(e: CalendarEvent): string {
  if (!e.start) {
    return e.until && e.until !== e.date ? `${longDate(e.date)} to ${longDate(e.until)}, all day` : `${longDate(e.date)}, all day`;
  }
  return `${longDate(e.date)}, ${e.start} to ${e.end}`;
}

function peopleText(ids: string[]): string {
  const names = ids.map((id) => (id === ME.id ? "you" : person(id)?.name.split(" ")[0] ?? id));
  if (names.length <= 2) return names.join(" and ");
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]}`;
  return `${names.slice(0, 2).join(", ")} and ${names.length - 2} others`;
}

// ─── Grid geometry ────────────────────────────────────────────────────────────

const FIRST_HOUR = 7;
const LAST_HOUR = 21;
const HOURS = Array.from({ length: LAST_HOUR - FIRST_HOUR }, (_, i) => FIRST_HOUR + i);

/**
 * Lanes for events that overlap. Each later lane is drawn offset to the right
 * and on top, as Google Calendar does, so every event keeps most of the
 * column's width instead of a sliver of it.
 */
function layoutDay(events: CalendarEvent[]): Map<string, { lane: number; lanes: number }> {
  const sorted = [...events].sort(
    (a, b) => minutes(a.start!) - minutes(b.start!) || minutes(b.end!) - minutes(a.end!),
  );
  const out = new Map<string, { lane: number; lanes: number }>();
  let cluster: { id: string; lane: number }[] = [];
  let laneEnds: number[] = [];
  let clusterEnd = -1;
  const flush = () => {
    for (const c of cluster) out.set(c.id, { lane: c.lane, lanes: laneEnds.length });
    cluster = [];
    laneEnds = [];
    clusterEnd = -1;
  };
  for (const e of sorted) {
    const s = minutes(e.start!);
    const end = minutes(e.end!);
    if (cluster.length && s >= clusterEnd) flush();
    let lane = laneEnds.findIndex((t) => t <= s);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(end);
    } else {
      laneEnds[lane] = end;
    }
    cluster.push({ id: e.id, lane });
    clusterEnd = Math.max(clusterEnd, end);
  }
  flush();
  return out;
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type ViewMode = "day" | "week" | "month";

const VIEW_ITEMS = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week" },
  { value: "month", label: "Month" },
];

const CALENDAR_OPTIONS = CALENDARS.map((c) => ({ value: c.id, label: c.label }));

export function SchedulePage() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const rangeId = useId();
  const [selected, setSelected] = useState(TODAY);
  const [view, setView] = useState<ViewMode>("week");
  const [visible, setVisible] = useState<string[]>(() => CALENDARS.map((c) => c.id));
  const [events, setEvents] = useState<CalendarEvent[]>(EVENTS);

  const shown = useMemo(() => events.filter((e) => visible.includes(e.calendar)), [events, visible]);
  const pickerValue = useMemo(() => [selected], [selected]);
  const days = useMemo(
    () => (view === "day" ? [selected] : Array.from({ length: 7 }, (_, i) => addDays(mondayOf(selected), i))),
    [view, selected],
  );

  const step = (dir: 1 | -1) =>
    setSelected((s) => (view === "day" ? addDays(s, dir) : view === "week" ? addDays(s, 7 * dir) : addMonths(s, dir)));

  const openDay = (iso: string) => {
    setSelected(iso);
    setView("day");
  };

  const remove = (event: CalendarEvent) => {
    setEvents((es) => es.filter((e) => e.id !== event.id));
    toast.add({ title: "Event deleted", description: `${event.title} is off the calendar.`, type: "success" });
  };

  const create = (added: CalendarEvent[], summary: string) => {
    const first = added[0];
    if (!first) return;
    setEvents((es) => [...es, ...added]);
    // Show where it landed: its day, on a calendar that is switched on.
    setSelected(first.date);
    setVisible((v) => (v.includes(first.calendar) ? v : [...v, first.calendar]));
    toast.add({ title: "Event added", description: summary, type: "success" });
  };

  return (
    <div className={styles.root}>
      <PageHeader
        title="Schedule"
        description="Launches, the support rota and workshops, on one calendar for the whole team."
        actions={
          <div className={styles.headerActions}>
            <DatePicker
              className={styles.jump}
              label="Go to date"
              locale="en-GB"
              value={pickerValue}
              onValueChange={(v) => v[0] && setSelected(v[0])}
            />
            <SegmentedControl
              aria-label="Calendar view"
              items={VIEW_ITEMS}
              value={view}
              onValueChange={(v) => setView(v as ViewMode)}
            />
            <NewEventDialog defaultDate={selected} onCreate={create} />
          </div>
        }
      />

      <div className={styles.layout}>
        <aside className={styles.rail} aria-label="Dates and calendars">
          <Calendar
            // The grid keeps its own month in view; a jump to another month
            // remounts it there.
            key={selected.slice(0, 7)}
            className={styles.mini}
            weekStartsOn={1}
            value={selected}
            onValueChange={(v) => v && setSelected(v)}
          />
          <Listbox
            className={styles.calendars}
            label="Calendars"
            size="sm"
            selectionMode="multiple"
            options={CALENDAR_OPTIONS}
            value={visible}
            onValueChange={setVisible}
          />
        </aside>

        <section className={styles.main} aria-labelledby={rangeId}>
          <div className={styles.toolbar}>
            <Button intent="secondary" size="sm" onClick={() => setSelected(TODAY)}>
              Today
            </Button>
            <div className={styles.stepper}>
              <Button
                intent="ghost"
                size="sm"
                icon={icon("chevronLeft")}
                aria-label={`Previous ${view}`}
                onClick={() => step(-1)}
              />
              <Button
                intent="ghost"
                size="sm"
                icon={icon("chevronRight")}
                aria-label={`Next ${view}`}
                onClick={() => step(1)}
              />
            </div>
            <h2 id={rangeId} className={styles.range} aria-live="polite">
              {rangeLabel(view, selected)}
            </h2>
            <span className={styles.zone}>
              <Icon name={icon("clock")} size={16} />
              Times in GMT
            </span>
          </div>

          {visible.length === 0 && (
            <p className={styles.hidden}>Every calendar is hidden. Switch one on under Calendars to see its events.</p>
          )}

          {view === "month" ? (
            <MonthGrid month={selected} selected={selected} events={shown} onOpenDay={openDay} onDelete={remove} />
          ) : (
            <TimeGrid days={days} events={shown} onOpenDay={openDay} onDelete={remove} single={view === "day"} />
          )}
        </section>
      </div>

      <Card padding="lg">
        <GanttChart
          label="Pod Max launch plan"
          description="Each team's work from the product photos to launch day"
          data={LAUNCH_PLAN}
          index="task"
          indexLabel="Task"
          start="start"
          end="end"
          group="team"
          groupLabel="Team"
          references={[{ label: "Today", value: TODAY }]}
          locale="en-GB"
        />
      </Card>
    </div>
  );
}

// ─── Event and its details ────────────────────────────────────────────────────

function EventPopover({
  event,
  className,
  style,
  children,
  onDelete,
}: {
  event: CalendarEvent;
  className: string;
  style?: CSSProperties;
  children: ReactNode;
  onDelete: (e: CalendarEvent) => void;
}) {
  const icon = useAppIcon();
  const cal = calendarOf(event.calendar);
  const people = event.attendees.map((id) => person(id)).filter((p) => p != null);

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            className={className}
            style={{ ...chartVar(event.calendar), ...style }}
            title={event.start ? `${event.title}, ${event.start} to ${event.end}` : event.title}
          />
        }
        aria-label={`${event.title}, ${whenText(event)}, ${cal.label}`}
      >
        {children}
      </PopoverTrigger>
      <PopoverContent side="right" align="start" className={styles.details} style={chartVar(event.calendar)}>
        <PopoverTitle className={styles.detailsTitle}>{event.title}</PopoverTitle>
        <ul className={styles.facts}>
          <li>
            <Icon name={icon("clock")} size={16} />
            <span>{whenText(event)}</span>
          </li>
          <li>
            <span className={styles.factDot} aria-hidden="true" />
            <span>{cal.label}</span>
          </li>
          {event.location && (
            <li>
              <Icon name={icon(event.location.startsWith("Video") || event.location.startsWith("Livestream") ? "video" : "mapPin")} size={16} />
              <span>{event.location}</span>
            </li>
          )}
          {event.series && (
            <li>
              <Icon name={icon("refresh")} size={16} />
              <span>Part of a repeating series</span>
            </li>
          )}
        </ul>
        {event.notes && <p className={styles.notes}>{event.notes}</p>}
        {people.length > 0 && (
          <div className={styles.people}>
            <AvatarGroup
              items={people.map((p) => ({ name: p.name, src: personPhoto(p.name) }))}
              max={5}
              size="sm"
              label={`${people.length === 1 ? "Attendee" : "Attendees"} of ${event.title}`}
            />
            <span>{peopleText(event.attendees)}</span>
          </div>
        )}
        <div className={styles.detailsActions}>
          <Button intent="destructive-ghost" size="sm" icon={icon("trash")} onClick={() => onDelete(event)}>
            Delete event
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}

// ─── Day and week ─────────────────────────────────────────────────────────────

function TimeGrid({
  days,
  events,
  single,
  onOpenDay,
  onDelete,
}: {
  days: string[];
  events: CalendarEvent[];
  single: boolean;
  onOpenDay: (iso: string) => void;
  onDelete: (e: CalendarEvent) => void;
}) {
  const first = serial(days[0]!);
  const last = serial(days[days.length - 1]!);
  const allDay = events
    .filter((e) => !e.start && serial(e.date) <= last && serial(e.until ?? e.date) >= first)
    .sort((a, b) => serial(a.date) - serial(b.date) || a.title.localeCompare(b.title));

  const gridStyle = { "--days": days.length, "--rows": HOURS.length } as CSSProperties;

  return (
    <div className={cx(styles.gridScroll, single && styles.gridSingle)}>
      <div className={styles.grid} style={gridStyle}>
        <div className={styles.heads}>
          <span className={styles.corner} aria-hidden="true" />
          {days.map((iso) => {
            const { d } = ymd(iso);
            const today = iso === TODAY;
            return (
              <div key={iso} className={cx(styles.head, today && styles.headToday)}>
                <button
                  type="button"
                  className={styles.headButton}
                  onClick={() => onOpenDay(iso)}
                  aria-label={`${longDate(iso)}${today ? ", today" : ""}. Show the day`}
                  aria-current={today ? "date" : undefined}
                >
                  <span className={styles.headDay}>{WEEKDAYS[weekdayOf(iso)]!.slice(0, 3)}</span>
                  <span className={styles.headDate}>{d}</span>
                </button>
              </div>
            );
          })}
        </div>

        <div className={styles.allDayRow}>
          <span className={styles.gutterLabel}>All day</span>
          <div className={styles.allDayLane}>
            {allDay.map((e) => {
              const from = Math.max(0, serial(e.date) - first);
              const to = Math.min(days.length - 1, serial(e.until ?? e.date) - first);
              return (
                <EventPopover
                  key={e.id}
                  event={e}
                  className={styles.span}
                  style={{ gridColumn: `${from + 1} / ${to + 2}` }}
                  onDelete={onDelete}
                >
                  <span className={styles.spanTitle}>{e.title}</span>
                </EventPopover>
              );
            })}
          </div>
        </div>

        <div className={styles.body}>
          <div className={styles.hours} aria-hidden="true">
            {HOURS.map((h) => (
              <span key={h} className={styles.hour} style={{ "--at": h - FIRST_HOUR } as CSSProperties}>
                {clock(h * 60)}
              </span>
            ))}
          </div>
          {days.map((iso) => {
            const timed = events.filter((e) => e.start && e.date === iso);
            const lanes = layoutDay(timed);
            return (
              <div key={iso} className={cx(styles.column, iso === TODAY && styles.columnToday)}>
                <h3 className={styles.srOnly}>{longDate(iso)}</h3>
                {timed.map((e) => {
                  const start = Math.max(minutes(e.start!), FIRST_HOUR * 60);
                  const end = Math.min(minutes(e.end!), LAST_HOUR * 60);
                  const place = lanes.get(e.id) ?? { lane: 0, lanes: 1 };
                  const len = (end - start) / 60;
                  // Title first, always: a short block keeps it on one line
                  // beside its start time, a longer one gets the lines it has
                  // room for above the full time range.
                  const short = end - start <= 45;
                  return (
                    <EventPopover
                      key={e.id}
                      event={e}
                      className={cx(styles.block, short && styles.blockShort)}
                      style={
                        {
                          "--top": (start - FIRST_HOUR * 60) / 60,
                          "--len": len,
                          "--lane": place.lane,
                          "--lanes": place.lanes,
                          "--clamp": Math.max(1, Math.floor(len * 2) - 1),
                        } as CSSProperties
                      }
                      onDelete={onDelete}
                    >
                      <span className={styles.blockTitle}>{e.title}</span>
                      <span className={styles.blockTime}>{short ? e.start : `${e.start}–${e.end}`}</span>
                    </EventPopover>
                  );
                })}
                {timed.length === 0 && <p className={styles.srOnly}>No timed events</p>}
                {iso === TODAY && (
                  <span
                    className={styles.now}
                    style={{ "--top": (minutes(NOW_TIME) - FIRST_HOUR * 60) / 60 } as CSSProperties}
                    aria-hidden="true"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// ─── Month ────────────────────────────────────────────────────────────────────

const MONTH_SHOWN = 3;

function MonthGrid({
  month,
  selected,
  events,
  onOpenDay,
  onDelete,
}: {
  month: string;
  selected: string;
  events: CalendarEvent[];
  onOpenDay: (iso: string) => void;
  onDelete: (e: CalendarEvent) => void;
}) {
  const { y, m } = ymd(month);
  const firstOfMonth = `${y}-${String(m).padStart(2, "0")}-01`;
  const lastOfMonth = addDays(addMonths(firstOfMonth, 1), -1);
  const start = mondayOf(firstOfMonth);
  const weeks = Math.ceil((serial(lastOfMonth) - serial(start) + 1) / 7);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));

  return (
    <div className={styles.gridScroll}>
      <div className={styles.month}>
        <div className={styles.monthHead} aria-hidden="true">
          {[1, 2, 3, 4, 5, 6, 0].map((w) => (
            <span key={w}>{WEEKDAYS[w]!.slice(0, 3)}</span>
          ))}
        </div>
        <ol className={styles.monthCells}>
          {cells.map((iso) => {
            const dayEvents = events
              .filter((e) => occursOn(e, iso))
              .sort((a, b) => (a.start ? minutes(a.start) : -1) - (b.start ? minutes(b.start) : -1));
            const outside = ymd(iso).m !== m;
            const more = dayEvents.length - MONTH_SHOWN;
            return (
              <li
                key={iso}
                className={cx(
                  styles.cell,
                  outside && styles.cellOutside,
                  iso === TODAY && styles.cellToday,
                  iso === selected && styles.cellSelected,
                )}
              >
                <button
                  type="button"
                  className={styles.cellDate}
                  onClick={() => onOpenDay(iso)}
                  aria-label={`${longDate(iso)}, ${dayEvents.length === 0 ? "no events" : `${dayEvents.length} ${dayEvents.length === 1 ? "event" : "events"}`}. Show the day`}
                  aria-current={iso === TODAY ? "date" : undefined}
                >
                  {ymd(iso).d}
                </button>
                <div className={styles.cellEvents}>
                  {dayEvents.slice(0, MONTH_SHOWN).map((e) => (
                    <EventPopover
                      key={e.id}
                      event={e}
                      className={cx(styles.pill, !e.start && styles.pillAllDay)}
                      onDelete={onDelete}
                    >
                      {e.start && <span className={styles.pillTime}>{e.start}</span>}
                      <span className={styles.pillTitle}>{e.title}</span>
                    </EventPopover>
                  ))}
                  {more > 0 && (
                    <button
                      type="button"
                      className={styles.more}
                      onClick={() => onOpenDay(iso)}
                      aria-label={`${more} more ${more === 1 ? "event" : "events"} on ${longDate(iso)}`}
                    >
                      {more} more
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}

// ─── New event ────────────────────────────────────────────────────────────────

type Repeat = "none" | "daily" | "weekdays" | "weekly" | "monthly";

const DURATIONS = [
  { value: "15", label: "15 minutes" },
  { value: "30", label: "30 minutes" },
  { value: "45", label: "45 minutes" },
  { value: "60", label: "1 hour" },
  { value: "90", label: "1 hour 30 minutes" },
  { value: "120", label: "2 hours" },
  { value: "180", label: "3 hours" },
];

/** Every date a series lands on, from its first day to `until`. Capped, as a real calendar caps them. */
function occurrences(first: string, repeat: Repeat, until: string): string[] {
  if (repeat === "none") return [first];
  const out: string[] = [];
  const end = serial(until);
  for (let i = 0; out.length < 120; i++) {
    const date =
      repeat === "daily" || repeat === "weekdays"
        ? addDays(first, i)
        : repeat === "weekly"
          ? addDays(first, i * 7)
          : addMonths(first, i);
    if (serial(date) > end) break;
    const wd = weekdayOf(date);
    if (repeat === "weekdays" && (wd === 0 || wd === 6)) continue;
    out.push(date);
  }
  return out;
}

function NewEventDialog({
  defaultDate,
  onCreate,
}: {
  defaultDate: string;
  onCreate: (events: CalendarEvent[], summary: string) => void;
}) {
  const icon = useAppIcon();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [calendar, setCalendar] = useState<CalendarId>("launches");
  const [allDay, setAllDay] = useState(false);
  const [start, setStart] = useState("");
  const [duration, setDuration] = useState("60");
  const [repeat, setRepeat] = useState<Repeat>("none");
  const [until, setUntil] = useState("");
  const [errors, setErrors] = useState<{ title?: string; start?: string; until?: string }>({});

  const date = start.slice(0, 10);
  const time = start.slice(11, 16) || "10:00";

  // Each time it opens, it starts from the day on screen: at the next hour
  // today, or ten in the morning on any other day.
  const reset = () => {
    setTitle("");
    setCalendar("launches");
    setAllDay(false);
    setStart(`${defaultDate}T${defaultDate === TODAY ? clock((Math.floor(minutes(NOW_TIME) / 60) + 1) * 60) : "10:00"}`);
    setDuration("60");
    setRepeat("none");
    setUntil(addDays(defaultDate, 27));
    setErrors({});
  };

  const repeatOptions = useMemo(() => {
    const day = date || defaultDate;
    return [
      { value: "none", label: "Does not repeat" },
      { value: "daily", label: "Every day" },
      { value: "weekdays", label: "Every weekday, Monday to Friday" },
      { value: "weekly", label: `Every week on ${WEEKDAYS[weekdayOf(day)]}` },
      { value: "monthly", label: `Every month on the ${ordinal(ymd(day).d)}` },
    ];
  }, [date, defaultDate]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const next: typeof errors = {};
    if (!title.trim()) next.title = "Give the event a name.";
    if (!date) next.start = allDay ? "Choose a date." : "Choose when it starts.";
    if (repeat !== "none" && (!until || (date && until < date))) next.until = "Choose a day on or after the first one.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const end = Math.min(minutes(time) + Number(duration), 23 * 60 + 59);
    const series = `new-${Date.now()}`;
    const dates = occurrences(date, repeat, until);
    const added: CalendarEvent[] = dates.map((d, i) => ({
      id: `${series}-${i}`,
      title: title.trim(),
      calendar,
      date: d,
      start: allDay ? undefined : time,
      end: allDay ? undefined : clock(end),
      attendees: [ME.id],
      series: repeat === "none" ? undefined : series,
    }));

    const where = `${shortDate(date)}${allDay ? ", all day" : ` at ${time}`}, on the ${calendarOf(calendar).label} calendar.`;
    const again =
      repeat === "none"
        ? ""
        : ` ${repeatOptions.find((o) => o.value === repeat)!.label} until ${shortDate(until)}, ${dates.length} in all.`;
    onCreate(added, `${title.trim()}: ${where}${again}`);
    setOpen(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (next) reset();
        setOpen(next);
      }}
    >
      <DialogTrigger render={<Button icon={icon("plus")}>New event</Button>} />
      <DialogContent size="md">
        <DialogTitle>New event</DialogTitle>
        <DialogDescription>Everyone who follows the calendar sees it straight away.</DialogDescription>
        <form className={styles.form} onSubmit={submit} noValidate>
          <Input
            label="Title"
            placeholder="Pod Max unboxing livestream"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            error={errors.title}
            required
          />
          <Select
            label="Calendar"
            options={CALENDAR_OPTIONS}
            value={calendar}
            onValueChange={(v) => setCalendar(v as CalendarId)}
          />
          <Switch label="All day" checked={allDay} onCheckedChange={setAllDay} />
          <div className={styles.formRow}>
            {allDay ? (
              <DateInput
                label="Date"
                value={date}
                onChange={(e) => setStart(`${e.target.value}T${time}`)}
                error={errors.start}
              />
            ) : (
              <>
                <DateTimeInput
                  label="Starts"
                  value={start}
                  step={900}
                  onChange={(e) => setStart(e.target.value)}
                  error={errors.start}
                  helperText="GMT, like the rest of the calendar."
                />
                <Select label="Duration" options={DURATIONS} value={duration} onValueChange={setDuration} />
              </>
            )}
          </div>
          <div className={styles.formRow}>
            <Select
              label="Repeat"
              options={repeatOptions}
              value={repeat}
              onValueChange={(v) => setRepeat(v as Repeat)}
            />
            {repeat !== "none" && (
              <DateInput
                label="Repeat until"
                value={until}
                min={date || undefined}
                onChange={(e) => setUntil(e.target.value)}
                error={errors.until}
              />
            )}
          </div>
          <DialogFooter className={styles.formFooter}>
            <DialogClose render={<Button intent="secondary">Cancel</Button>} />
            <Button type="submit">Save event</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
