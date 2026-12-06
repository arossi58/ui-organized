import * as React from "react";
import { Menu as ArkMenu, Portal, useMenuContext } from "@ark-ui/react";
import { clsx } from "clsx";
import { Icon } from "../Icon/index.js";
import { Divider } from "../Divider/index.js";
import type {
  MenuProps,
  MenuTriggerProps,
  MenuContentProps,
  MenuItemProps,
  MenuSeparatorProps,
  MenuGroupProps,
  MenuGroupLabelProps,
  MenuRadioGroupProps,
  MenuCheckboxItemProps,
  MenuRadioItemProps,
} from "./Menu.types.js";
import "@ui-organized/core/components/Menu/Menu.css";
import { projectRender } from "../../utils/projectRender.js";
import { popupControls } from "@ui-organized/core";
import { useInMenubar } from "../Menubar/MenubarContext.js";
import { useContainedPositioning, useOverlayPortal } from "../../preview/useOverlayPortal.js";
// Reuse the design-system Checkbox / Radio control visuals inside menu items.
import "@ui-organized/core/components/Checkbox/Checkbox.css";
import "@ui-organized/core/components/Radio/Radio.css";
import { glyph } from "../../icons/glyph.js";

type Positioning = NonNullable<React.ComponentProps<typeof ArkMenu.Root>["positioning"]>;
const SetPositioningContext = /* @__PURE__ */ React.createContext<
  ((p: Positioning) => void) | null
>(null);

/** Menu root — controls open state. */
export function Menu({ open, defaultOpen, onOpenChange, children }: MenuProps) {
  const [positioning, setPositioning] = React.useState<Positioning>({
    placement: "bottom-start",
    gutter: 4,
  });
  const contained = useContainedPositioning();
  return (
    <SetPositioningContext.Provider value={setPositioning}>
      <ArkMenu.Root
        open={open}
        defaultOpen={defaultOpen}
        onOpenChange={onOpenChange ? (details) => onOpenChange(details.open) : undefined}
        positioning={{ ...positioning, ...contained }}
      >
        {children}
      </ArkMenu.Root>
    </SetPositioningContext.Provider>
  );
}

/** Element that opens the menu. Pass `render` to project a custom element. */
export function MenuTrigger({ render, children, ...props }: MenuTriggerProps) {
  // Inside a menubar the trigger is one of the bar's menuitems, not a button —
  // `role="menubar"` admits no other children. The data attribute is how the bar
  // finds its own triggers for roving focus: a menu that portals its content
  // into the bar (as the docs previews do) would otherwise put that menu's
  // *items* in reach of a `[role="menuitem"]` query. See Menubar.tsx.
  const menubar = useInMenubar()
    ? ({ role: "menuitem", "data-menubar-item": "" } as const)
    : undefined;
  const controls = popupControls(useMenuContext().open);
  if (render) {
    return (
      <ArkMenu.Trigger asChild {...controls} {...menubar} {...props}>
        {projectRender(render, children, "MenuTrigger")}
      </ArkMenu.Trigger>
    );
  }
  return (
    <ArkMenu.Trigger {...controls} {...menubar} {...props}>
      {children}
    </ArkMenu.Trigger>
  );
}

/** Portalled, positioned surface holding the menu items. */
export function MenuContent({
  side = "bottom",
  align = "start",
  sideOffset = 4,
  alignOffset,
  container,
  className,
  children,
  ...contentProps
}: MenuContentProps) {
  const setPositioning = React.useContext(SetPositioningContext);
  const placement = align === "center" ? side : (`${side}-${align}` as const);
  React.useLayoutEffect(() => {
    setPositioning?.({
      placement,
      gutter: sideOffset,
      offset: alignOffset != null ? { crossAxis: alignOffset } : undefined,
    });
  }, [setPositioning, placement, sideOffset, alignOffset]);

  const portal = useOverlayPortal(container);
  return (
    <Portal {...portal}>
      <ArkMenu.Positioner className="menu__positioner">
        <ArkMenu.Content className={clsx("menu__popup", className)} {...contentProps}>
          {children}
        </ArkMenu.Content>
      </ArkMenu.Positioner>
    </Portal>
  );
}

export function MenuItem({
  icon,
  destructive,
  value,
  onSelect,
  className,
  children,
  ...props
}: MenuItemProps) {
  // Ark requires a stable value per item (Base UI didn't); fall back to a
  // generated id. Typeahead still uses the item's text content.
  const generatedId = React.useId();
  return (
    <ArkMenu.Item
      value={value ?? generatedId}
      onSelect={onSelect}
      className={clsx("menu__item", destructive && "menu__item--destructive", className)}
      {...props}
    >
      {icon && <Icon name={icon} size={20} className="menu__item-icon" />}
      <span className="menu__item-label">{children}</span>
    </ArkMenu.Item>
  );
}

export function MenuSeparator({ className, ...props }: MenuSeparatorProps) {
  // Render the design-system Divider as the separator surface; Ark's Separator
  // merges its semantics/props onto it via asChild. The `menu__separator` class
  // only adds the menu's block spacing around the rule.
  return (
    <ArkMenu.Separator asChild {...props}>
      <Divider className={clsx("menu__separator", className)} />
    </ArkMenu.Separator>
  );
}

export function MenuGroup({ className, ...props }: MenuGroupProps) {
  return <ArkMenu.ItemGroup className={clsx("menu__group", className)} {...props} />;
}

export function MenuGroupLabel({ className, ...props }: MenuGroupLabelProps) {
  return <ArkMenu.ItemGroupLabel className={clsx("menu__group-label", "text-strong-body-small", className)} {...props} />;
}

export function MenuRadioGroup({ value, onValueChange, children }: MenuRadioGroupProps) {
  return (
    <ArkMenu.RadioItemGroup
      value={value}
      onValueChange={onValueChange ? (details) => onValueChange(details.value) : undefined}
    >
      {children}
    </ArkMenu.RadioItemGroup>
  );
}

export function MenuCheckboxItem({
  value,
  checked,
  onCheckedChange,
  className,
  children,
  ...props
}: MenuCheckboxItemProps) {
  const generatedId = React.useId();
  return (
    <ArkMenu.CheckboxItem
      value={value ?? generatedId}
      checked={checked ?? false}
      onCheckedChange={onCheckedChange}
      className={clsx("menu__item", "menu__item--check", className)}
      {...props}
    >
      {/* Design-system Checkbox control; checked state driven by the item's
          data-state (see Menu.css), not by the CheckboxItem indicator. The
          check glyph mirrors the standalone Checkbox — the indicator's
          visibility is toggled in Menu.css. */}
      <span className="checkbox__control menu__control">
        <span className="checkbox__indicator">
          <Icon name={glyph("check")} size={16} className="checkbox__check" />
        </span>
      </span>
      <span className="menu__item-label">{children}</span>
    </ArkMenu.CheckboxItem>
  );
}

export function MenuRadioItem({ className, children, ...props }: MenuRadioItemProps) {
  return (
    <ArkMenu.RadioItem className={clsx("menu__item", "menu__item--check", className)} {...props}>
      {/* Design-system Radio control; checked state driven by the item's
          data-state (see Menu.css), not by the RadioItem indicator. */}
      <span className="radio-item__control menu__control">
        <span className="radio-item__indicator" />
      </span>
      <span className="menu__item-label">{children}</span>
    </ArkMenu.RadioItem>
  );
}
