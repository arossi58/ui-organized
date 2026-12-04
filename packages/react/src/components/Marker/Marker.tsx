import { clsx } from "clsx";
import { MARKER_ICON_SIZE, MARKER_TEXT_CLASS, markerStyles } from "@ui-organized/core";
import { Icon } from "../Icon/Icon.js";
import type { MarkerProps } from "./Marker.types.js";
import "@ui-organized/core/components/Marker/Marker.css";

/** A line in a conversation that isn't a message: a date, an event or a state. */
export function Marker({
  variant = "default",
  align = "center",
  icon,
  live = false,
  pending = false,
  className,
  children,
  ...props
}: MarkerProps) {
  return (
    <div
      role={live ? "status" : undefined}
      className={clsx(markerStyles({ variant, align, pending }), className)}
      {...props}
    >
      <span className={clsx("marker__content", MARKER_TEXT_CLASS)}>
        {icon && <Icon name={icon} size={MARKER_ICON_SIZE} className="marker__icon" />}
        <span className="marker__label">{children}</span>
      </span>
    </div>
  );
}
