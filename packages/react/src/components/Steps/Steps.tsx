import { useEffect, useLayoutEffect, useRef } from "react";
import { Steps as ArkSteps } from "@ark-ui/react";
import { clsx } from "clsx";
import { Button } from "../Button/index.js";
import { Icon } from "../Icon/index.js";
import { OMIT_ARIA, followCurrentStep, stepsStyles } from "@ui-organized/core";
import type { StepsProps } from "./Steps.types.js";
import "@ui-organized/core/components/Steps/Steps.css";
import { glyph } from "../../icons/glyph.js";

/** The completed tick sits inside the indicator circle at every size — it marks
 *  the step rather than scaling with the surrounding text. */
const COMPLETE_ICON_SIZE = 16;

/** Layout effects warn during server rendering, where there is nothing to measure. */
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function Steps({
  steps,
  step,
  defaultStep,
  onStepChange,
  onStepComplete,
  orientation = "horizontal",
  size = "md",
  variant = "numbered",
  linear,
  showContent = true,
  completedContent,
  className,
}: StepsProps) {
  // A horizontal row too wide for its container scrolls; keep the current step
  // in view of it, on mount and whenever the step moves.
  const rootRef = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(
    () => (rootRef.current ? followCurrentStep(rootRef.current) : undefined),
    [],
  );

  return (
    <ArkSteps.Root
      ref={rootRef}
      className={clsx(stepsStyles({ orientation, size, variant }), className)}
      // `count` is derived, never a prop: a count out of step with `steps` would
      // desync the progress bar and the trigger list against each other.
      count={steps.length}
      step={step}
      defaultStep={defaultStep}
      onStepChange={onStepChange && ((details) => onStepChange(details.step))}
      onStepComplete={onStepComplete}
      orientation={orientation}
      linear={linear}
    >
      <ArkSteps.List className="steps__list">
        {steps.map((item, index) => (
          <ArkSteps.Item
            key={item.title}
            index={index}
            className="steps__item"
            // A `tablist` may own only tabs, and each Item is a direct child
            // div that is neither. Ark already marks it `role="presentation"`,
            // but presentation is *ignored* on an element carrying a global
            // ARIA attribute — and Ark also sets `aria-current` here. So the
            // role collapsed back to generic and the rule fired. Dropping
            // `aria-current` lets the presentation role hold; nothing is lost,
            // because the trigger inside already reports `aria-selected`, which
            // is what a tab is supposed to say.
            role="presentation"
            aria-current={OMIT_ARIA}
          >
            <ArkSteps.Trigger
              className="steps__trigger"
              // Ark names a panel on every trigger, but the panels only exist
              // when `showContent` is on. Left in place the reference dangles,
              // which is an ARIA error and costs the trigger its accessible
              // name — the broken IDREF wins over the text inside it.
              {...(showContent ? {} : { "aria-controls": OMIT_ARIA })}
              // Capture, so the press is refused before Ark's own click
              // handler, which comes first among the bubbling ones and skips
              // an event already prevented.
              {...(item.disabled
                ? { "aria-disabled": true, onClickCapture: (event) => event.preventDefault() }
                : {})}
            >
              <ArkSteps.Indicator className="steps__indicator">
                {/* The tick replaces the number only once the step is complete;
                    CSS hides whichever one does not apply. */}
                <span className="steps__indicator-number">
                  {variant === "numbered" ? index + 1 : null}
                </span>
                <Icon name={glyph("check")} size={COMPLETE_ICON_SIZE} className="steps__indicator-check" />
              </ArkSteps.Indicator>
              <span className="steps__text">
                <span className="steps__title">{item.title}</span>
                {item.description && <span className="steps__description">{item.description}</span>}
              </span>
            </ArkSteps.Trigger>
            <ArkSteps.Separator className="steps__separator" />
          </ArkSteps.Item>
        ))}
      </ArkSteps.List>

      {showContent && (
        <>
          {steps.map((item, index) => (
            <ArkSteps.Content key={item.title} index={index} className="steps__content">
              {item.content}
            </ArkSteps.Content>
          ))}
          <ArkSteps.CompletedContent className="steps__content">
            {completedContent}
          </ArkSteps.CompletedContent>
          <div className="steps__actions">
            <ArkSteps.PrevTrigger asChild>
              <Button intent="secondary" size={size} type="button">
                Back
              </Button>
            </ArkSteps.PrevTrigger>
            <ArkSteps.NextTrigger asChild>
              <Button intent="primary" size={size} type="button">
                Next
              </Button>
            </ArkSteps.NextTrigger>
          </div>
        </>
      )}
    </ArkSteps.Root>
  );
}
