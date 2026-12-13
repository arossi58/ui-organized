import { useEffect, useRef, useState } from "react";
import {
  Button,
  CheckboxCardGroup,
  DescriptionList,
  Input,
  RadioCardGroup,
  Select,
  Switch,
} from "@ui-organized/react";
import { StatusPage, Wizard, type WizardStep } from "@ui-organized/react-blocks";
import { useBuilderStore } from "../../../state/themeState";
import { useAppIcon } from "../icons";
import { PRODUCTS, productById } from "../data";
import { SiteFooter, SiteHeader, asButton } from "./SiteChrome";
import styles from "./GetStartedPage.module.css";

/**
 * mossway.co/start: what a new owner does once the box is open. Four steps in
 * a Wizard (the garden, where it lives, what goes in it, reminders), then a
 * StatusPage that says it worked.
 *
 * The answers live here, since the Wizard renders one step at a time, and
 * `validateStep` checks the step being left: it puts each error under its
 * field and moves focus to the first. Leaving the second step also looks up
 * the sunrise, which takes a moment, so the forward button shows it waiting.
 * Nothing is saved or sent.
 */

// ─── Content ──────────────────────────────────────────────────────────────────

/** How many pods each garden holds. */
const SLOTS: Record<string, number> = { "pod-2": 3, "pod-max": 6 };

const GARDENS = PRODUCTS.filter((p) => p.id in SLOTS);

const ROOMS = [
  { value: "kitchen", label: "Kitchen counter" },
  { value: "windowsill", label: "Windowsill" },
  { value: "living", label: "Living room" },
  { value: "office", label: "Desk or office" },
];

const LIGHT = [
  { value: "none", label: "Almost none" },
  { value: "some", label: "An hour or two" },
  { value: "lots", label: "Sun most of the day" },
];

const PODS = [
  { value: "basil", label: "Genovese basil", description: "Ready in 4 weeks" },
  { value: "mint", label: "Mint", description: "Ready in 4 weeks" },
  { value: "chives", label: "Chives", description: "Ready in 5 weeks" },
  { value: "parsley", label: "Flat-leaf parsley", description: "Ready in 5 weeks" },
  { value: "butterhead", label: "Butterhead lettuce", description: "Ready in 4 weeks" },
  { value: "rocket", label: "Rocket", description: "Ready in 3 weeks" },
  { value: "padron", label: "Padrón chili", description: "Ready in 10 weeks" },
  { value: "tomato", label: "Cherry tomato", description: "Ready in 12 weeks" },
];

