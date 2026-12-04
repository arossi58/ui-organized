import { Collapsible as ArkCollapsible } from "@ark-ui/react";
import { clsx } from "clsx";
import type {
  CollapsibleProps,
  CollapsibleTriggerProps,
  CollapsibleContentProps,
} from "./Collapsible.types.js";
import { projectRender } from "../../utils/projectRender.js";
import "@ui-organized/core/components/Collapsible/Collapsible.css";

/** Collapsible root — controls the open state of a single disclosure section. */
export function Collapsible({ className, onOpenChange, ...props }: CollapsibleProps) {
  return (
    <ArkCollapsible.Root
      className={clsx("collapsible", className)}
      onOpenChange={onOpenChange ? (details) => onOpenChange(details.open) : undefined}
      {...props}
    />
  );
}

/**
 * Button that toggles the panel. Use `render` to project a custom trigger.
 *
 * A projected element keeps its children and its own look, as the Popover and
 * Menu triggers' do. The trigger used to discard `children` when given `render`,
 * so `<CollapsibleTrigger render={<Button />}>Show more</CollapsibleTrigger>`
 * drew an empty button. It also stamped its own classes on the element:
 * `.collapsible__trigger` strips a background and padding, and
 * `text-emphasis-body-large` outranks a Button's text class, so a projected
 * Button lost its look as well as its label.
 */
export function CollapsibleTrigger({ className, render, children, ...props }: CollapsibleTriggerProps) {
  if (render) {
    return (
      <ArkCollapsible.Trigger asChild className={className} {...props}>
        {projectRender(render, children, "CollapsibleTrigger")}
      </ArkCollapsible.Trigger>
    );
  }
  return (
    <ArkCollapsible.Trigger
      className={clsx("collapsible__trigger", "text-emphasis-body-large", className)}
      {...props}
    >
      {children}
    </ArkCollapsible.Trigger>
  );
}

/**
 * The region revealed when open. Height is animated by Ark via `--height`.
 *
 * A projected panel keeps `collapsible__panel`, unlike a projected trigger: its
 * keyframes are what zag waits on before it hides the panel, so that class is
 * behaviour rather than look. Its children are projected as the trigger's are.
 */
export function CollapsibleContent({
  className,
  children,
  render,
  ...props
}: CollapsibleContentProps) {
  if (render) {
    return (
      <ArkCollapsible.Content asChild className={clsx("collapsible__panel", className)} {...props}>
        {projectRender(render, children, "CollapsibleContent")}
      </ArkCollapsible.Content>
    );
  }
  return (
    <ArkCollapsible.Content className={clsx("collapsible__panel", className)} {...props}>
      <div className="collapsible__content">{children}</div>
    </ArkCollapsible.Content>
  );
}
