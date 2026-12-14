import { useState, type CSSProperties, type ReactNode } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Alert,
  Button,
  Card,
  Checkbox,
  EmptyState,
  Input,
  Pagination,
  Skeleton,
  Tag,
} from "@ui-organized/react";
import { ResourcePage } from "@ui-organized/react-blocks";

interface Order {
  id: string;
  customer: string;
  status: "Paid" | "Unpaid" | "Refunded";
  total: string;
}

const ORDERS: Order[] = [
  { id: "#1042", customer: "Rowan Castellanos", status: "Paid", total: "$128.00" },
  { id: "#1041", customer: "Imani Okafor", status: "Unpaid", total: "$54.50" },
  { id: "#1040", customer: "Tomas Lindqvist", status: "Paid", total: "$312.00" },
  { id: "#1039", customer: "Priya Raman", status: "Refunded", total: "$76.25" },
  { id: "#1038", customer: "Noor Haddad", status: "Unpaid", total: "$19.99" },
];

const VIEWS = [
  { id: "all", label: "All", count: ORDERS.length },
  { id: "unpaid", label: "Unpaid", count: ORDERS.filter((o) => o.status === "Unpaid").length },
  { id: "refunded", label: "Refunded" },
];

const STATUS_TAG = { Paid: "success", Unpaid: "caution", Refunded: "neutral" } as const;

/** Read, not shown: the name of the column of checkboxes. */
const hidden = {
  position: "absolute",
  inlineSize: 1,
  blockSize: 1,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
} as const;

const cell: CSSProperties = {
  padding: "var(--spacing-space-03) var(--spacing-space-04)",
  textAlign: "start",
  borderBlockEnd: "1px solid var(--color-border-primary)",
  whiteSpace: "nowrap",
};

/**
 * The page's own table, as a page would pass it: the block draws none. A
 * plain one here, with a checkbox a row and the two buttons that open the
 * block's panels.
 */
