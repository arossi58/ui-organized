import type { ReactNode } from "react";
import { PageHeader } from "@ui-organized/react";
import styles from "./settings.module.css";

/**
 * The frame every Settings page shares: the page's h1, then a column of
 * SettingsSection blocks. A page whose top is something else (the Profile
 * page's ProfileHeader) passes it as `header` in place of the title.
 */
export function SettingsPage({
  title,
  description,
  actions,
  header,
  children,
}: {
  title?: string;
  description?: string;
  actions?: ReactNode;
  header?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className={styles.root}>
      {header ?? <PageHeader title={title} description={description} actions={actions} />}
      {children}
    </div>
  );
}
