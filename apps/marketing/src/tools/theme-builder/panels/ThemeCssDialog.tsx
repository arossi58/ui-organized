import { useMemo } from "react";
import { FileCode } from "lucide-react";
import {
  Button,
  CodeBlock,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-organized/react";
import { useExport } from "../hooks/useExport";
import { CSS_FILENAME } from "../utils/buildCss";
import { useHighlighter } from "../../../docs/components/useHighlighter";
import styles from "./ThemeCssDialog.module.css";

/** Built only while the dialog is open: it is the whole stylesheet. */
function ThemeCss() {
  const { buildCss } = useExport();
  const css = useMemo(() => buildCss(), [buildCss]);
  const highlight = useHighlighter("css");
  const lines = useMemo(() => css.split("\n").length, [css]);

  return (
    <>
      <DialogDescription>
        {lines.toLocaleString("en-US")} lines, generated from your theme. Load it after the design
        system's stylesheet. The bundle download includes it.
      </DialogDescription>
      <CodeBlock
        className={styles.code}
        code={css}
        language="css"
        title={CSS_FILENAME}
        highlight={highlight}
        lineNumbers
        copyable
        maxHeight="60vh"
      />
    </>
  );
}

/**
 * The generated stylesheet, for reading or copying. Builder chrome, not themed
 * output, so it portals to the page like any site dialog and wears the site's
 * theme rather than the preview's.
 */
export function ThemeCssDialog() {
  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button intent="secondary" size="sm" icon={FileCode} className={styles.trigger}>
            View {CSS_FILENAME}
          </Button>
        }
      />
      <DialogContent size="lg">
        <DialogTitle>Your theme stylesheet</DialogTitle>
        <ThemeCss />
      </DialogContent>
    </Dialog>
  );
}
