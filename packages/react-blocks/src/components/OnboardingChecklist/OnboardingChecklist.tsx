import { createElement, forwardRef, useId, useState, type ReactNode } from "react";
import {
  Button,
  Card,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Icon,
  Progress,
  internalGlyph as glyph,
} from "@ui-organized/react";
import {
  ONBOARDING_CHECKLIST_LABELS,
  blockHeadingLevelBelow,
  blockOnboardingChecklistStyles,
  cx,
  firstIncompleteTask,
  formatOnboardingProgress,
  onboardingComplete,
  onboardingOpenTask,
  onboardingProgress,
  type OnboardingOpenChoice,
} from "@ui-organized/blocks-core";
import { renderHost } from "../../internal/host.js";
import { blockLink } from "../../internal/link.js";
import type { RenderLink } from "../../types.js";
import type {
  OnboardingChecklistProps,
  OnboardingChecklistTask,
} from "./OnboardingChecklist.types.js";

/**
 * The steps to get started, in a card: a title, a progress bar, and the
 * tasks in order, each ticked off by the page (or by the reader, for a
 * `checkable` one).
 *
 * The header folds the steps away (`collapsible`), and a close button reports
 * `onDismiss` so the page can stop rendering it. By default only the first
 * unfinished task shows its description and action; the rest show their
 * titles, which open one at a time.
 *
 * It holds no progress of its own: every task's `completed` is the page's.
 */
export const OnboardingChecklist = forwardRef<HTMLElement, OnboardingChecklistProps>(
  function OnboardingChecklist(
    {
      title,
      headingLevel = 3,
      description,
      tasks,
      progressLabel,
      onTaskAction,
      onTaskCheckedChange,
      completedLabel = ONBOARDING_CHECKLIST_LABELS.completedLabel,
      incompleteLabel = ONBOARDING_CHECKLIST_LABELS.incompleteLabel,
      collapsible = true,
      open,
      defaultOpen = true,
      onOpenChange,
      toggleLabel = ONBOARDING_CHECKLIST_LABELS.toggleLabel,
      dismissLabel,
      onDismiss,
      complete,
      footer,
      expandFirstIncomplete = true,
      renderLink,
      render,
      className,
      ...props
    },
    ref,
  ) {
    const titleId = useId();
    const named = props["aria-label"] != null || props["aria-labelledby"] != null;

    const progress = onboardingProgress(tasks);
    const done = onboardingComplete(tasks);
    const [choice, setChoice] = useState<OnboardingOpenChoice | null>(null);
    const openTask = expandFirstIncomplete ? onboardingOpenTask(tasks, choice) : null;
    const anchor = firstIncompleteTask(tasks)?.id;
    const taskLevel = blockHeadingLevelBelow(headingLevel);

    const titleText = (
      <span id={titleId} className="block-onboarding-checklist__title-text">
        {title}
      </span>
    );

    const header = (
      <div className="block-onboarding-checklist__header">
        <div className="block-onboarding-checklist__heading">
          {createElement(
            `h${headingLevel}`,
            { className: "block-onboarding-checklist__title text-strong-body-large" },
            collapsible ? (
              <CollapsibleTrigger
                render={<button type="button" className="block-onboarding-checklist__toggle" />}
              >
                {titleText}
                <span className="block-onboarding-checklist__toggle-label">{toggleLabel}</span>
                <Icon
                  name={glyph("chevron-down")}
                  size={20}
                  className="block-onboarding-checklist__chevron"
                />
              </CollapsibleTrigger>
            ) : (
              titleText
            ),
          )}
          {description != null && (
            <div className="block-onboarding-checklist__description text-default-body-small">
              {description}
            </div>
          )}
        </div>
        {dismissLabel != null && (
          <Button
            className="block-onboarding-checklist__dismiss"
            intent="ghost"
            size="sm"
            icon={glyph("close")}
            aria-label={dismissLabel}
            onClick={() => onDismiss?.()}
          />
        )}
      </div>
    );

    const progressBar = (
      <div className="block-onboarding-checklist__progress">
        <Progress
          size="sm"
          variant={done ? "success" : "default"}
          value={progress.percent}
          label={formatOnboardingProgress(progressLabel, progress)}
        />
      </div>
    );

    const body = (
      <div className="block-onboarding-checklist__body">
        {done && complete != null ? (
          <div className="block-onboarding-checklist__complete">{complete}</div>
        ) : (
          tasks.length > 0 && (
            <ol className="block-onboarding-checklist__tasks">
              {tasks.map((task) => (
                <Task
                  key={task.id}
                  task={task}
                  level={taskLevel}
                  accordion={expandFirstIncomplete}
                  open={openTask === task.id}
                  onOpenChange={(next) => setChoice({ id: next ? task.id : null, anchor })}
                  completedLabel={completedLabel}
                  incompleteLabel={incompleteLabel}
                  onTaskAction={onTaskAction}
                  onTaskCheckedChange={onTaskCheckedChange}
                  renderLink={renderLink}
                />
              ))}
            </ol>
          )
        )}
        {footer != null && <div className="block-onboarding-checklist__footer">{footer}</div>}
      </div>
    );

    return renderHost(
      "section",
      render,
      {
        "aria-labelledby": named ? undefined : titleId,
        ...props,
        className: cx(blockOnboardingChecklistStyles({ complete: done, collapsible }), className),
        ref: ref as never,
      },
      <Card padding="none" className="block-onboarding-checklist__card">
        {collapsible ? (
          <Collapsible
            className="block-onboarding-checklist__collapsible"
            open={open}
            // Not beside `open`: zag's first render reads `defaultOpen` when
            // both are given, so a closed controlled checklist would render open.
            defaultOpen={open === undefined ? defaultOpen : undefined}
            onOpenChange={onOpenChange}
          >
            {header}
            {progressBar}
            <CollapsibleContent className="block-onboarding-checklist__panel">
              {body}
            </CollapsibleContent>
          </Collapsible>
        ) : (
          <>
            {header}
            {progressBar}
            {body}
          </>
        )}
      </Card>,
    );
  },
);

