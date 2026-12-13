import type { ReactElement, ReactNode } from "react";
import type { IconComponent, IconName } from "@ui-organized/react";
import type {
  BlockBillingColumns,
  BlockBillingPlanData,
  BlockBillingRowData,
  BlockPaymentMethodData,
  BlockUsageMeterData,
} from "@ui-organized/blocks-core";
import type { BlockHeadingProps, BlockSectionProps } from "../../types.js";

/** The plan an account is on. */
export interface BillingPlan extends Omit<BlockBillingPlanData, "description"> {
  /** A sentence under the name, such as "Renews on 1 May 2026". */
  description?: ReactNode;
}

/**
 * One metered allowance, such as seats or storage. Its `label` is a string,
 * because it names the meter for a screen reader.
 */
export interface BillingUsageMeter extends Omit<BlockUsageMeterData, "description"> {
  /** A line under the meter, such as "Resets on 1 May". */
  description?: ReactNode;
}

/** The saved way of paying, as a summary. Never a card number in full, and never a field. */
export interface BillingPaymentMethod extends Omit<BlockPaymentMethodData, "detail" | "icon"> {
  /** Such as "Expires 08/27". */
  detail?: ReactNode;
  /** A registered icon's name, or an icon component. */
  icon?: IconName | IconComponent;
}

/** The next invoice: its rows, its total and a line under them. */
export interface BillingUpcoming {
  /** The card's title, such as "Next invoice". */
  title: ReactNode;
  /** What makes the total up, in the order it is read. */
  rows?: BlockBillingRowData[];
  /** The last row, drawn heavier. */
  total: BlockBillingRowData;
  /** A line under the total, such as "Charged on 1 May to the card on file". */
  note?: ReactNode;
}

export interface BillingOverviewProps extends BlockSectionProps, BlockHeadingProps {
  /** The plan the account is on: its name, price and what it includes. */
  plan: BillingPlan;
  /** Buttons under the plan, such as Change plan and Cancel. */
  planActions?: ReactNode;
  /** What the account has used of each allowance, a meter each. */
  usage?: BillingUsageMeter[];
  /** The usage card's title, such as "Usage this month". */
  usageTitle?: ReactNode;
  /**
   * How the account pays, as a summary: "Visa ending 4242". The block shows
   * text only; it never takes a card number and never draws a field.
   */
  paymentMethod?: BillingPaymentMethod;
  /** The payment card's title, such as "Payment method". */
  paymentTitle?: ReactNode;
  /** Buttons under the payment method, such as Update. */
  paymentActions?: ReactNode;
  /** The next invoice: a title, the rows that make it up and the total. */
  upcoming?: BillingUpcoming;
  /** The page's own table of past invoices, under `invoicesTitle`. */
  invoices?: ReactNode;
  /** The heading over `invoices`, such as "Invoices". */
  invoicesTitle?: ReactNode;
  /** Above everything: an Alert for a failed payment or a trial about to end. */
  notice?: ReactNode;
  /**
   * `2` sets the plan and usage beside the payment method and the next
   * invoice once the block is 45rem wide. `1` keeps one column. With neither
   * a payment method nor a next invoice there is one column either way.
   * Defaults to 2.
   */
  columns?: BlockBillingColumns;
  /**
   * Vertical padding. Defaults to `none`: an app block sits inside a page that
   * already pads its content.
   */
  padding?: BlockSectionProps["padding"];
  /** The widest the content gets. Defaults to `full`, for the same reason. */
  width?: BlockSectionProps["width"];
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
