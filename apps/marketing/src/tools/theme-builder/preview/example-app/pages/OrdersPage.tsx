import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  AlertDialog,
  AlertDialogCancel,
  AlertDialogConfirm,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  Avatar,
  Button,
  DescriptionList,
  EmptyState,
  Input,
  Item,
  ItemGroup,
  SectionHeader,
  Select,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetTitle,
  Skeleton,
  Steps,
  Tag,
  TextArea,
  useToastManager,
} from "@ui-organized/react";
import { ResourcePage, type ResourcePagePanel } from "@ui-organized/react-blocks";
import {
  Table,
  TableBody,
  TableCards,
  TableExportMenu,
  TableFooter,
  TableHeader,
  TablePagination,
  TableProvider,
  TableSortMenu,
  TableViewOptions,
  TableViewport,
  useDataTable,
  type RowAction,
  type TableColumn,
} from "@ui-organized/react-table";
import { useAppIcon } from "../icons";
import {
  ORDERS,
  customerById,
  productById,
  shortDate,
  usdCents,
  type Customer,
  type FulfilmentStatus,
  type Order,
  type OrderStatus,
  type Product,
  type SalesChannel,
} from "../data";
import { PRODUCT_PHOTOS, personPhoto } from "../photos";
import styles from "./OrdersPage.module.css";

/**
 * Mossway's orders, on the ResourcePage block: its heading, three saved views,
 * the search, the bar for a selection, and the panels that edit and delete.
 * The table is the page's own, built from the table package's parts so the
 * block's search, bulk bar and footer can drive it. Shipping, refunding,
 * editing and deleting all change local state, so a refunded order reads as
 * refunded everywhere on the page.
 */

// ─── Rows ─────────────────────────────────────────────────────────────────────

interface Line {
  product: Product;
  quantity: number;
}

/** A type, so it satisfies the table's row constraint. */
type OrderRow = {
  id: string;
  date: string;
  customer: string;
  customerId: string;
  /** Every line, for search, the title and the CSV: "Pod Max × 2, Chili Pepper Pods × 2". */
  items: string;
  /** What the cell shows: the first product, and how many others follow it. */
  firstItem: string;
  moreItems: number;
  units: number;
  channel: SalesChannel;
  payment: OrderStatus;
  fulfilment: FulfilmentStatus;
  total: number;
};

/** Two lines of the same product are one line on a receipt. */
function linesOf(order: Pick<Order, "lines">): Line[] {
  const merged = new Map<string, number>();
  for (const l of order.lines) merged.set(l.productId, (merged.get(l.productId) ?? 0) + l.quantity);
  return [...merged].map(([id, quantity]) => ({ product: productById(id), quantity }));
}

function toRow(order: Order): OrderRow {
  const lines = linesOf(order);
  const units = lines.reduce((n, l) => n + l.quantity, 0);
  const first = lines[0]!;
  return {
    id: order.id,
    date: order.date,
    customer: customerById(order.customerId).name,
    customerId: order.customerId,
    items: lines.map((l) => `${l.product.name} × ${l.quantity}`).join(", "),
    firstItem: lines.length > 1 ? first.product.name : `${first.product.name} × ${first.quantity}`,
    moreItems: lines.length - 1,
    units,
    channel: order.channel,
    payment: order.payment,
    fulfilment: order.fulfilment,
    total: order.total,
  };
}

const ORDER_BY_ID = new Map(ORDERS.map((o) => [o.id, o]));

const OPEN: FulfilmentStatus[] = ["Unfulfilled", "Packed"];
const isOpen = (row: OrderRow) => OPEN.includes(row.fulfilment);
/** Still in the warehouse, and paid for or about to be. */
const canShip = (row: OrderRow) => isOpen(row) && row.payment !== "Failed" && row.payment !== "Refunded";

// ─── Status tags ──────────────────────────────────────────────────────────────

type TagVariant = "success" | "info" | "info-secondary" | "caution" | "error" | "brand" | "neutral";

const PAYMENT_TAG: Record<OrderStatus, TagVariant> = {
  Paid: "success",
  Pending: "caution",
  Refunded: "neutral",
  Failed: "error",
};

const FULFILMENT_TAG: Record<FulfilmentStatus, TagVariant> = {
  Unfulfilled: "caution",
  Packed: "info-secondary",
  Shipped: "info",
  Delivered: "success",
  Returned: "neutral",
};

