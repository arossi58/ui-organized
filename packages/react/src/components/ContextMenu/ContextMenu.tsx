import * as React from "react";
import { Menu as ArkMenu, Portal, useMenuContext, type UseMenuContext } from "@ark-ui/react";
import { contextMenuOrigin, withContextMenuArea } from "@ui-organized/core/context-menu";
import { clsx } from "clsx";
import { Icon } from "../Icon/index.js";
import { Divider } from "../Divider/index.js";
import type {
  ContextMenuProps,
  ContextMenuTriggerProps,
  ContextMenuContentProps,
  ContextMenuItemProps,
  ContextMenuSeparatorProps,
  ContextMenuGroupProps,
  ContextMenuGroupLabelProps,
  ContextMenuRadioGroupProps,
  ContextMenuCheckboxItemProps,
  ContextMenuRadioItemProps,
} from "./ContextMenu.types.js";
import "@ui-organized/core/components/ContextMenu/ContextMenu.css";
import { useContainedPositioning, useOverlayPortal } from "../../preview/useOverlayPortal.js";
// Reuse the design-system Checkbox / Radio control visuals inside menu items.
import "@ui-organized/core/components/Checkbox/Checkbox.css";
import "@ui-organized/core/components/Radio/Radio.css";
import { glyph } from "../../icons/glyph.js";

type Positioning = NonNullable<React.ComponentProps<typeof ArkMenu.Root>["positioning"]>;
const SetPositioningContext = /* @__PURE__ */ React.createContext<
  ((p: Positioning) => void) | null
>(null);

// Ark has no separate context-menu primitive: it's a Menu with a ContextTrigger
// (right-click) that anchors the positioner at the cursor.

/** ContextMenu root — controls open state. */
export function ContextMenu({ open, defaultOpen, onOpenChange, children }: ContextMenuProps) {
  const [positioning, setPositioning] = React.useState<Positioning>({ gutter: 4 });
  const containedPositioning = useContainedPositioning();
  return (
    <SetPositioningContext.Provider value={setPositioning}>
      <ArkMenu.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange ? (details) => onOpenChange(details.open) : undefined}
        positioning={{ ...positioning, ...containedPositioning }}
      >
        {children}
      </ArkMenu.Root>
    </SetPositioningContext.Provider>
  );
}

/** The area that opens the menu on right-click (or long-press). Ark's
 *  ContextTrigger renders a <button>; project the wiring onto a plain <div> so
 *  the target stays an arbitrary content area (no button chrome). */
export function ContextMenuTrigger({ children, ...props }: ContextMenuTriggerProps) {
  return (
    <ArkMenu.ContextTrigger asChild>
      <div {...props}>{children}</div>
    </ArkMenu.ContextTrigger>
  );
}

/**
 * Whether a right-click or a long press placed the menu.
 *
 * zag keeps the pointer's position as its `anchorPoint`, and its API shows it
 * in one place: the content is named after the context trigger once there is
 * one, and after the plain trigger, an element this component never renders,
 * before then. Cleared when the menu closes, so a menu the page reopens after a
 * right-click is a menu without a pointer again.
 */
function placedByPointer(api: UseMenuContext): boolean {
  return api.getContentProps()["aria-labelledby"] === api.getContextTriggerProps().id;
}

/**
 * Place a menu the page opened, through `open` or `defaultOpen`, at the start
 * corner of its trigger area (#363).
 *
 * zag places a context menu only at a pointer: its `trackPositioning` returns
 * early for a menu with a context trigger, and `reposition` anchors to the
 * right-click's point or to nothing. With no point the positioner kept its
 * initial `translate(0, -100vh)`, and the menu opened focused and out of sight.
 * So when it opens with no point, it is repositioned against the corner, as a
 * zero-size anchor, the same shape a right-click's point takes.
 *
 * `arrowPadding: 0`, for this placement only. zag runs floating-ui's `arrow()`
 * whether or not an arrow is drawn, and against a zero-size anchor its padding
 * moves the menu 4px along the cross axis: a right-click's menu lands 4px to
 * the left of the pointer (to the right, right to left). From a corner that
 * would hang the menu 4px outside its area, and 4px from where Angular puts it.
 *
 * Run once the positioner is mounted, because zag measures it by id, and only
 * once it is in the document (#374). Hydrating a menu that is open from the
 * start, React hands this effect the positioner it rendered in place on the
 * server, in the same commit that swaps it for the one Ark portals, so the
 * element it gets may already be detached. `withContextMenuArea` waits for one
 * that is in the document rather than searching a detached tree. A right-click
 * is left to zag, before or after: it sets the point, and zag places the menu
 * at it.
 */
