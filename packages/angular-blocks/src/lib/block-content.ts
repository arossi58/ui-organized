import { TemplateRef } from "@angular/core";

/*
 * An item's own content, which a block draws when its template for it is not
 * given, as React draws a node: a template stamped out, and a string or a
 * number as text. Anything else draws nothing, since it can only be meant for
 * the template. Angular's Tabs and Accordion take content the same way.
 */

/** The content as a template to stamp out, when it is one. */
export function asTemplate(content: unknown): TemplateRef<unknown> | null {
  return content instanceof TemplateRef ? content : null;
}

/** The content as text, when it is a string or a number. */
export function asText(content: unknown): string {
  return typeof content === "string" || typeof content === "number" ? String(content) : "";
}