// Subtle, not solid: a column of solid tags is a wall of colour, and the
// solid label is a known contrast gap at this size.
function PaymentTag({ status }: { status: OrderStatus }) {
  return (
    <Tag variant={PAYMENT_TAG[status]} appearance="subtle" size="sm">
      {status}
    </Tag>
  );
}

function FulfilmentTag({ status }: { status: FulfilmentStatus }) {
  return (
    <Tag variant={FULFILMENT_TAG[status]} appearance="subtle" size="sm" dot>
      {status}
    </Tag>
  );
}

// ─── Columns ──────────────────────────────────────────────────────────────────

// Widths sum, with the selection and row-action columns, to about 860px, so
// every column but the hidden Channel fits a ~900px table without scrolling.
const COLUMNS: TableColumn<OrderRow>[] = [
  { accessorKey: "id", header: "Order", meta: { primary: true, width: 80 } },
  {
    accessorKey: "date",
    header: "Date",
    meta: { width: 80, filter: true, date: { format: { month: "short", day: "numeric" }, locale: "en-US" } },
  },
  {
    accessorKey: "customer",
    header: "Customer",
    meta: { width: 156, filter: true },
    cell: ({ row }) => (
      <span className={styles.customer}>
        {/* The name is right beside it, so the photo says nothing more. */}
        <Avatar name={row.original.customer} src={personPhoto(row.original.customer)} alt="" size="xs" />
        <span className={styles.truncate} title={row.original.customer}>
          {row.original.customer}
        </span>
      </span>
    ),
  },
  {
    accessorKey: "items",
    header: "Items",
    meta: { width: 132 },
    cell: ({ row }) => (
      <span className={styles.items} title={row.original.items}>
        <span className={styles.truncate}>{row.original.firstItem}</span>
        {row.original.moreItems > 0 && <span className={styles.more}>+{row.original.moreItems}</span>}
      </span>
    ),
  },
  { accessorKey: "channel", header: "Channel", meta: { width: 128, filter: { type: "enum" } } },
  {
    accessorKey: "payment",
    header: "Payment",
    meta: { width: 100, filter: { type: "enum" } },
    cell: ({ row }) => <PaymentTag status={row.original.payment} />,
  },
  {
    accessorKey: "fulfilment",
    header: "Fulfilment",
    meta: { width: 124, filter: { type: "enum" } },
    cell: ({ row }) => <FulfilmentTag status={row.original.fulfilment} />,
  },
  {
    accessorKey: "total",
    header: "Total",
    meta: { align: "end", width: 88, filter: true },
    cell: ({ row }) => <span className={styles.money}>{usdCents.format(row.original.total)}</span>,
  },
];

// ─── Order sheet ──────────────────────────────────────────────────────────────

const STAGES = ["Ordered", "Packed", "Shipped", "Delivered"];

/** The stage an order is working towards; past the last, every stage is done. */
const STAGE_INDEX: Record<FulfilmentStatus, number> = {
  Unfulfilled: 1,
  Packed: 2,
  Shipped: 3,
  Delivered: 4,
  Returned: 4,
};

const MONTH_YEAR = new Intl.DateTimeFormat("en-US", { month: "short", year: "numeric", timeZone: "UTC" });
const LONG_DATE = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });

const asUtc = (iso: string) => new Date(`${iso}T00:00:00Z`);

const CHANNEL_PHRASE: Record<SalesChannel, string> = {
  "Online store": "on the online store",
  Retail: "at a retail partner",
  Marketplace: "on a marketplace",
  Wholesale: "as a wholesale order",
};

/** The line item's product photo. Decorative: its name is the row's title. */
function ProductThumb({ product }: { product: Product }) {
  return (
    <img
      className={styles.art}
      src={PRODUCT_PHOTOS[product.id]?.src}
      alt=""
      width={40}
      height={40}
      loading="lazy"
      decoding="async"
    />
  );
}

function CustomerDetails({ customer, row }: { customer: Customer; row: OrderRow }) {
  return (
    <DescriptionList
      size="sm"
      items={[
        {
          term: "Customer",
          details: (
            <span className={styles.stack}>
              <span>{customer.name}</span>
              <span className={styles.muted}>{customer.email}</span>
            </span>
          ),
        },
        { term: "Ship to", details: `${customer.city}, ${customer.country}` },
        { term: "Channel", details: row.channel },
        {
          term: "Customer since",
          details: `${MONTH_YEAR.format(asUtc(customer.since))}, ${customer.orders} ${customer.orders === 1 ? "order" : "orders"}`,
        },
      ]}
    />
  );
}