/** One task: its state, its title, and (when shown) its description and action. */
function Task({
  task,
  level,
  accordion,
  open,
  onOpenChange,
  completedLabel,
  incompleteLabel,
  onTaskAction,
  onTaskCheckedChange,
  renderLink,
}: {
  task: OnboardingChecklistTask;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  accordion: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  completedLabel: string;
  incompleteLabel: string;
  onTaskAction?: (id: string) => void;
  onTaskCheckedChange?: (id: string, completed: boolean) => void;
  renderLink?: RenderLink;
}) {
  const completed = task.completed === true;

  const marker = (
    <div className="block-onboarding-checklist__marker">
      {task.checkable ? (
        <Checkbox
          className="block-onboarding-checklist__checkbox"
          checked={completed}
          aria-label={task.title}
          onCheckedChange={(next) => onTaskCheckedChange?.(task.id, next)}
        />
      ) : (
        <>
          {completed ? (
            <span className="block-onboarding-checklist__check" aria-hidden="true">
              <Icon name={glyph("check")} size={14} />
            </span>
          ) : (
            <span className="block-onboarding-checklist__dot" aria-hidden="true" />
          )}
          <span className="block-onboarding-checklist__state">
            {completed ? completedLabel : incompleteLabel}
          </span>
        </>
      )}
    </div>
  );

  const hasDetail = task.description != null || task.actionLabel != null;
  const detail: ReactNode = hasDetail ? (
    <>
      {task.description != null && (
        <div className="block-onboarding-checklist__task-description text-default-body-small">
          {task.description}
        </div>
      )}
      {task.actionLabel != null && (
        <div className="block-onboarding-checklist__task-action">
          {task.href != null ? (
            blockLink({ label: task.actionLabel, href: task.href }, renderLink, {
              intent: completed ? "secondary" : "primary",
              size: "sm",
            })
          ) : (
            <Button
              intent={completed ? "secondary" : "primary"}
              size="sm"
              onClick={() => onTaskAction?.(task.id)}
            >
              {task.actionLabel}
            </Button>
          )}
        </div>
      )}
    </>
  ) : null;

  const titleClass = "block-onboarding-checklist__task-title text-emphasis-body-medium";

  if (accordion && hasDetail) {
    return (
      <li className="block-onboarding-checklist__task" data-completed={completed ? "" : undefined}>
        <Collapsible
          className="block-onboarding-checklist__task-inner"
          open={open}
          onOpenChange={onOpenChange}
        >
          {marker}
          <div className="block-onboarding-checklist__task-main">
            {createElement(
              `h${level}`,
              { className: titleClass },
              <CollapsibleTrigger
                render={
                  <button type="button" className="block-onboarding-checklist__task-toggle" />
                }
              >
                {task.title}
              </CollapsibleTrigger>,
            )}
            <CollapsibleContent className="block-onboarding-checklist__task-panel">
              <div className="block-onboarding-checklist__task-body">{detail}</div>
            </CollapsibleContent>
          </div>
        </Collapsible>
      </li>
    );
  }

  return (
    <li className="block-onboarding-checklist__task" data-completed={completed ? "" : undefined}>
      <div className="block-onboarding-checklist__task-inner">
        {marker}
        <div className="block-onboarding-checklist__task-main">
          {createElement(`h${level}`, { className: titleClass }, task.title)}
          {hasDetail && <div className="block-onboarding-checklist__task-body">{detail}</div>}
        </div>
      </div>
    </li>
  );
}