function OrdersTable({
  rows,
  selected,
  onToggle,
  onEdit,
  onDelete,
}: {
  rows: Order[];
  selected?: Set<string>;
  onToggle?: (id: string) => void;
  onEdit?: (order: Order) => void;
  onDelete?: (order: Order) => void;
}) {
  return (
    <Card padding="none" style={{ overflowX: "auto" }}>
      <table
        className="text-default-body-medium"
        style={{ inlineSize: "100%", borderCollapse: "collapse" }}
      >
        <thead>
          <tr className="text-emphasis-body-small">
            {selected && (
              <th style={cell}>
                <span style={hidden}>Select</span>
              </th>
            )}
            <th style={cell}>Order</th>
            <th style={cell}>Customer</th>
            <th style={cell}>Status</th>
            <th style={{ ...cell, textAlign: "end" }}>Total</th>
            {onEdit && (
              <th style={cell}>
                <span style={hidden}>Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((order) => (
            <tr key={order.id}>
              {selected && (
                <td style={cell}>
                  <Checkbox
                    aria-label={`Select order ${order.id}`}
                    checked={selected.has(order.id)}
                    onCheckedChange={() => onToggle?.(order.id)}
                  />
                </td>
              )}
              <td style={cell}>{order.id}</td>
              <td style={cell}>{order.customer}</td>
              <td style={cell}>
                <Tag variant={STATUS_TAG[order.status]} appearance="subtle" size="sm">
                  {order.status}
                </Tag>
              </td>
              <td style={{ ...cell, textAlign: "end", fontVariantNumeric: "tabular-nums" }}>
                {order.total}
              </td>
              {onEdit && (
                <td style={{ ...cell, textAlign: "end" }}>
                  <Button
                    intent="ghost"
                    size="sm"
                    aria-label={`Edit order ${order.id}`}
                    onClick={() => onEdit(order)}
                  >
                    Edit
                  </Button>
                  <Button
                    intent="ghost"
                    size="sm"
                    aria-label={`Delete order ${order.id}`}
                    onClick={() => onDelete?.(order)}
                  >
                    Delete
                  </Button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/** An app's shell pads the page; the block brings no padding of its own. */
const Shell = ({ children }: { children: ReactNode }) => (
  <div style={{ padding: "var(--spacing-space-06) 0" }}>{children}</div>
);

const HEADING = {
  title: "Orders",
  description: "Every order from the store, newest first.",
};

const meta: Meta<typeof ResourcePage> = {
  title: "Components/App Blocks/ResourcePage",
  component: ResourcePage,
  tags: ["!dev"],
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component:
          "The frame of a list page in an app: a header, saved views, a toolbar, your table, a bulk bar, and panels for editing and deleting.",
      },
    },
  },
  argTypes: {
    state: { control: "inline-radio", options: ["ready", "loading", "empty", "error"] },
    panel: { control: "inline-radio", options: ["none", "edit", "delete"] },
    tone: { control: "inline-radio", options: ["default", "subtle", "inverse", "none"] },
    padding: { control: "inline-radio", options: ["none", "sm", "md", "lg"] },
    width: { control: "inline-radio", options: ["sm", "md", "lg", "full"] },
    table: { control: false },
    actions: { control: false },
    toolbar: { control: false },
    footer: { control: false },
    bulkActions: { control: false },
    loading: { control: false },
    empty: { control: false },
    error: { control: false },
    edit: { control: false },
    remove: { control: false },
  },
  decorators: [
    (Story) => (
      <Shell>
        <Story />
      </Shell>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof ResourcePage>;

export const Inspect: Story = {
  tags: ["dev"],
  args: {
    ...HEADING,
    state: "ready",
    tone: "default",
    padding: "none",
    width: "full",
    actions: <Button>New order</Button>,
    views: VIEWS,
    search: { placeholder: "Search orders" },
    toolbar: <Button intent="secondary">Filters</Button>,
    table: <OrdersTable rows={ORDERS} />,
    selectedCount: 0,
    loading: <Skeleton height="16rem" />,
    empty: <EmptyState title="No orders yet" description="Orders show up here as they come in." />,
    error: <Alert variant="error">The orders didn't load. Try again in a moment.</Alert>,
  },
};

/** The whole frame: the heading and its action, three views, a search and a filter, the table and its pages. */
export const Default: Story = {
  render: () => (
    <ResourcePage
      data-testid="resource-page"
      {...HEADING}
      actions={<Button>New order</Button>}
      views={VIEWS}
      search={{ placeholder: "Search orders", label: "Search orders" }}
      toolbar={
        <>
          <Button intent="secondary">Filters</Button>
          <Button intent="secondary">Columns</Button>
        </>
      }
      table={<OrdersTable rows={ORDERS} />}
      footer={<Pagination page={1} count={8} onPageChange={() => {}} />}
    />
  ),
};

/** Two rows selected: the bar above the table says so, and holds the bulk actions and the clear button. */
export const Selection: Story = {
  render: () => (
    <ResourcePage
      data-testid="resource-page-selection"
      {...HEADING}
      views={VIEWS}
      search={{ placeholder: "Search orders" }}
      table={<OrdersTable rows={ORDERS} selected={new Set(["#1041", "#1038"])} />}
      selectedCount={2}
      bulkActions={
        <>
          <Button intent="secondary" size="sm">
            Mark as paid
          </Button>
          <Button intent="secondary" size="sm">
            Archive
          </Button>
        </>
      }
      clearSelectionLabel="Clear selection"
    />
  ),
};

/** Just a heading over a table: no views, no toolbar, no footer, and nothing drawn for them. */
export const Minimal: Story = {
  render: () => (
    <ResourcePage
      data-testid="resource-page-minimal"
      title="Team members"
      table={<OrdersTable rows={ORDERS.slice(0, 3)} />}
    />
  ),
};

/** While the rows load, the page's own skeleton stands in for the table and the region is busy. */
export const Loading: Story = {
  render: () => (
    <ResourcePage
      data-testid="resource-page-loading"
      {...HEADING}
      views={VIEWS}
      search={{ placeholder: "Search orders" }}
      state="loading"
      loading={<Skeleton height="16rem" />}
      table={<OrdersTable rows={ORDERS} />}
    />
  ),
};

/** A list with nothing in it yet: the page's own empty state, with the way to add the first. */
export const Empty: Story = {
  render: () => (
    <ResourcePage
      data-testid="resource-page-empty"
      {...HEADING}
      actions={<Button>New order</Button>}
      state="empty"
      empty={
        <Card padding="lg">
          <EmptyState
            title="No orders yet"
            description="Orders show up here as they come in."
            actions={<Button>New order</Button>}
          />
        </Card>
      }
      table={<OrdersTable rows={[]} />}
    />
  ),
};

/** The rows didn't load: the page's own message, with a way to try again. */
export const Failed: Story = {
  render: () => (
    <ResourcePage
      data-testid="resource-page-error"
      {...HEADING}
      views={VIEWS}
      state="error"
      error={
        <div style={{ display: "grid", gap: "var(--spacing-space-03)", justifyItems: "start" }}>
          <Alert variant="error" title="The orders didn't load">
            Check your connection, then try again.
          </Alert>
          <Button intent="secondary">Try again</Button>
        </div>
      }
      table={<OrdersTable rows={ORDERS} />}
    />
  ),
};

/** On an inverse band, with an eyebrow over the title. */
export const Inverse: Story = {
  render: () => (
    <ResourcePage
      data-testid="resource-page-inverse"
      tone="inverse"
      padding="sm"
      eyebrow="Store"
      {...HEADING}
      actions={<Button>New order</Button>}
      views={VIEWS}
      search={{ placeholder: "Search orders" }}
      table={<OrdersTable rows={ORDERS.slice(0, 3)} />}
      selectedCount={1}
      clearSelectionLabel="Clear selection"
    />
  ),
};

/**
 * The page holds everything: the view and the search narrow its rows, the
 * checkboxes its selection, and a row's buttons open the block's panels. The
 * edit sheet stays open until the page closes it, and a confirmed delete
 * removes the row.
 */
export const Managed: Story = {
  render: function Render() {
    const [rows, setRows] = useState(ORDERS);
    const [view, setView] = useState("all");
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<Set<string>>(new Set());
    const [panel, setPanel] = useState<"none" | "edit" | "delete">("none");
    // Kept after a panel closes, so its text holds still.
    const [target, setTarget] = useState<Order | null>(null);
    const [draft, setDraft] = useState("");

    const shown = rows.filter(
      (order) =>
        (view === "all" || order.status.toLowerCase() === view) &&
        order.customer.toLowerCase().includes(query.trim().toLowerCase()),
    );
    const toggle = (id: string) =>
      setSelected((prev) => {
        const next = new Set(prev);
        if (!next.delete(id)) next.add(id);
        return next;
      });

    return (
      <ResourcePage
        data-testid="resource-page-managed"
        {...HEADING}
        actions={<Button>New order</Button>}
        views={VIEWS.map((entry) => ({
          ...entry,
          count:
            entry.id === "all"
              ? rows.length
              : rows.filter((o) => o.status.toLowerCase() === entry.id).length,
        }))}
        view={view}
        onViewChange={setView}
        search={{ placeholder: "Search customers", label: "Search customers" }}
        query={query}
        onQueryChange={setQuery}
        tableLabel="Orders list"
        table={
          <OrdersTable
            rows={shown}
            selected={selected}
            onToggle={toggle}
            onEdit={(order) => {
              setTarget(order);
              setDraft(order.customer);
              setPanel("edit");
            }}
            onDelete={(order) => {
              setTarget(order);
              setPanel("delete");
            }}
          />
        }
        state={shown.length === 0 ? "empty" : "ready"}
        empty={
          <Card padding="lg">
            <EmptyState title="No orders match" description="Try another view or search." />
          </Card>
        }
        selectedCount={selected.size}
        bulkActions={
          <Button
            intent="secondary"
            size="sm"
            onClick={() => {
              setRows((prev) => prev.filter((order) => !selected.has(order.id)));
              setSelected(new Set());
            }}
          >
            Archive
          </Button>
        }
        clearSelectionLabel="Clear selection"
        onBulkClear={() => setSelected(new Set())}
        panel={panel}
        onPanelChange={setPanel}
        edit={{
          title: `Edit order ${target?.id ?? ""}`,
          description: "Changes save when you press Save.",
          content: (
            <Input
              label="Customer"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
          ),
          submitLabel: "Save changes",
          cancelLabel: "Cancel",
          onSubmit: () => {
            setRows((prev) =>
              prev.map((order) =>
                order.id === target?.id ? { ...order, customer: draft } : order,
              ),
            );
            setPanel("none");
          },
        }}
        remove={{
          title: `Delete order ${target?.id ?? ""}?`,
          description: "The order leaves this list for good. This can't be undone.",
          confirmLabel: "Delete order",
          cancelLabel: "Keep order",
          onConfirm: () => {
            setRows((prev) => prev.filter((order) => order.id !== target?.id));
            setSelected((prev) => {
              const next = new Set(prev);
              if (target) next.delete(target.id);
              return next;
            });
          },
        }}
      />
    );
  },
};