interface OrderSheetProps {
  row: OrderRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRefund: (row: OrderRow) => void;
  onShip: (rows: OrderRow[]) => void;
  onReceipt: (row: OrderRow) => void;
}

function OrderSheet({ row, open, onOpenChange, onRefund, onShip, onReceipt }: OrderSheetProps) {
  const icon = useAppIcon();
  const order = row ? ORDER_BY_ID.get(row.id) : undefined;
  const customer = row ? customerById(row.customerId) : undefined;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="end" size="md" className={styles.sheet}>
        {row && order && customer && (
          <>
            <div className={styles.sheetHead}>
              <SheetTitle>Order {row.id}</SheetTitle>
              <SheetDescription>
                Placed {LONG_DATE.format(asUtc(row.date))} {CHANNEL_PHRASE[row.channel]}
              </SheetDescription>
              <div className={styles.tags}>
                <PaymentTag status={row.payment} />
                <FulfilmentTag status={row.fulfilment} />
              </div>
            </div>

            {row.payment === "Failed" && (
              <Alert variant="error" title="Payment failed">
                The card was declined. Ask {customer.name.split(" ")[0]} to update their payment details, then retry the
                charge.
              </Alert>
            )}
            {row.fulfilment === "Returned" && (
              <Alert variant="info" title="Returned and refunded">
                The parcel came back to the warehouse and {usdCents.format(row.total)} went back to the original card.
              </Alert>
            )}
            {row.payment === "Refunded" && row.fulfilment !== "Returned" && (
              <Alert variant="info" title="Refunded">
                {usdCents.format(row.total)} went back to the original card. Nothing needs to come back to the warehouse.
              </Alert>
            )}

            <section className={styles.section} aria-labelledby="order-fulfilment">
              <SectionHeader id="order-fulfilment" title="Fulfilment" size="sm" headingLevel={3} />
              <Steps
                steps={STAGES.map((title, i) => ({ title, description: i === 0 ? shortDate(row.date) : undefined }))}
                step={STAGE_INDEX[row.fulfilment]}
                showContent={false}
                size="sm"
              />
            </section>

            <section className={styles.section} aria-labelledby="order-items">
              <SectionHeader
                id="order-items"
                title="Items"
                description={`${row.units} ${row.units === 1 ? "item" : "items"}`}
                size="sm"
                headingLevel={3}
              />
              <ItemGroup variant="outline">
                {linesOf(order).map(({ product, quantity }) => (
                  <Item
                    key={product.id}
                    size="sm"
                    media={<ProductThumb product={product} />}
                    title={product.name}
                    description={`${quantity} × ${usdCents.format(product.price)}`}
                    actions={<span className={styles.money}>{usdCents.format(product.price * quantity)}</span>}
                  />
                ))}
              </ItemGroup>
              <DescriptionList
                size="sm"
                divided
                className={styles.totals}
                items={[
                  { term: "Subtotal", details: usdCents.format(row.total) },
                  { term: "Shipping", details: "Free" },
                  { term: "Total", details: <strong>{usdCents.format(row.total)}</strong> },
                ]}
              />
            </section>

            <section className={styles.section} aria-labelledby="order-customer">
              <SectionHeader id="order-customer" title="Customer" size="sm" headingLevel={3} />
              <CustomerDetails customer={customer} row={row} />
            </section>

            <SheetFooter>
              <Button intent="secondary" disabled={row.payment !== "Paid"} onClick={() => onRefund(row)}>
                Refund
              </Button>
              {isOpen(row) ? (
                <Button icon={icon("truck")} disabled={!canShip(row)} onClick={() => onShip([row])}>
                  Mark as shipped
                </Button>
              ) : (
                <Button icon={icon("mail")} onClick={() => onReceipt(row)}>
                  Send receipt
                </Button>
              )}
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}

// ─── Editing ──────────────────────────────────────────────────────────────────

const FULFILMENTS: FulfilmentStatus[] = ["Unfulfilled", "Packed", "Shipped", "Delivered", "Returned"];
const CHANNEL_OPTIONS: SalesChannel[] = ["Online store", "Retail", "Marketplace", "Wholesale"];
const HAS_LEFT: FulfilmentStatus[] = ["Shipped", "Delivered", "Returned"];

interface Draft {
  fulfilment: FulfilmentStatus;
  channel: SalesChannel;
  tracking: string;
  note: string;
}

/** What the warehouse knows about an order beyond its row. */
type Extras = Record<string, { tracking: string; note: string }>;

// ─── Page ─────────────────────────────────────────────────────────────────────

type View = "all" | "unfulfilled" | "returns";

const VIEW_LABEL: Record<View, string> = {
  all: "All orders",
  unfulfilled: "Unfulfilled orders",
  returns: "Returns and refunds",
};

/** How long a view takes to "load", and a save or a delete to "send". */
const LOAD_MS = 450;
const SAVE_MS = 650;

export function OrdersPage() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const [rows, setRows] = useState<OrderRow[]>(() => ORDERS.map(toRow));
  const [extras, setExtras] = useState<Extras>({});
  const [view, setView] = useState<View>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // Kept after the dialog closes, so its text holds still while it animates out.
  const [refunding, setRefunding] = useState<OrderRow | null>(null);
  const [refundOpen, setRefundOpen] = useState(false);
  const [nextDraft, setNextDraft] = useState(10483);

  // ── The block's panels ──
  const [panel, setPanel] = useState<ResourcePagePanel>("none");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [trackingError, setTrackingError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<OrderRow[]>([]);
  const trackingRef = useRef<HTMLInputElement>(null);
  const pageRef = useRef<HTMLElement>(null);

  // ── Loading and failing ──
  // A change of view "loads" for a moment. The Returns view fails the first
  // time it is opened, and only the first: its retry goes through, so the
  // block's error state and the way out of it can both be seen.
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const returnsTried = useRef(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);
  const later = (run: () => void, ms: number) => {
    timers.current.push(window.setTimeout(run, ms));
  };

  const selected = rows.find((r) => r.id === selectedId) ?? null;
  const editing = rows.find((r) => r.id === editingId) ?? null;

  // Every action only sets state and raises toasts, so they are made once per
  // icon library: the table rebuilds its columns when its actions change.
  const actions = useMemo(() => {
    const update = (ids: Set<string>, patch: Partial<OrderRow>) =>
      setRows((prev) => prev.map((r) => (ids.has(r.id) ? { ...r, ...patch } : r)));

    const ship = (targets: OrderRow[]) => {
      const shippable = targets.filter(canShip);
      const skipped = targets.length - shippable.length;
      if (shippable.length === 0) {
        toast.add({
          title: "Nothing to ship",
          description: "Those orders have already left the warehouse, or their payment failed or was refunded.",
          type: "info",
        });
        return;
      }
      const before = new Map(shippable.map((r) => [r.id, r.fulfilment]));
      update(new Set(before.keys()), { fulfilment: "Shipped" });
      const one = shippable.length === 1;
      const rest = skipped
        ? ` ${skipped} ${skipped === 1 ? "other was" : "others were"} left alone: already shipped, or not paid for.`
        : "";
      toast.add({
        title: one ? `${shippable[0]!.id} marked as shipped` : `${shippable.length} orders marked as shipped`,
        description: `${one ? "The customer gets" : "Customers get"} a tracking email within the hour.${rest}`,
        type: "success",
        actionProps: {
          children: "Undo",
          onClick: () =>
            setRows((prev) => prev.map((r) => (before.has(r.id) ? { ...r, fulfilment: before.get(r.id)! } : r))),
        },
      });
    };

    const printSlips = (targets: OrderRow[]) =>
      toast.add({
        title: targets.length === 1 ? `Packing slip for ${targets[0]!.id} sent` : `${targets.length} packing slips sent`,
        description: "They're printing at the packing station.",
        type: "success",
      });

    const sendReceipt = (row: OrderRow) =>
      toast.add({
        title: "Receipt sent",
        description: `${row.id} went to ${customerById(row.customerId).email}.`,
        type: "success",
      });

    const refund = (row: OrderRow) => {
      update(new Set([row.id]), { payment: "Refunded" });
      toast.add({
        title: `Refunded ${usdCents.format(row.total)}`,
        description: `${row.id} for ${row.customer}. They'll see it on their card in 5 to 10 business days.`,
        type: "success",
      });
    };

    const view = (row: OrderRow) => {
      setSelectedId(row.id);
      setSheetOpen(true);
    };

    const edit = (row: OrderRow) => {
      setEditingId(row.id);
      setTrackingError(undefined);
      setPanel("edit");
    };

    const remove = (targets: OrderRow[]) => {
      setDeleting(targets);
      setPanel("delete");
    };

    const rowActions: RowAction<OrderRow>[] = [
      { id: "view", label: "View order", icon: icon("eye"), onRun: view },
      { id: "edit", label: "Edit order", icon: icon("edit"), onRun: edit },
      {
        id: "ship",
        label: "Mark as shipped",
        icon: icon("truck"),
        disabled: (row) => !canShip(row),
        onRun: (row) => ship([row]),
      },
      { id: "slip", label: "Print packing slip", icon: icon("printer"), onRun: (row) => printSlips([row]) },
      { id: "delete", label: "Delete order", icon: icon("trash"), destructive: true, onRun: (row) => remove([row]) },
    ];

    return { update, ship, printSlips, sendReceipt, refund, view, edit, remove, rowActions };
  }, [icon, toast]);

  const open = rows.filter(isOpen);
  const returns = rows.filter((r) => r.fulfilment === "Returned" || r.payment === "Refunded");
  const shown = view === "all" ? rows : view === "unfulfilled" ? open : returns;

  const api = useDataTable<OrderRow>({
    label: VIEW_LABEL[view],
    columns: COLUMNS,
    data: shown,
    getRowId: (row) => row.id,
    selection: "multiple",
    paginated: true,
    pageSize: 10,
    hideableColumns: true,
    exportable: true,
    defaultSorting: [{ id: "date", desc: true }],
    defaultColumnVisibility: { channel: false },
    rowActions: actions.rowActions,
    onRowClick: actions.view,
  });
  const { selection } = api;
  const matching = selection.totalMatching;

  const load = (next: View) => {
    selection.clear();
    setFailed(false);
    setLoading(true);
    later(() => {
      setLoading(false);
      if (next === "returns" && !returnsTried.current) {
        returnsTried.current = true;
        setFailed(true);
      }
    }, LOAD_MS);
  };

  // The draft starts from the order each time the sheet opens on one.
  useEffect(() => {
    if (panel !== "edit" || !editing) return;
    setDraft({
      fulfilment: editing.fulfilment,
      channel: editing.channel,
      tracking: extras[editing.id]?.tracking ?? "",
      note: extras[editing.id]?.note ?? "",
    });
    // Only when the sheet opens: an order changing under it must not wipe what is typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [panel, editingId]);

  const saveEdit = () => {
    if (!editing || !draft) return;
    if (HAS_LEFT.includes(draft.fulfilment) && !draft.tracking.trim()) {
      setTrackingError("Add the tracking number: this order has left the warehouse.");
      trackingRef.current?.focus();
      return;
    }
    setSaving(true);
    later(() => {
      actions.update(new Set([editing.id]), {
        fulfilment: draft.fulfilment,
        channel: draft.channel,
        payment: draft.fulfilment === "Returned" ? "Refunded" : editing.payment,
      });
      setExtras((x) => ({ ...x, [editing.id]: { tracking: draft.tracking.trim(), note: draft.note.trim() } }));
      setSaving(false);
      setPanel("none");
      toast.add({ title: `${editing.id} saved`, description: `${editing.customer}'s order is up to date.`, type: "success" });
    }, SAVE_MS);
  };

  const confirmDelete = () => {
    const ids = new Set(deleting.map((r) => r.id));
    setRows((prev) => prev.filter((r) => !ids.has(r.id)));
    selection.clear();
    toast.add({
      title: deleting.length === 1 ? `${deleting[0]!.id} deleted` : `${deleting.length} orders deleted`,
      description: "Reports keep the totals. The orders themselves are gone.",
      type: "success",
    });
  };

  const focusView = () =>
    pageRef.current?.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')?.focus();

  // The block hands focus back to whatever opened a panel. A deleted order's
  // own menu button is gone by then, and focus would be left on nothing, so
  // once a panel has closed with nowhere to go it lands on the chosen view.
  useEffect(() => {
    if (panel !== "none") return;
    const id = window.setTimeout(() => {
      const active = document.activeElement;
      if (!active || active === document.body) focusView();
    }, 250);
    return () => window.clearTimeout(id);
  }, [panel]);

  // The button leaves with the empty state it sits in: focus goes to the search box.
  const showAll = () => {
    api.setSearch("");
    pageRef.current?.querySelector<HTMLElement>(".block-resource-page__search input")?.focus();
  };

  const emptyFor = api.search.trim()
    ? {
        title: `No orders match "${api.search.trim()}"`,
        description: "Search looks at the order number, the customer and what they bought.",
        icon: icon("search"),
        action: (
          <Button intent="secondary" size="sm" onClick={showAll}>
            Show every order
          </Button>
        ),
      }
    : view === "unfulfilled"
      ? { title: "Everything has shipped", description: "New orders wait here until they leave the warehouse.", icon: icon("truck") }
      : view === "returns"
        ? { title: "No returns", description: "Returned and refunded orders show up here.", icon: icon("undo") }
        : { title: "No orders yet", description: "Orders from every channel show up here as they come in.", icon: icon("orders") };

  const one = deleting.length === 1 ? deleting[0] : undefined;
  const tableState = failed ? "error" : loading ? "loading" : matching === 0 ? "empty" : "ready";

  return (
    <div className={styles.root}>
      {/* The parts in the block's slots read the table from here. */}
      <TableProvider value={api}>
        <ResourcePage
          ref={pageRef}
          // On the page's own surface and to its edges: the root already pads.
          tone="none"
          className={styles.page}
          title="Orders"
          description="Every order from the online store, retail partners, marketplaces and wholesale."
          actions={
            <Button
              icon={icon("plus")}
              onClick={() => {
                toast.add({
                  title: `Draft order #${nextDraft} started`,
                  description: "Add a customer and products, then send them the invoice.",
                  type: "success",
                });
                setNextDraft((n) => n + 1);
              }}
            >
              Create order
            </Button>
          }
          views={[
            { id: "all", label: "All", count: rows.length },
            { id: "unfulfilled", label: "Unfulfilled", count: open.length },
            { id: "returns", label: "Returns", count: returns.length },
          ]}
          view={view}
          onViewChange={(next) => {
            setView(next as View);
            load(next as View);
          }}
          viewsLabel="Saved views"
          search={{ label: "Search orders", placeholder: "Search orders" }}
          query={api.search}
          onQueryChange={api.setSearch}
          toolbar={
            <>
              <TableSortMenu />
              <TableViewOptions />
              <TableExportMenu />
            </>
          }
          tableLabel={VIEW_LABEL[view]}
          table={
            <Table>
              {api.mode === "cards" ? (
                <TableCards />
              ) : (
                <TableViewport>
                  <TableHeader />
                  <TableBody />
                  <TableFooter />
                </TableViewport>
              )}
            </Table>
          }
          // The block draws its footer whatever the state, so the page drops the
          // pagination while there is no table for it to page.
          footer={tableState === "ready" ? <TablePagination /> : undefined}
          selectedCount={selection.count}
          selectedLabel={selection.count === 1 ? "{count} order selected" : "{count} orders selected"}
          bulkActions={
            <>
              <Button intent="secondary" size="sm" icon={icon("truck")} onClick={() => actions.ship(selection.rows)}>
                Mark as shipped
              </Button>
              <Button
                intent="secondary"
                size="sm"
                icon={icon("printer")}
                onClick={() => actions.printSlips(selection.rows)}
              >
                Print packing slips
              </Button>
              <Button
                intent="destructive-ghost"
                size="sm"
                icon={icon("trash")}
                onClick={() => actions.remove(selection.rows)}
              >
                Delete
              </Button>
            </>
          }
          clearSelectionLabel="Clear selection"
          onBulkClear={() => {
            // The block's clear button goes with the bar: move focus to the
            // table's own "select all" box before it can be dropped, or, as
            // cards on a narrow page have none, to the search box.
            const page = pageRef.current;
            (
              page?.querySelector<HTMLElement>('thead [role="checkbox"], thead input[type="checkbox"]') ??
              page?.querySelector<HTMLElement>(".block-resource-page__search input")
            )?.focus();
            selection.clear();
          }}
          state={tableState}
          loading={
            <div className={styles.loading} role="status" aria-label={`Loading ${VIEW_LABEL[view].toLowerCase()}`}>
              {Array.from({ length: 8 }, (_, i) => (
                <Skeleton key={i} variant="rounded" height={36} />
              ))}
            </div>
          }
          empty={
            <EmptyState
              size="sm"
              headingLevel={2}
              icon={emptyFor.icon}
              title={emptyFor.title}
              description={emptyFor.description}
              actions={"action" in emptyFor ? emptyFor.action : undefined}
            />
          }
          error={
            <Alert variant="error" title="We couldn't load the returns">
              <span className={styles.retry}>
                The warehouse's returns desk did not answer. Your orders are safe; this list is only out of date.
                <Button
                  intent="secondary"
                  size="sm"
                  onClick={() => {
                    // The button goes with the error it sits in, so focus moves
                    // to the view being loaded before it can be dropped.
                    focusView();
                    load(view);
                  }}
                >
                  Try again
                </Button>
              </span>
            </Alert>
          }
          panel={panel}
          onPanelChange={(next) => {
            // A save in flight finishes before the sheet may close.
            if (!saving) setPanel(next);
          }}
          edit={{
            title: editing ? `Edit order ${editing.id}` : "Edit order",
            description: editing ? `${editing.customer}, ${usdCents.format(editing.total)}` : undefined,
            submitLabel: "Save changes",
            cancelLabel: "Cancel",
            submitting: saving,
            onSubmit: saveEdit,
            content: draft && (
              <form
                className={styles.form}
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  saveEdit();
                }}
              >
                <Select
                  label="Fulfilment"
                  options={FULFILMENTS.map((f) => ({ value: f, label: f }))}
                  value={draft.fulfilment}
                  onValueChange={(fulfilment) => {
                    setDraft({ ...draft, fulfilment: fulfilment as FulfilmentStatus });
                    setTrackingError(undefined);
                  }}
                  helperText="Marking an order returned also refunds it."
                />
                <Select
                  label="Sales channel"
                  options={CHANNEL_OPTIONS.map((c) => ({ value: c, label: c }))}
                  value={draft.channel}
                  onValueChange={(channel) => setDraft({ ...draft, channel: channel as SalesChannel })}
                />
                <Input
                  ref={trackingRef}
                  label="Tracking number"
                  value={draft.tracking}
                  onChange={(e) => {
                    setDraft({ ...draft, tracking: e.target.value });
                    setTrackingError(undefined);
                  }}
                  placeholder="1Z 999 AA1 01 2345 6784"
                  helperText="Needed once an order has left the warehouse."
                  error={trackingError}
                />
                <TextArea
                  label="Note for the warehouse"
                  value={draft.note}
                  onChange={(e) => setDraft({ ...draft, note: e.target.value })}
                  rows={3}
                  placeholder="Leave with the neighbour at number 12."
                />
                <button type="submit" hidden tabIndex={-1} aria-hidden="true" />
              </form>
            ),
          }}
          remove={{
            title: one ? `Delete order ${one.id}?` : `Delete ${deleting.length} orders?`,
            description: one
              ? `${one.customer}'s order for ${usdCents.format(one.total)} leaves this list and their history. This can't be undone.`
              : "They leave this list and each customer's history. This can't be undone.",
            confirmLabel: one ? "Delete order" : "Delete orders",
            cancelLabel: one ? "Keep order" : "Keep orders",
            onConfirm: confirmDelete,
          }}
        />
      </TableProvider>

      <OrderSheet
        row={selected}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        onRefund={(row) => {
          setRefunding(row);
          setRefundOpen(true);
        }}
        onShip={actions.ship}
        onReceipt={actions.sendReceipt}
      />

      <AlertDialog open={refundOpen} onOpenChange={setRefundOpen}>
        <AlertDialogContent>
          {refunding && (
            <>
              <AlertDialogTitle>
                Refund {usdCents.format(refunding.total)} to {refunding.customer}?
              </AlertDialogTitle>
              <AlertDialogDescription>
                The full amount for {refunding.id} goes back to the card it was paid with. The order stays on record, and
                a refund can't be undone.
              </AlertDialogDescription>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep payment</AlertDialogCancel>
                <AlertDialogConfirm intent="destructive" onClick={() => actions.refund(refunding)}>
                  Refund {usdCents.format(refunding.total)}
                </AlertDialogConfirm>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
