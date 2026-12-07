import { Children, useState } from "react";
import { Collapsible as ArkCollapsible } from "@ark-ui/react";
import { clsx } from "clsx";
import {
  TRACE_ICON_SIZE,
  TRACE_STEP_STATUS_LABELS,
  TRACE_TEXT_CLASS,
  traceStepOpen,
  traceStepStyles,
  traceStyles,
} from "@ui-organized/core";
import { CollapsibleContent, CollapsibleTrigger } from "../Collapsible/Collapsible.js";
import { Icon } from "../Icon/Icon.js";
import { Spinner } from "../Spinner/Spinner.js";
import { glyph } from "../../icons/glyph.js";
import type { TraceProps, TraceStepProps } from "./Trace.types.js";
import "@ui-organized/core/components/Collapsible/Collapsible.css";
import "@ui-organized/core/components/Trace/Trace.css";

const CHECK = /* @__PURE__ */ glyph("check");
const ERROR = /* @__PURE__ */ glyph("alert-circle");
const CHEVRON = /* @__PURE__ */ glyph("chevron-down");

/** The steps an assistant took on its way to a reply, in order. */
export function Trace({ className, ...props }: TraceProps) {
  return <ol className={clsx(traceStyles(), className)} {...props} />;
}

/**
 * One step in a Trace. With children, its title opens and closes them, and a
 * running step opens on its own until the reader takes over.
 */
export function TraceStep({
  status = "done",
  title,
  description,
  icon,
  statusLabel,
  open,
  defaultOpen = false,
  onOpenChange,
  className,
  children,
  ...props
}: TraceStepProps) {
  // The reader's own choice, once they've made one. Until then a running step
  // opens and a finished one closes.
  const [userOpen, setUserOpen] = useState<boolean | null>(null);
  const expandable = Children.toArray(children).length > 0;
  const rootClass = clsx(traceStepStyles({ status }), className);

  const marker = (
    <span className="trace-step__marker" aria-hidden="true">
      <span className="trace-step__glyph">
        {status === "running" ? (
          <Spinner size="sm" decorative />
        ) : status === "error" ? (
          <Icon name={ERROR} size={TRACE_ICON_SIZE} />
        ) : icon ? (
          <Icon name={icon} size={TRACE_ICON_SIZE} />
        ) : status === "pending" ? (
          <span className="trace-step__dot" />
        ) : (
          <Icon name={CHECK} size={TRACE_ICON_SIZE} />
        )}
      </span>
    </span>
  );
  const heading = (
    <span className={clsx("trace-step__title", TRACE_TEXT_CLASS.title)}>
      {title}
      <span className="trace-step__sr">{`, ${statusLabel ?? TRACE_STEP_STATUS_LABELS[status]}`}</span>
    </span>
  );
  const about = description != null && (
    <p className={clsx("trace-step__description", TRACE_TEXT_CLASS.description)}>{description}</p>
  );

  if (!expandable) {
    return (
      <li className={rootClass} {...props}>
        {marker}
        <div className="trace-step__body">
          <div className="trace-step__header">{heading}</div>
          {about}
        </div>
      </li>
    );
  }

  return (
    <ArkCollapsible.Root
      asChild
      open={open ?? traceStepOpen(status, userOpen, defaultOpen)}
      onOpenChange={(details) => {
        setUserOpen(details.open);
        onOpenChange?.(details.open);
      }}
    >
      <li className={rootClass} {...props}>
        {marker}
        <div className="trace-step__body">
          <CollapsibleTrigger className="trace-step__header">
            {heading}
            <Icon name={CHEVRON} size={TRACE_ICON_SIZE} className="trace-step__chevron" />
          </CollapsibleTrigger>
          {about}
          <CollapsibleContent className="trace-step__panel">{children}</CollapsibleContent>
        </div>
      </li>
    </ArkCollapsible.Root>
  );
}
