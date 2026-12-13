import { useMemo, useRef, useState } from "react";
import {
  Alert,
  Attachment,
  Button,
  DescriptionList,
  NumberField,
  RadioCardGroup,
  SignaturePad,
  Tag,
  useToastManager,
} from "@ui-organized/react";
import { BillingOverview, SettingsSection } from "@ui-organized/react-blocks";
import { DataTable, type TableColumn } from "@ui-organized/react-table";
import { useBuilderStore } from "../../../../state/themeState";
import { useAppIcon, type AppIcon } from "../../icons";
import { COMPANY, ME, TEAM, usd, usdCents } from "../../data";
import { SettingsPage } from "./SettingsPage";
import { scrollIntoMain } from "../SiteChrome";
import { useSettingsSave } from "./useSettingsSave";
import shared from "./settings.module.css";
import styles from "./BillingSettings.module.css";

// ─── Data ─────────────────────────────────────────────────────────────────────

type PlanId = "starter" | "growth" | "scale";

interface Plan {
  id: PlanId;
  name: string;
  price: number;
  /** Seats the price covers. */
  included: number;
  /** Most seats the plan allows. */
  max: number;
  pitch: string;
  icon: AppIcon;
}

const PLANS: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    price: 29,
    included: 2,
    max: 3,
    pitch: "One online store and the essentials.",
    icon: "leaf",
  },
  {
    id: "growth",
    name: "Growth",
    price: 79,
    included: 5,
    max: 20,
    pitch: "Adds wholesale, marketplaces and the shared inbox.",
    icon: "trendingUp",
  },
  {
    id: "scale",
    name: "Scale",
    price: 249,
    included: 15,
    max: 100,
    pitch: "Adds retail, the API and a named support manager.",
    icon: "rocket",
  },
];

const planById = (id: PlanId) => PLANS.find((p) => p.id === id)!;

const EXTRA_SEAT = 15;

/** Six teammates and the invitation to Lena waiting on the Workspace page. */
const SEATS_USED = TEAM.length + 1;

const monthly = (plan: Plan, seats: number) =>
  plan.price + Math.max(0, seats - plan.included) * EXTRA_SEAT;

const ADDRESS = "2045 SE Division St, Portland, OR 97202, United States";

/** What the plan allows besides seats. The sales channels are all in use. */
const ALLOWANCES = {
  gardens: { used: 3_412, max: 4_000 },
  readings: { used: 41.2, max: 60 },
  channels: { used: 4, max: 4 },
};

const count = new Intl.NumberFormat("en-US");

interface Invoice {
  id: string;
  period: string;
  issued: string;
  seats: number;
}

/** On Growth all autumn, adding seats as the team grew from six to eight. */
const INVOICES: Invoice[] = [
  { id: "MW-2026-11", period: "November 2026", issued: "Nov 1, 2026", seats: 8 },
  { id: "MW-2026-10", period: "October 2026", issued: "Oct 1, 2026", seats: 8 },
  { id: "MW-2026-09", period: "September 2026", issued: "Sep 1, 2026", seats: 7 },
  { id: "MW-2026-08", period: "August 2026", issued: "Aug 1, 2026", seats: 6 },
];

// ─── Invoice PDFs ─────────────────────────────────────────────────────────────

/**
 * A real, one-page PDF of plain text, so a downloaded invoice opens. Built by
 * hand (ASCII only, so every character is one byte and the offsets hold).
 */
function pdf(lines: string[]): string {
  const text = lines.map((line) => `(${line.replace(/[\\()]/g, "\\$&")}) '`).join("\n");
  const stream = `BT\n/F1 11 Tf\n18 TL\n72 740 Td\n${text}\nET`;
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ];
  let body = "%PDF-1.4\n";
  const offsets = objects.map((object, i) => {
    const at = body.length;
    body += `${i + 1} 0 obj\n${object}\nendobj\n`;
    return at;
  });
  const xref = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  body += offsets.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
  body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return body;
}

