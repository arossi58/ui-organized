import { useMemo, useState } from "react";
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
  Item,
  ItemGroup,
  PageHeader,
  SectionHeader,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetTitle,
  Steps,
  Tabs,
  Tag,
  useToastManager,
} from "@ui-organized/react";
import { DataTable, type BulkAction, type RowAction, type TableColumn } from "@ui-organized/react-table";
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
 * Mossway's orders: one table, three views of it, and the order itself in a
 * sheet. Shipping, refunding and printing all change local state, so a
 * refunded order reads as refunded everywhere on the page.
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

/**
 * Table-core registers no named sort functions, so TanStack's auto pick
 * ("text", "alphanumeric") is missing for every string column and it warns.
 * Each string column brings its own comparator instead. ISO days sort
 * correctly as text, and `numeric` keeps "#10459" before "#10482".
 */
const byText: TableColumn<OrderRow>["sortFn"] = (a, b, id) =>
  String(a.getValue(id) ?? "").localeCompare(String(b.getValue(id) ?? ""), "en-US", { numeric: true });

// Widths sum, with the selection and row-action columns, to about 860px, so
// every column but the hidden Channel fits a ~900px table without scrolling.
const COLUMNS: TableColumn<OrderRow>[] = [
  { accessorKey: "id", header: "Order", sortFn: byText, meta: { primary: true, width: 80 } },
  {
    accessorKey: "date",
    header: "Date",
    sortFn: byText,
    meta: { width: 80, filter: true, date: { format: { month: "short", day: "numeric" }, locale: "en-US" } },
  },
  {
    accessorKey: "customer",
    header: "Customer",
    sortFn: byText,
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
    sortFn: byText,
    meta: { width: 132 },
    cell: ({ row }) => (
      <span className={styles.items} title={row.original.items}>
        <span className={styles.truncate}>{row.original.firstItem}</span>
        {row.original.moreItems > 0 && <span className={styles.more}>+{row.original.moreItems}</span>}
      </span>
    ),
  },
  { accessorKey: "channel", header: "Channel", sortFn: byText, meta: { width: 128, filter: { type: "enum" } } },
  {
    accessorKey: "payment",
    header: "Payment",
    sortFn: byText,
    meta: { width: 100, filter: { type: "enum" } },
    cell: ({ row }) => <PaymentTag status={row.original.payment} />,
  },
  {
    accessorKey: "fulfilment",
    header: "Fulfilment",
    sortFn: byText,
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
      <SheetContent side="right" size="md" className={styles.sheet}>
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

// ─── Page ─────────────────────────────────────────────────────────────────────

type View = "all" | "unfulfilled" | "returns";

export function OrdersPage() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const [rows, setRows] = useState<OrderRow[]>(() => ORDERS.map(toRow));
  const [view, setView] = useState<View>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  // Kept after the dialog closes, so its text holds still while it animates out.
  const [refunding, setRefunding] = useState<OrderRow | null>(null);
  const [refundOpen, setRefundOpen] = useState(false);
  const [nextDraft, setNextDraft] = useState(10483);

  const selected = rows.find((r) => r.id === selectedId) ?? null;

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

    const rowActions: RowAction<OrderRow>[] = [
      { id: "view", label: "View order", icon: icon("eye"), onRun: view },
      {
        id: "ship",
        label: "Mark as shipped",
        icon: icon("truck"),
        disabled: (row) => !canShip(row),
        onRun: (row) => ship([row]),
      },
      { id: "slip", label: "Print packing slip", icon: icon("printer"), onRun: (row) => printSlips([row]) },
    ];

    const bulkActions: BulkAction<OrderRow>[] = [
      { id: "ship", label: "Mark as shipped", icon: icon("truck"), onRun: (selection) => ship(selection) },
      { id: "slips", label: "Print packing slips", icon: icon("printer"), onRun: (selection) => printSlips(selection) },
      {
        id: "archive",
        label: "Archive",
        icon: icon("archive"),
        destructive: true,
        confirm: {
          title: "Archive these orders?",
          description: "They leave this list but stay in reports and in each customer's history.",
          confirmLabel: "Archive orders",
        },
        onRun: (selection) => {
          const ids = new Set(selection.map((r) => r.id));
          setRows((prev) => prev.filter((r) => !ids.has(r.id)));
          toast.add({
            title: selection.length === 1 ? `${selection[0]!.id} archived` : `${selection.length} orders archived`,
            type: "success",
          });
        },
      },
    ];

    return { ship, sendReceipt, refund, view, rowActions, bulkActions };
  }, [icon, toast]);

  const open = rows.filter(isOpen);
  const returns = rows.filter((r) => r.fulfilment === "Returned" || r.payment === "Refunded");

  const table = (data: OrderRow[], label: string, empty: { title: string; description: string; icon: string }) => (
    <DataTable<OrderRow>
      label={label}
      columns={COLUMNS}
      data={data}
      getRowId={(row) => row.id}
      selection="multiple"
      searchable
      sortMenu
      paginated
      pageSize={10}
      hideableColumns
      exportable
      defaultSorting={[{ id: "date", desc: true }]}
      defaultColumnVisibility={{ channel: false }}
      rowActions={actions.rowActions}
      bulkActions={actions.bulkActions}
      onRowClick={actions.view}
      empty={empty}
    />
  );

  return (
    <div className={styles.root}>
      <PageHeader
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
        tabs={
          <Tabs
            value={view}
            onValueChange={(value) => setView(value as View)}
            tabs={[
              {
                value: "all",
                label: "All",
                content:
                  view === "all" &&
                  table(rows, "All orders", {
                    title: "No orders yet",
                    description: "Orders from every channel show up here as they come in.",
                    icon: icon("orders"),
                  }),
              },
              {
                value: "unfulfilled",
                label: "Unfulfilled",
                count: open.length,
                content:
                  view === "unfulfilled" &&
                  table(open, "Unfulfilled orders", {
                    title: "Everything has shipped",
                    description: "New orders wait here until they leave the warehouse.",
                    icon: icon("truck"),
                  }),
              },
              {
                value: "returns",
                label: "Returns",
                content:
                  view === "returns" &&
                  table(returns, "Returns and refunds", {
                    title: "No returns",
                    description: "Returned and refunded orders show up here.",
                    icon: icon("undo"),
                  }),
              },
            ]}
          />
        }
      />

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
