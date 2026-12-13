import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@ui-organized/react";
import { cx } from "@ui-organized/blocks-core";
import { ContactForm } from "./ContactForm.js";
import type { ContactDialogProps } from "./Contact.types.js";

/**
 * Contact's form in a dialog, opened by the caller's own trigger.
 *
 * The dialog is named by its title, and is only rendered while open, so each
 * opening starts a fresh form. It never closes itself: when a submission
 * succeeds the caller decides whether to close it or leave the message up.
 */
export function ContactDialog({
  open,
  defaultOpen = false,
  onOpenChange,
  trigger,
  title,
  description,
  className,
  ...form
}: ContactDialogProps) {
  const [ownOpen, setOwnOpen] = useState(defaultOpen);
  const isOpen = open ?? ownOpen;
  const change = (next: boolean) => {
    if (open === undefined) setOwnOpen(next);
    onOpenChange?.(next);
  };

  return (
    <Dialog open={isOpen} onOpenChange={change}>
      {trigger != null && <DialogTrigger render={trigger} />}
      {isOpen && (
        <DialogContent size="md" className={cx("block-contact-dialog", className)}>
          <div className="block-contact-dialog__header">
            <DialogTitle>{title}</DialogTitle>
            {description != null && <DialogDescription>{description}</DialogDescription>}
          </div>
          <ContactForm {...form} />
        </DialogContent>
      )}
    </Dialog>
  );
}