function invoiceFile(invoice: Invoice) {
  const growth = planById("growth");
  const extra = Math.max(0, invoice.seats - growth.included);
  const total = monthly(growth, invoice.seats);
  const body = pdf([
    `Invoice ${invoice.id}`,
    `Issued ${invoice.issued}`,
    "",
    `Billed to: ${COMPANY.name} Inc., ${ADDRESS}`,
    `Account owner: ${ME.name}, ${ME.email}`,
    "",
    `Growth plan, ${invoice.period}, ${growth.included} seats included    ${usdCents.format(growth.price)}`,
    `${extra} extra ${extra === 1 ? "seat" : "seats"} at ${usdCents.format(EXTRA_SEAT)}    ${usdCents.format(extra * EXTRA_SEAT)}`,
    "",
    `Total    ${usdCents.format(total)}`,
    `Paid ${invoice.issued} by Visa ending 4242. Thank you.`,
  ]);
  return { href: `data:application/pdf;base64,${btoa(body)}`, size: body.length, total };
}

/** A type, so it satisfies the table's row constraint. */
type InvoiceRow = {
  id: string;
  period: string;
  issued: string;
  seats: number;
  href: string;
  size: number;
  total: number;
};

const INVOICE_COLUMNS: TableColumn<InvoiceRow>[] = [
  { accessorKey: "period", header: "Period", meta: { primary: true } },
  { accessorKey: "issued", header: "Issued" },
  {
    accessorKey: "seats",
    header: "Plan",
    cell: ({ row }) => `Growth, ${row.original.seats} seats`,
  },
  {
    accessorKey: "total",
    header: "Amount",
    meta: { align: "end" },
    cell: ({ row }) => <span className={styles.amount}>{usdCents.format(row.original.total)}</span>,
  },
  {
    id: "status",
    header: "Status",
    cell: () => (
      <Tag variant="success" appearance="subtle" size="sm">
        Paid
      </Tag>
    ),
  },
  {
    id: "download",
    header: "Download",
    cell: ({ row }) => (
      <Attachment
        variant="chip"
        name={`${row.original.id}.pdf`}
        size={row.original.size}
        href={row.original.href}
      />
    ),
  },
];

// ─── Page ─────────────────────────────────────────────────────────────────────

