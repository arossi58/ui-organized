import { useMemo, useState } from "react";
import {
  Attachment,
  Button,
  DescriptionList,
  Meter,
  NumberField,
  RadioCardGroup,
  SignaturePad,
  Tag,
  useToastManager,
} from "@ui-organized/react";
import { useBuilderStore } from "../../../../state/themeState";
import { useAppIcon, type AppIcon } from "../../icons";
import { COMPANY, ME, TEAM, usd, usdCents } from "../../data";
import { SettingsPage, SettingsSection } from "./SettingsSection";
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

// ─── Page ─────────────────────────────────────────────────────────────────────

export function BillingSettings() {
  const icon = useAppIcon();
  const toast = useToastManager();
  const go = useBuilderStore((s) => s.setActiveExample);

  const [currentPlan, setCurrentPlan] = useState<PlanId>("growth");
  const [choice, setChoice] = useState<PlanId>("growth");
  const [savedSeats, setSavedSeats] = useState(8);
  const [seats, setSeats] = useState(8);

  const plan = planById(currentPlan);
  const chosen = planById(choice);
  const planChanged = choice !== currentPlan;
  const seatsChanged = seats !== savedSeats;
  const nextInvoice = monthly(plan, savedSeats);

  const [signed, setSigned] = useState(false);
  const [hasInk, setHasInk] = useState(false);
  const [signError, setSignError] = useState<string | undefined>();

  const invoices = useMemo(() => INVOICES.map((inv) => ({ ...inv, file: invoiceFile(inv) })), []);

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

  const switchPlan = () => {
    const nextSeats = Math.min(Math.max(savedSeats, SEATS_USED), chosen.max);
    setCurrentPlan(choice);
    setSeats(nextSeats);
    setSavedSeats(nextSeats);
    toast.add({
      title: `You're on ${chosen.name} now`,
      description: `Your next invoice, on Dec 1, is ${usdCents.format(monthly(chosen, nextSeats))}.`,
      type: "success",
    });
  };

  const seatsWord = (n: number) => `${n} ${n === 1 ? "seat" : "seats"}`;
  const extra = Math.max(0, seats - plan.included);

  return (
    <SettingsPage title="Billing" description={`${COMPANY.name}'s plan, seats and invoices.`}>
      <SettingsSection
        title="Plan"
        description="Every plan includes the online store, orders and customer records. Change plans at any time."
        footerNote={
          planChanged
            ? `${chosen.name} with ${seatsWord(Math.max(savedSeats, SEATS_USED))} is ${usd.format(monthly(chosen, Math.max(savedSeats, SEATS_USED)))} a month, from today.`
            : `Renews on Dec 1, 2026 at ${usd.format(nextInvoice)} a month.`
        }
        footer={
          planChanged ? (
            <>
              <Button intent="secondary" onClick={() => setChoice(currentPlan)}>
                Cancel
              </Button>
              <Button onClick={switchPlan}>Switch to {chosen.name}</Button>
            </>
          ) : undefined
        }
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

      <SettingsSection
        title="Seats"
        description={`Everyone who signs in to ${COMPANY.name} uses a seat, and so does each invitation until it's accepted.`}
        footerNote={
          seatsChanged
            ? `${seatsWord(seats)} brings your plan to ${usd.format(monthly(plan, seats))} a month.`
            : `${plan.name} includes ${seatsWord(plan.included)}. Each extra seat is ${usd.format(EXTRA_SEAT)} a month.`
        }
        footer={
          <>
            <Button
              intent="secondary"
              disabled={!seatsChanged}
              onClick={() => setSeats(savedSeats)}
            >
              Cancel
            </Button>
            <Button
              disabled={!seatsChanged}
              onClick={() => {
                const added = seats - savedSeats;
                setSavedSeats(seats);
                toast.add({
                  title: "Seats updated",
                  description:
                    added > 0
                      ? `${seatsWord(added)} added. Invite people from the Workspace page.`
                      : `${seatsWord(-added)} removed from Dec 1.`,
                  type: "success",
                });
              }}
            >
              Update seats
            </Button>
          </>
        }
      >
        <div className={styles.seats}>
          <div className={styles.seatField}>
            <NumberField
              label="Seats"
              value={seats}
              onValueChange={(value) => value != null && setSeats(value)}
              min={SEATS_USED}
              max={plan.max}
              helperText={`Between ${SEATS_USED}, the seats in use, and ${plan.max} on ${plan.name}.`}
            />
          </div>
          <div className={shared.tightStack}>
            <Meter
              label={`${SEATS_USED} of ${seatsWord(seats)} in use`}
              value={SEATS_USED}
              max={seats}
              variant={SEATS_USED >= seats ? "warning" : "default"}
            />
            <p className={shared.muted}>
              {extra > 0
                ? `${seatsWord(plan.included)} included, ${extra} extra at ${usd.format(EXTRA_SEAT)} each.`
                : `All ${seatsWord(seats)} are included in ${plan.name}.`}{" "}
              <Button intent="link" size="sm" onClick={() => go("settings-workspace")}>
                Manage members
              </Button>
            </p>
          </div>
        </div>
      </SettingsSection>

      <SettingsSection
        title="Billing details"
        description="What appears on every invoice, and the card we charge."
      >
        <DescriptionList
          divided
          items={[
            { term: "Billed to", details: `${COMPANY.name} Inc.` },
            { term: "Address", details: ADDRESS },
            { term: "Invoices go to", details: ME.email },
            { term: "Tax ID", details: "US EIN 93-4417702" },
            { term: "Payment method", details: "Visa ending 4242, expires 08/2028" },
            { term: "Next invoice", details: `${usdCents.format(nextInvoice)} on Dec 1, 2026` },
          ]}
        />
      </SettingsSection>

      <SettingsSection
        title="Invoices"
        description="Download any invoice as a PDF for your accountant."
      >
        <ul className={styles.invoices}>
          {invoices.map((invoice) => (
            <li key={invoice.id} className={styles.invoice}>
              <div className={styles.invoiceText}>
                <span className={shared.strong}>{invoice.period}</span>
                <span className={shared.muted}>
                  Issued {invoice.issued} · Growth, {seatsWord(invoice.seats)}
                </span>
              </div>
              <span className={styles.amount}>{usdCents.format(invoice.file.total)}</span>
              <Tag className={styles.status} variant="success" appearance="subtle" size="sm">
                Paid
              </Tag>
              <Attachment
                className={styles.download}
                variant="chip"
                name={`${invoice.id}.pdf`}
                size={invoice.file.size}
                href={invoice.file.href}
              />
            </li>
          ))}
        </ul>
      </SettingsSection>

      <SettingsSection
        title="Switch to yearly billing"
        description="Pay for ten months and get twelve. Sign the order form to move to yearly billing from your next invoice."
        actions={
          signed ? (
            <Tag variant="success" appearance="subtle" size="sm" dot>
              Signed Nov 30, 2026
            </Tag>
          ) : undefined
        }
        footerNote={`${plan.name}, ${seatsWord(savedSeats)}: ${usd.format(nextInvoice * 10)} a year, billed on Dec 1, 2026.`}
        footer={
          signed ? undefined : (
            <Button
              icon={icon("check")}
              onClick={() => {
                if (!hasInk) {
                  setSignError("Sign in the box to accept the order form.");
                  return;
                }
                setSigned(true);
                toast.add({
                  title: "Order form signed",
                  description: `A countersigned copy is on its way to ${ME.email}.`,
                  type: "success",
                });
              }}
            >
              Sign the order form
            </Button>
          )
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
