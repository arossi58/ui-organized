import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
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
  Select,
  Switch,
  useToastManager,
} from "@ui-organized/react";
import {
  EventCalendar,
  type EventCalendarEvent,
  type EventCalendarRange,
  type EventCalendarView,
} from "@ui-organized/react-blocks";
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

// ─── The calendar's words ─────────────────────────────────────────────────────
// EventCalendar formats nothing and never reads the clock: the page gives it
// its own British dates and 24-hour GMT times, and its own today and now.

function formatTitle(range: EventCalendarRange): string {
  const { y, m } = ymd(range.date);
  if (range.view === "day") return `${longDate(range.date)} ${y}`;
  if (range.view === "month" || range.view === "agenda") return `${MONTHS[m - 1]} ${y}`;
  const a = ymd(range.start);
  const b = ymd(range.end);
  if (a.y !== b.y) return `${a.d} ${MONTHS[a.m - 1]} ${a.y} to ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  if (a.m !== b.m) return `${a.d} ${MONTHS[a.m - 1]} to ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
  return `${a.d} to ${b.d} ${MONTHS[b.m - 1]} ${b.y}`;
}

const formatWeekday = (iso: string, style: "short" | "long") =>
  style === "short" ? WEEKDAYS[weekdayOf(iso)]!.slice(0, 3) : WEEKDAYS[weekdayOf(iso)]!;

/** Times are already 24-hour GMT, as the team reads them. */
const formatTime = (hhmm: string) => hhmm;

const VIEW_LABELS: Record<EventCalendarView, string> = {
  month: "Month",
  week: "Week",
  day: "Day",
  agenda: "Agenda",
};

/** An event as the calendar takes it. Its calendar's name rides in the description, so colour is never the only clue. */
function toCalendarEvent(e: CalendarEvent): EventCalendarEvent {
  const cal = calendarOf(e.calendar);
  return {
    id: e.id,
    title: e.title,
    start: e.start ? `${e.date}T${e.start}` : e.date,
    end: e.start ? `${e.date}T${e.end}` : (e.until ?? e.date),
    allDay: !e.start,
    color: cal.chart as EventCalendarEvent["color"],
    description: e.location ? `${cal.label}, ${e.location}` : cal.label,
  };
}

// ─── Page ─────────────────────────────────────────────────────────────────────

const CALENDAR_OPTIONS = CALENDARS.map((c) => ({ value: c.id, label: c.label }));

export function SchedulePage() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const [selected, setSelected] = useState(TODAY);
  const [view, setView] = useState<EventCalendarView>("week");
  const [visible, setVisible] = useState<string[]>(() => CALENDARS.map((c) => c.id));
  const [events, setEvents] = useState<CalendarEvent[]>(EVENTS);
  const [openId, setOpenId] = useState<string | null>(null);

  const shown = useMemo(
    () => events.filter((e) => visible.includes(e.calendar)).map(toCalendarEvent),
    [events, visible],
  );
  const pickerValue = useMemo(() => [selected], [selected]);
  const open = events.find((e) => e.id === openId) ?? null;

  const remove = (event: CalendarEvent) => {
    setOpenId(null);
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

        <div className={styles.main}>
          {visible.length === 0 && (
            <p className={styles.hidden}>Every calendar is hidden. Switch one on under Calendars to see its events.</p>
          )}
          <EventCalendar
            title="Team calendar"
            events={shown}
            view={view}
            onViewChange={setView}
            viewLabels={VIEW_LABELS}
            viewLabel="Calendar view"
            date={selected}
            onDateChange={setSelected}
            today={TODAY}
            now={NOW_TIME}
            todayLabel="Today"
            previousLabel={`Previous ${view === "agenda" ? "month" : view}`}
            nextLabel={`Next ${view === "agenda" ? "month" : view}`}
            formatTitle={formatTitle}
            formatWeekday={formatWeekday}
            formatDay={longDate}
            formatTime={formatTime}
            weekStartsOn={1}
            dayStartHour={7}
            dayEndHour={21}
            allDayLabel="All day"
            noEventsLabel="No events"
            continuedLabel="Continued"
            onEventActivate={setOpenId}
            actions={
              <span className={styles.zone}>
                <Icon name={icon("clock")} size={16} />
                Times in GMT
              </span>
            }
          />
        </div>
      </div>

      <EventDetails event={open} onClose={() => setOpenId(null)} onDelete={remove} />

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

// ─── An event's details ───────────────────────────────────────────────────────

/** What opens when an event on the calendar is pressed: everything about it, and a way to delete it. */
function EventDetails({
  event,
  onClose,
  onDelete,
}: {
  event: CalendarEvent | null;
  onClose: () => void;
  onDelete: (e: CalendarEvent) => void;
}) {
  const icon = useAppIcon();
  // Keeps the last event while the dialog animates closed.
  const [last, setLast] = useState(event);
  if (event && event !== last) setLast(event);
  const shownEvent = event ?? last;
  if (!shownEvent) return null;

  const cal = calendarOf(shownEvent.calendar);
  const people = shownEvent.attendees.map((id) => person(id)).filter((p) => p != null);
  const video = shownEvent.location?.startsWith("Video") || shownEvent.location?.startsWith("Livestream");

  return (
    <Dialog open={event !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent size="sm" className={styles.details} style={chartVar(shownEvent.calendar)}>
        <DialogTitle>{shownEvent.title}</DialogTitle>
        <DialogDescription>{whenText(shownEvent)}</DialogDescription>
        <ul className={styles.facts}>
          <li>
            <span className={styles.factDot} aria-hidden="true" />
            <span>{cal.label}</span>
          </li>
          {shownEvent.location && (
            <li>
              <Icon name={icon(video ? "video" : "mapPin")} size={16} />
              <span>{shownEvent.location}</span>
            </li>
          )}
          {shownEvent.series && (
            <li>
              <Icon name={icon("refresh")} size={16} />
              <span>Part of a repeating series</span>
            </li>
          )}
        </ul>
        {shownEvent.notes && <p className={styles.notes}>{shownEvent.notes}</p>}
        {people.length > 0 && (
          <div className={styles.people}>
            <AvatarGroup
              items={people.map((p) => ({ name: p.name, src: personPhoto(p.name) }))}
              max={5}
              size="sm"
              label={`${people.length === 1 ? "Attendee" : "Attendees"} of ${shownEvent.title}`}
            />
            <span>{peopleText(shownEvent.attendees)}</span>
          </div>
        )}
        <DialogFooter className={styles.detailsActions}>
          <Button intent="destructive-ghost" size="sm" icon={icon("trash")} onClick={() => onDelete(shownEvent)}>
            Delete event
          </Button>
          <DialogClose render={<Button intent="secondary" size="sm">Close</Button>} />
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