export function BillingSettings() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const go = useBuilderStore((s) => s.setActiveExample);
  const planRef = useRef<HTMLDivElement>(null);

  const [currentPlan, setCurrentPlan] = useState<PlanId>("growth");
  const [choice, setChoice] = useState<PlanId>("growth");
  const [savedSeats, setSavedSeats] = useState(8);
  const [seats, setSeats] = useState(8);

  const plan = planById(currentPlan);
  const chosen = planById(choice);
  const nextInvoice = monthly(plan, savedSeats);
  const paidSeats = Math.max(0, savedSeats - plan.included);

  const [signed, setSigned] = useState(false);
  const [hasInk, setHasInk] = useState(false);
  const [signError, setSignError] = useState<string | undefined>();

  const invoices = useMemo<InvoiceRow[]>(
    () =>
      INVOICES.map((inv) => {
        const file = invoiceFile(inv);
        return { ...inv, href: file.href, size: file.size, total: file.total };
      }),
    [],
  );

  const seatsWord = (n: number) => `${n} ${n === 1 ? "seat" : "seats"}`;
  const extra = Math.max(0, seats - plan.included);

  const planOptions = PLANS.map((p) => {
    const tooSmall = p.max < SEATS_USED;
    return {
      value: p.id,
      label: p.id === currentPlan ? `${p.name} (current)` : p.name,
      icon: icon(p.icon),
      description: tooSmall
        ? `${usd.format(p.price)} a month. Up to ${p.max} seats, and you use ${SEATS_USED}.`
        : `${usd.format(p.price)} a month, ${p.included} seats included. ${p.pitch}`,
      disabled: tooSmall,
    };
  });

  const planSave = useSettingsSave({
    dirty: choice !== currentPlan,
    changeKey: choice,
    commit: () => {
      const nextSeats = Math.min(Math.max(savedSeats, SEATS_USED), chosen.max);
      setCurrentPlan(choice);
      setSeats(nextSeats);
      setSavedSeats(nextSeats);
    },
  });

  const seatSave = useSettingsSave({
    dirty: seats !== savedSeats,
    changeKey: String(seats),
    commit: () => setSavedSeats(seats),
  });

  const signSave = useSettingsSave({
    dirty: hasInk && !signed,
    changeKey: String(hasInk),
    validate: () => {
      if (hasInk) return true;
      setSignError("Sign in the box to accept the order form.");
      return false;
    },
    commit: () => setSigned(true),
  });

  return (
    <SettingsPage title="Billing" description={`${COMPANY.name}'s plan, seats and invoices.`}>
      <BillingOverview
        aria-label="Billing overview"
        // On the page's own surface and to its edges: the settings column
        // already has the page's padding.
        tone="none"
        className={shared.flush}
        notice={
          <Alert variant="warning" title="Your card expires next month">
            The Visa ending 4242 runs out on Dec 31, 2026. Update it before the January invoice, or
            the store pauses after three failed charges.
          </Alert>
        }
        plan={{
          name: plan.name,
          badge: "Current plan",
          badgeTone: "success",
          price: usd.format(nextInvoice),
          period: "a month",
          description: `Renews on Dec 1, 2026. ${plan.pitch}`,
          features: [
            `${seatsWord(plan.included)} included, up to ${plan.max}`,
            "The online store, orders and customer records",
            plan.id === "starter"
              ? "Email support"
              : "Wholesale, marketplaces and the shared inbox",
          ],
        }}
        planActions={
          <>
            <Button
              intent="secondary"
              size="sm"
              onClick={() => {
                scrollIntoMain(planRef.current);
                planRef.current?.querySelector<HTMLElement>("input:checked")?.focus();
              }}
            >
              Change plan
            </Button>
            <Button intent="ghost" size="sm" onClick={() => go("settings-workspace")}>
              Manage members
            </Button>
          </>
        }
        usageTitle="Usage this month"
        usage={[
          {
            id: "seats",
            label: "Seats",
            value: SEATS_USED,
            max: savedSeats,
            valueLabel: `${SEATS_USED} of ${savedSeats}`,
            description: "Six members and one invitation waiting to be accepted.",
          },
          {
            id: "gardens",
            label: "Connected gardens",
            value: ALLOWANCES.gardens.used,
            max: ALLOWANCES.gardens.max,
            valueLabel: `${count.format(ALLOWANCES.gardens.used)} of ${count.format(ALLOWANCES.gardens.max)}`,
          },
          {
            id: "readings",
            label: "Sensor readings",
            value: ALLOWANCES.readings.used,
            max: ALLOWANCES.readings.max,
            valueLabel: `${ALLOWANCES.readings.used} million of ${ALLOWANCES.readings.max} million`,
            description: "Resets on Dec 1.",
          },
          {
            id: "channels",
            label: "Sales channels",
            value: ALLOWANCES.channels.used,
            max: ALLOWANCES.channels.max,
            valueLabel: `${ALLOWANCES.channels.used} of ${ALLOWANCES.channels.max}`,
            description: "Every channel is in use. Scale has no limit.",
          },
        ]}
        paymentTitle="Payment method"
        paymentMethod={{
          label: "Visa ending 4242",
          detail: "Expires 12/2026",
          icon: icon("billing"),
          badge: "Expiring soon",
          badgeTone: "caution",
        }}
        paymentActions={
          <Button
            intent="secondary"
            size="sm"
            onClick={() =>
              toast.add({
                title: "Check your email",
                description: `We sent ${ME.email} a link to our payment provider's page, where you can change the card.`,
              })
            }
          >
            Update card
          </Button>
        }
        upcoming={{
          title: "Next invoice",
          rows: [
            {
              label: `${plan.name} plan`,
              detail: `${seatsWord(plan.included)} included`,
              value: usdCents.format(plan.price),
            },
            ...(paidSeats > 0
              ? [
                  {
                    label: `${paidSeats} extra ${paidSeats === 1 ? "seat" : "seats"}`,
                    detail: `${usdCents.format(EXTRA_SEAT)} each`,
                    value: usdCents.format(paidSeats * EXTRA_SEAT),
                  },
                ]
              : []),
          ],
          total: { label: "Due Dec 1, 2026", value: usdCents.format(nextInvoice) },
          note: "Charged to the card on file. Tax is added where it applies.",
        }}
        invoicesTitle="Invoices"
        invoices={
          <DataTable<InvoiceRow>
            label="Invoices"
            captionVisible={false}
            columns={INVOICE_COLUMNS}
            data={invoices}
            getRowId={(row) => row.id}
            sortable={false}
            filterable={false}
            searchable={false}
            size="sm"
          />
        }
      />

      <div ref={planRef}>
        <SettingsSection
          variant="card"
          layout="stacked"
          title="Plan"
          description="Every plan includes the online store, orders and customer records. Change plans at any time."
          status={planSave.status}
          saveLabel={`Switch to ${chosen.name}`}
          onSettingsSave={planSave.save}
          resetLabel="Cancel"
          onSettingsReset={() => {
            setChoice(currentPlan);
            planSave.reset();
          }}
          statusMessages={{
            dirty: `${chosen.name} with ${seatsWord(Math.max(savedSeats, SEATS_USED))} is ${usd.format(monthly(chosen, Math.max(savedSeats, SEATS_USED)))} a month, from today.`,
            saved: `You're on ${plan.name} now. Your next invoice, on Dec 1, is ${usdCents.format(nextInvoice)}.`,
            error: "We couldn't change your plan. You have not been charged: try again.",
          }}
        >
          <RadioCardGroup
            className={styles.plans}
            label="Choose a plan"
            columns={3}
            size="sm"
            options={planOptions}
            value={choice}
            onValueChange={(value) => setChoice(value as PlanId)}
          />
        </SettingsSection>
      </div>

      <SettingsSection
        variant="card"
        title="Seats"
        description={`Everyone who signs in to ${COMPANY.name} uses a seat, and so does each invitation until it's accepted.`}
        status={seatSave.status}
        saveLabel="Update seats"
        onSettingsSave={seatSave.save}
        resetLabel="Cancel"
        onSettingsReset={() => {
          setSeats(savedSeats);
          seatSave.reset();
        }}
        statusMessages={{
          dirty: `${seatsWord(seats)} brings your plan to ${usd.format(monthly(plan, seats))} a month.`,
          saved: `Saved. You have ${seatsWord(savedSeats)} from Dec 1.`,
          error: "We couldn't update your seats. Try again.",
        }}
        footer={
          <p>
            {plan.name} includes {seatsWord(plan.included)}. Each extra seat is{" "}
            {usd.format(EXTRA_SEAT)} a month.
          </p>
        }
      >
        <div className={shared.narrow}>
          <NumberField
            label="Seats"
            value={seats}
            onValueChange={(value) => value != null && setSeats(value)}
            min={SEATS_USED}
            max={plan.max}
            helperText={`Between ${SEATS_USED}, the seats in use, and ${plan.max} on ${plan.name}.`}
          />
        </div>
        <p className={shared.muted}>
          {extra > 0
            ? `${seatsWord(plan.included)} included, ${extra} extra at ${usd.format(EXTRA_SEAT)} each.`
            : `All ${seatsWord(seats)} are included in ${plan.name}.`}
        </p>
      </SettingsSection>

      <SettingsSection
        variant="card"
        title="Billing details"
        description="What appears on every invoice."
      >
        <DescriptionList
          divided
          items={[
            { term: "Billed to", details: `${COMPANY.name} Inc.` },
            { term: "Address", details: ADDRESS },
            { term: "Invoices go to", details: ME.email },
            { term: "Tax ID", details: "US EIN 93-4417702" },
          ]}
        />
      </SettingsSection>

      <SettingsSection
        variant="card"
        title="Switch to yearly billing"
        description="Pay for ten months and get twelve. Sign the order form to move to yearly billing from your next invoice."
        actions={
          signed ? (
            <Tag variant="success" appearance="subtle" size="sm" dot>
              Signed Nov 30, 2026
            </Tag>
          ) : undefined
        }
        // Once it is signed there is nothing left to save, so the save footer goes.
        status={signed ? "idle" : signSave.status === "idle" ? "dirty" : signSave.status}
        saveLabel={signed ? undefined : "Sign the order form"}
        onSettingsSave={signSave.save}
        statusMessages={{ error: "We couldn't record your signature. Try again." }}
        footer={
          <p>
            {signed ? `A countersigned copy is on its way to ${ME.email}. ` : null}
            {plan.name}, {seatsWord(savedSeats)}: {usd.format(nextInvoice * 10)} a year, billed on
            Dec 1, 2026.
          </p>
        }
      >
        <SignaturePad
          label="Your signature"
          helperText={`Signing as ${ME.name}, ${ME.role}, for ${COMPANY.name} Inc.`}
          size="sm"
          readOnly={signed}
          showClear={!signed}
          error={signError}
          onDraw={(paths) => {
            setHasInk(paths.length > 0);
            if (paths.length) setSignError(undefined);
          }}
        />
      </SettingsSection>
    </SettingsPage>
  );
}
