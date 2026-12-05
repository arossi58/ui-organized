import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Sheet,
  SheetTrigger,
  SheetContent,
  SheetTitle,
  SheetDescription,
  SheetClose,
  SheetFooter,
} from "@ui-organized/react";

const meta: Meta<typeof Sheet> = {
  title: "Components/Overlay/Sheet",
  component: Sheet,
  tags: ["!dev"],
  parameters: {
    layout: "centered",
    docs: {
      description: {
        component:
          "An edge-anchored panel built on the Dialog primitive.",
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof Sheet>;

export const Inspect: Story = {
  tags: ["dev"],
  render: (args) => (
    <Sheet {...args}>
      <SheetTrigger className="text-default-body-large btn btn--primary btn--md">Open sheet</SheetTrigger>
      <SheetContent>
        <SheetTitle>Edit profile</SheetTitle>
        <SheetDescription>Make changes to your profile here. Click save when you're done.</SheetDescription>
        <SheetFooter>
          <SheetClose className="text-default-body-large btn btn--secondary btn--md">Cancel</SheetClose>
          <SheetClose className="text-default-body-large btn btn--primary btn--md">Save</SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  ),
};

/**
 * `start` and `end` follow the page's direction: `end` (the default) is the
 * right edge in a left-to-right page and the left edge under `dir="rtl"`.
 * Switch the toolbar's Direction to see them swap; `left` and `right` never
 * do.
 */
export const LogicalSides: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      {(["start", "end"] as const).map((side) => (
        <Sheet key={side}>
          <SheetTrigger className="text-default-body-large btn btn--secondary btn--md">
            {side}
          </SheetTrigger>
          <SheetContent side={side}>
            <SheetTitle>Side: {side}</SheetTitle>
            <SheetDescription>
              The panel slides in from the {side} edge of the line.
            </SheetDescription>
            <SheetFooter>
              <SheetClose className="text-default-body-large btn btn--primary btn--md">
                Close
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ))}
    </div>
  ),
};

export const Sides: Story = {
  render: () => (
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      {(["top", "right", "bottom", "left"] as const).map((side) => (
        <Sheet key={side}>
          <SheetTrigger className="text-default-body-large btn btn--secondary btn--md">{side}</SheetTrigger>
          <SheetContent side={side}>
            <SheetTitle>Side: {side}</SheetTitle>
            <SheetDescription>The panel slides in from the {side} edge.</SheetDescription>
            <SheetFooter>
              <SheetClose className="text-default-body-large btn btn--primary btn--md">Close</SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      ))}
    </div>
  ),
};