/** A pretend sunrise for whatever city is typed: steady for the same name, and plausible. */
function sunriseFor(city: string): string {
  const sum = [...city.trim().toLowerCase()].reduce((total, ch) => total + ch.charCodeAt(0), 0);
  const minutes = 6 * 60 + 40 + (sum % 95);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, "0")}`;
}

interface Answers {
  garden: string;
  name: string;
  room: string;
  city: string;
  light: string;
  pods: string[];
  water: boolean;
  harvest: boolean;
  email: string;
}

const EMPTY: Answers = {
  garden: "",
  name: "",
  room: "",
  city: "",
  light: "",
  pods: [],
  water: false,
  harvest: false,
  email: "",
};

type Errors = Partial<Record<keyof Answers, string>>;

/** What stops each step, by field. Empty when the step may be left. */
function check(step: string, a: Answers): Errors {
  const found: Errors = {};
  if (step === "garden") {
    if (!a.garden) found.garden = "Pick the garden that was in the box.";
    if (a.name.trim() === "") found.name = "Give your garden a name.";
  }
  if (step === "spot") {
    if (!a.room) found.room = "Pick the spot closest to yours.";
    if (a.city.trim() === "")
      found.city = "Enter a city, so the light knows when the sun comes up.";
  }
  if (step === "pods") {
    const slots = SLOTS[a.garden] ?? 3;
    if (a.pods.length === 0) found.pods = "Pick at least one pod to plant.";
    else if (a.pods.length > slots)
      found.pods = `${productById(a.garden).name} holds ${slots} pods. Take ${a.pods.length - slots} out.`;
  }
  if (step === "reminders") {
    const wanted = a.water || a.harvest;
    const email = a.email.trim();
    if (wanted && email === "")
      found.email = "Enter an email for the reminders, or turn them both off.";
    else if (email !== "" && !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(email))
      found.email = "Enter a valid email address.";
  }
  return found;
}

const labelOf = (options: { value: string; label: string }[], value: string) =>
  options.find((o) => o.value === value)?.label ?? "";

// ─── Page ─────────────────────────────────────────────────────────────────────

export function GetStartedPage() {
  const icon = useAppIcon();
  const go = useBuilderStore((s) => s.setActiveExample);

  const [answers, setAnswers] = useState<Answers>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [step, setStep] = useState("garden");
  const [sunrise, setSunrise] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [done, setDone] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const doneRef = useRef<HTMLElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (run: () => void, ms: number) => {
    timers.current.push(window.setTimeout(run, ms));
  };

  // The Wizard leaves the page when it completes, and focus with it: the
  // message that replaces it takes focus, so a keyboard carries on from there.
  useEffect(() => {
    if (done) doneRef.current?.focus();
  }, [done]);

  const set = <K extends keyof Answers>(key: K, value: Answers[K]) => {
    setAnswers((before) => ({ ...before, [key]: value }));
    setErrors((before) => ({ ...before, [key]: undefined }));
  };

  /**
   * Focus lands on the first field with an error, as it does in a Contact
   * form. The Wizard leaves this to its caller, so each field sits in a
   * `data-field` wrapper and the first control inside the first one wins.
   */
  const focusFirstInvalid = (found: Errors) => {
    const first = (Object.keys(EMPTY) as (keyof Answers)[]).find((key) => found[key]);
    rootRef.current
      ?.querySelector<HTMLElement>(
        `[data-field="${first}"] :is(input, textarea, button, [tabindex="0"])`,
      )
      ?.focus();
  };

  const validateStep = (id: string): boolean | Promise<boolean> => {
    const found = check(id, answers);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      focusFirstInvalid(found);
      return false;
    }
    // The light is set by the city's sunrise, which is "looked up" on the way out of the step.
    if (id === "spot") {
      return new Promise((resolve) => {
        later(() => {
          setSunrise(sunriseFor(answers.city));
          resolve(true);
        }, 800);
      });
    }
    return true;
  };

  const complete = () => {
    setStarting(true);
    later(() => {
      setStarting(false);
      setDone(true);
    }, 1000);
  };

  const again = () => {
    setAnswers(EMPTY);
    setErrors({});
    setSunrise(null);
    setStep("garden");
    setDone(false);
  };

  const slots = SLOTS[answers.garden] ?? 3;
  const garden = answers.garden ? productById(answers.garden) : null;

  const steps: WizardStep[] = [
    {
      id: "garden",
      title: "Your garden",
      description: "Tell us which Pod came out of the box, and what to call it in the app.",
      content: (
        <div className={styles.fields}>
          <div data-field="garden">
            <RadioCardGroup
              label="Which garden is it?"
              name="garden"
              columns={2}
              options={GARDENS.map((p) => ({
                value: p.id,
                label: p.name,
                description: `${SLOTS[p.id]} pods`,
                icon: icon(p.id === "pod-max" ? "sparkles" : "leaf"),
              }))}
              value={answers.garden}
              onValueChange={(value) => {
                set("garden", value);
                // A smaller garden can't keep more pods than it holds.
                setErrors((before) => ({ ...before, pods: undefined }));
              }}
              error={errors.garden}
            />
          </div>
          <div data-field="name">
            <Input
              label="Name your garden"
              name="garden-name"
              placeholder="Kitchen basil"
              helperText="It shows on reminders, which helps once you have two."
              required
              value={answers.name}
              onChange={(event) => set("name", event.target.value)}
              error={errors.name}
            />
          </div>
        </div>
      ),
    },
    {
      id: "spot",
      title: "Where it lives",
      description: "The light follows your sunrise, so it needs to know roughly where you are.",
      content: (
        <div className={styles.fields}>
          <div data-field="room">
            <Select
              label="Where will it sit?"
              name="room"
              placeholder="Pick a spot"
              options={ROOMS}
              required
              value={answers.room}
              onValueChange={(value: string) => set("room", value)}
              error={errors.room}
            />
          </div>
          <div data-field="city">
            <Input
              label="Nearest city"
              name="city"
              placeholder="Leeds"
              autoComplete="address-level2"
              startIcon={icon("mapPin")}
              required
              value={answers.city}
              onChange={(event) => {
                set("city", event.target.value);
                setSunrise(null);
              }}
              error={errors.city}
            />
          </div>
          <Select
            label="Daylight the spot gets"
            name="light"
            placeholder="Not sure"
            helperText="A dark corner is fine. The light makes up the difference."
            options={LIGHT}
            value={answers.light}
            onValueChange={(value: string) => set("light", value)}
          />
        </div>
      ),
    },
    {
      id: "pods",
      title: "Your pods",
      description: garden
        ? `${garden.name} holds ${slots} pods. Pick what you're planting first; you can swap any of them later.`
        : "Pick what you're planting first; you can swap any of them later.",
      content: (
        <div className={styles.fields}>
          <div data-field="pods">
            <CheckboxCardGroup
              label={`What's going in? ${answers.pods.length} of ${slots} picked`}
              name="pods"
              columns={2}
              size="sm"
              options={PODS}
              value={answers.pods}
              onValueChange={(value) => set("pods", value)}
              error={errors.pods}
            />
          </div>
        </div>
      ),
    },
    {
      id: "reminders",
      title: "Reminders",
      description:
        "The Pod runs itself. These are the two times it needs you, if you'd like a nudge.",
      optional: true,
      content: (
        <div className={styles.fields}>
          {sunrise && (
            <p className={styles.sunrise}>
              Sunrise in {answers.city.trim()} is around {sunrise} this week, so that's when{" "}
              {answers.name.trim() || "your garden"} will wake up.
            </p>
          )}
          <div className={styles.switches}>
            <Switch
              label="Tell me when the tank needs topping up"
              checked={answers.water}
              onCheckedChange={(on) => set("water", on)}
            />
            <Switch
              label="Tell me when something is ready to cut"
              checked={answers.harvest}
              onCheckedChange={(on) => set("harvest", on)}
            />
          </div>
          <div data-field="email">
            <Input
              label="Email for reminders"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              startIcon={icon("mail")}
              value={answers.email}
              onChange={(event) => set("email", event.target.value)}
              error={errors.email}
            />
          </div>
        </div>
      ),
    },
  ];

  return (
    <div className={styles.start} ref={rootRef}>
      <SiteHeader
        current="get-started"
        actions={
          <Button size="sm" intent="secondary" icon={icon("chat")} onClick={() => go("contact")}>
            Need a hand?
          </Button>
        }
      />

      {done ? (
        <StatusPage
          ref={doneRef}
          tabIndex={-1}
          className={styles.body}
          status="success"
          title={`${answers.name.trim()} is growing`}
          description={`The light comes on at ${sunrise ?? "sunrise"} tomorrow. Fill the tank to the line, click the pods in, and look for the first sprouts in five to ten days.`}
          actions={[
            { label: "Read the first-week guide", onClick: () => go("blog") },
            { label: "Set up another garden", onClick: again },
          ]}
          renderLink={asButton}
        >
          <DescriptionList
            className={styles.summary}
            size="sm"
            divided
            items={[
              { term: "Garden", details: garden?.name ?? "" },
              { term: "Lives on the", details: labelOf(ROOMS, answers.room).toLowerCase() },
              {
                term: "Planted",
                details: answers.pods.map((p) => labelOf(PODS, p)).join(", "),
              },
              {
                term: "Reminders",
                details:
                  answers.water || answers.harvest ? `To ${answers.email.trim()}` : "Turned off",
              },
            ]}
          />
        </StatusPage>
      ) : (
        <Wizard
          className={styles.body}
          layout="sidebar"
          headingLevel={1}
          eyebrow="Get started"
          title="Set up your Pod"
          description="Four short steps, about two minutes. Have the garden plugged in and the tank empty."
          steps={steps}
          step={step}
          onStepChange={setStep}
          validateStep={validateStep}
          onWizardComplete={complete}
          completing={starting}
          backLabel="Back"
          nextLabel="Continue"
          completeLabel="Start growing"
          footer={
            <Button intent="link-neutral" onClick={() => go("docs")}>
              Read the setup guide instead
            </Button>
          }
        />
      )}

      <SiteFooter current="get-started" />
    </div>
  );
}