function usePlaceWithoutPointer(positioner: HTMLElement | null): void {
  const api = useMenuContext();
  const latest = React.useRef(api);
  latest.current = api;
  const { open } = api;
  const byPointer = placedByPointer(api);
  React.useEffect(() => {
    if (!open || byPointer || !positioner) return;
    return withContextMenuArea(positioner, latest.current.getContextTriggerProps().id, (area) =>
      latest.current.reposition({
        getAnchorRect: () => ({ ...contextMenuOrigin(area), width: 0, height: 0 }),
        arrowPadding: 0,
      }),
    );
  }, [open, byPointer, positioner]);
}

/** Portalled surface, positioned at the cursor, holding the menu items. */
export function ContextMenuContent({
  sideOffset = 4,
  alignOffset,
  container,
  className,
  children,
  ...contentProps
}: ContextMenuContentProps) {
  const setPositioning = React.useContext(SetPositioningContext);
  React.useLayoutEffect(() => {
    // No placement — the cursor anchor set by ContextTrigger drives it.
    setPositioning?.({
      gutter: sideOffset,
      offset: alignOffset != null ? { crossAxis: alignOffset } : undefined,
    });
  }, [setPositioning, sideOffset, alignOffset]);

  const [positioner, setPositioner] = React.useState<HTMLDivElement | null>(null);
  usePlaceWithoutPointer(positioner);

  const portal = useOverlayPortal(container);
  return (
    <Portal {...portal}>
      <ArkMenu.Positioner ref={setPositioner} className="context-menu__positioner">
        <ArkMenu.Content className={clsx("context-menu__popup", className)} {...contentProps}>
          {children}
        </ArkMenu.Content>
      </ArkMenu.Positioner>
    </Portal>
  );
}

export function ContextMenuItem({
  icon,
  destructive,
  value,
  onSelect,
  className,
  children,
  ...props
}: ContextMenuItemProps) {
  const generatedId = React.useId();
  return (
    <ArkMenu.Item
      value={value ?? generatedId}
      onSelect={onSelect}
      className={clsx(
        "context-menu__item",
        destructive && "context-menu__item--destructive",
        className,
      )}
      {...props}
    >
      {icon && <Icon name={icon} size={20} className="context-menu__item-icon" />}
      <span className="context-menu__item-label">{children}</span>
    </ArkMenu.Item>
  );
}

export function ContextMenuSeparator({ className, ...props }: ContextMenuSeparatorProps) {
  // Render the design-system Divider as the separator surface; Ark's Separator
  // merges its semantics/props onto it via asChild. The `context-menu__separator`
  // class only adds the menu's block spacing around the rule.
  return (
    <ArkMenu.Separator asChild {...props}>
      <Divider className={clsx("context-menu__separator", className)} />
    </ArkMenu.Separator>
  );
}

export function ContextMenuGroup({ className, ...props }: ContextMenuGroupProps) {
  return <ArkMenu.ItemGroup className={clsx("context-menu__group", className)} {...props} />;
}

export function ContextMenuGroupLabel({ className, ...props }: ContextMenuGroupLabelProps) {
  return (
    <ArkMenu.ItemGroupLabel className={clsx("context-menu__group-label", "text-strong-body-small", className)} {...props} />
  );
}

export function ContextMenuRadioGroup({
  value,
  onValueChange,
  children,
}: ContextMenuRadioGroupProps) {
  return (
    <ArkMenu.RadioItemGroup
      value={value}
      onValueChange={onValueChange ? (details) => onValueChange(details.value) : undefined}
    >
      {children}
    </ArkMenu.RadioItemGroup>
  );
}

export function ContextMenuCheckboxItem({
  value,
  checked,
  onCheckedChange,
  className,
  children,
  ...props
}: ContextMenuCheckboxItemProps) {
  const generatedId = React.useId();
  return (
    <ArkMenu.CheckboxItem
      value={value ?? generatedId}
      checked={checked ?? false}
      onCheckedChange={onCheckedChange}
      className={clsx("context-menu__item", "context-menu__item--check", className)}
      {...props}
    >
      {/* Design-system Checkbox control; checked state driven by the item's
          data-state (see ContextMenu.css), not by the CheckboxItem indicator. The
          check glyph mirrors the standalone Checkbox — the indicator's
          visibility is toggled in ContextMenu.css. */}
      <span className="checkbox__control context-menu__control">
        <span className="checkbox__indicator">
          <Icon name={glyph("check")} size={16} className="checkbox__check" />
        </span>
      </span>
      <span className="context-menu__item-label">{children}</span>
    </ArkMenu.CheckboxItem>
  );
}

export function ContextMenuRadioItem({ className, children, ...props }: ContextMenuRadioItemProps) {
  return (
    <ArkMenu.RadioItem
      className={clsx("context-menu__item", "context-menu__item--check", className)}
      {...props}
    >
      {/* Design-system Radio control; checked state driven by the item's
          data-state (see ContextMenu.css), not by the RadioItem indicator. */}
      <span className="radio-item__control context-menu__control">
        <span className="radio-item__indicator" />
      </span>
      <span className="context-menu__item-label">{children}</span>
    </ArkMenu.RadioItem>
  );
}
