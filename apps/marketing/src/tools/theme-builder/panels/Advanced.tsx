import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Icon,
  SegmentedControl,
} from "@ui-organized/react";
import styles from "./Advanced.module.css";

/**
 * A panel's advanced settings, closed until asked for. The trigger counts the
 * ones the theme changes, so a closed section never hides that it did.
 */
export function Advanced({
  title,
  changed,
  children,
}: {
  title: string;
  changed: number;
  children: ReactNode;
}) {
  return (
    <Collapsible className={styles.advanced}>
      <CollapsibleTrigger className={styles.trigger}>
        <span className={styles.title}>{title}</span>
        {changed > 0 && <span className={styles.count}>{changed} changed</span>}
        <Icon name={ChevronDown} size={16} className={styles.chevron} />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className={styles.body}>{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** A SegmentedControl under a visible label, which it takes none of its own. */
export function LabeledSegments({
  label,
  items,
  value,
  onValueChange,
}: {
  label: string;
  items: Array<{ value: string; label: string; disabled?: boolean }>;
  value: string;
  onValueChange: (value: string) => void;
}) {
  return (
    <div className={styles.field}>
      <span className="field__label" aria-hidden="true">
        {label}
      </span>
      <SegmentedControl
        size="sm"
        aria-label={label}
        items={items}
        value={value}
        onValueChange={onValueChange}
      />
    </div>
  );
}
