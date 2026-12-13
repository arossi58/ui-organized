import {
  createElement,
  forwardRef,
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Button, SectionHeader, Steps } from "@ui-organized/react";
import {
  blockWizardStyles,
  cx,
  wizardCanGoTo,
  wizardIndex,
  wizardNext,
  wizardPrevious,
  wizardStepLabel,
} from "@ui-organized/blocks-core";
import { Section } from "../Section/Section.js";
import type { WizardProps } from "./Wizard.types.js";

type Level = 1 | 2 | 3 | 4 | 5 | 6;

/**
 * A form split into steps: an indicator of where the reader is, the current
 * step's fields under its title, and buttons to go back and forwards.
 *
 * The content is a real form, so Enter in a field is the forward button. Only
 * the current step is rendered. After each change focus moves to the new
 * step's title, and a polite live region says which step it is.
 */
export const Wizard = forwardRef<HTMLElement, WizardProps>(function Wizard(
  {
    eyebrow,
    title,
    description,
    actions,
    headingLevel = 2,
    steps,
    layout = "stacked",
    align = "start",
    step,
    defaultStep,
    onStepChange,
    validateStep,
    onWizardComplete,
    completing = false,
    backLabel,
    nextLabel,
    completeLabel,
    linear = true,
    stepLabel = "Step {current} of {total}",
    optionalLabel = "Optional",
    footer,
    className,
    ...props
  },
  ref,
) {
  const titleId = useId();
  const hasTitle = title != null;
  const named = props["aria-label"] != null || props["aria-labelledby"] != null;
  const stepLevel = (hasTitle ? Math.min(headingLevel + 1, 6) : headingLevel) as Level;

  const [ownStep, setOwnStep] = useState<string | undefined>(defaultStep);
  const index = wizardIndex(steps, step ?? ownStep);
  const current = steps[index];
  const currentId = current?.id;
  const previous = wizardPrevious(steps, currentId);
  const next = wizardNext(steps, currentId);

  // A `validateStep` promise that hasn't answered yet.
  const [pending, setPending] = useState(false);
  const busy = pending || completing;

  // What a late answer is checked against: the step it was asked about still
  // being the current one, and the wizard still being there.
  const live = useRef({ id: currentId, mounted: true });
  useEffect(() => {
    live.current.id = currentId;
  }, [currentId]);
  useEffect(() => {
    const state = live.current;
    state.mounted = true;
    return () => {
      state.mounted = false;
    };
  }, []);

  const goTo = (id: string) => {
    if (id === currentId) return;
    if (step === undefined) setOwnStep(id);
    onStepChange?.(id);
  };

  /** Ask `validateStep` whether the current step may be left, then run `then`. */
  const leave = (direction: "next" | "complete", then: () => void) => {
    if (busy || currentId === undefined) return;
    const answer = validateStep ? validateStep(currentId, direction) : true;
    if (typeof answer === "boolean") {
      if (answer) then();
      return;
    }
    const asked = currentId;
    setPending(true);
    answer
      .catch(() => false)
      .then((ok) => {
        const state = live.current;
        if (!state.mounted) return;
        setPending(false);
        if (ok && state.id === asked) then();
      });
  };

  const forward = () => {
    if (next != null) leave("next", () => goTo(next));
    else leave("complete", () => onWizardComplete?.());
  };

  const back = () => {
    if (!busy && previous != null) goTo(previous);
  };

  /** A click on the indicator: back at once, forwards only past `validateStep`. */
  const jump = (to: number) => {
    const target = steps[to]?.id;
    if (busy || target === undefined || !wizardCanGoTo(steps, currentId, target, linear)) return;
    if (to < index) goTo(target);
    else leave("next", () => goTo(target));
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    forward();
  };

  // Said, and focused, after a change, never on the first render: the region
  // starts empty, so a server render and the first client render agree.
  const [announcement, setAnnouncement] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  const lastStep = useRef(currentId);
  const total = steps.length;
  const currentTitle = current?.title;
  useEffect(() => {
    if (lastStep.current === currentId) return;
    lastStep.current = currentId;
    if (currentTitle === undefined) return;
    setAnnouncement(`${wizardStepLabel(stepLabel, index + 1, total)}: ${currentTitle}`);
    heading.current?.focus();
  }, [currentId, currentTitle, index, total, stepLabel]);

  // Steps has no way to say a step can't be reached, so the indicator's steps
  // that go nowhere are marked here: the current one never is (it is the
  // selected tab), and in a linear wizard nor is any step ahead.
  const indicator = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const triggers = indicator.current?.querySelectorAll(".steps__trigger") ?? [];
    triggers.forEach((trigger, at) => {
      if (linear && at > index) trigger.setAttribute("aria-disabled", "true");
      else trigger.removeAttribute("aria-disabled");
    });
  }, [linear, index, total]);

  return (
    <Section
      ref={ref}
      aria-labelledby={hasTitle && !named ? titleId : undefined}
      {...props}
      className={cx(blockWizardStyles({ layout, align, linear }), className)}
    >
      <div className="block-wizard__layout">
        {hasTitle && (
          <SectionHeader
            size="lg"
            align={align}
            eyebrow={eyebrow}
            title={<span id={titleId}>{title}</span>}
            description={description}
            actions={actions}
            headingLevel={headingLevel}
          />
        )}
        {current != null && (
          <div className="block-wizard__body">
            <div ref={indicator} className="block-wizard__steps">
              <Steps
                steps={steps.map((entry) => ({
                  title: entry.title,
                  description: entry.optional ? optionalLabel : undefined,
                }))}
                step={index}
                onStepChange={jump}
                showContent={false}
              />
            </div>
            <form className="block-wizard__form" noValidate onSubmit={submit}>
              <div className="block-wizard__step">
                {createElement(
                  `h${stepLevel}`,
                  {
                    ref: heading,
                    tabIndex: -1,
                    className: "block-wizard__step-title text-strong-heading-small",
                  },
                  current.title,
                )}
                {current.description != null && (
                  <p className="block-wizard__step-description text-default-body-medium">
                    {current.description}
                  </p>
                )}
              </div>
              <div key={current.id} className="block-wizard__content">
                {current.content}
              </div>
              <div className="block-wizard__footer">
                {footer != null && <div className="block-wizard__extra">{footer}</div>}
                <div className="block-wizard__buttons">
                  {previous != null && (
                    <Button type="button" intent="secondary" disabled={busy} onClick={back}>
                      {backLabel}
                    </Button>
                  )}
                  <Button type="submit" intent="primary" loading={busy}>
                    {next != null ? nextLabel : completeLabel}
                  </Button>
                </div>
              </div>
            </form>
            <p className="block-wizard__status" role="status">
              {announcement}
            </p>
          </div>
        )}
      </div>
    </Section>
  );
});
