import type { ReactElement, ReactNode } from "react";
import type {
  BlockIncidentData,
  BlockServiceData,
  BlockServiceState,
  BlockUptimeTickData,
} from "@ui-organized/blocks-core";
import type { BlockHeadingProps, BlockSectionProps } from "../../types.js";

/** How a service, or everything together, is doing. */
export type ServiceStatusState = BlockServiceState;

/** One day (or other slice) of a service's history. */
export type ServiceStatusTick = BlockUptimeTickData;

/** One service and its history. */
export type ServiceStatusService = BlockServiceData;

/** An incident, or a planned maintenance window, and its updates. */
export type ServiceStatusIncident = BlockIncidentData;

/** The banner over the services: how everything is doing, in the page's own words. */
export interface ServiceStatusOverall {
  /** Picks the banner's colour and icon. `worstServiceState(services)` works it out. */
  state: ServiceStatusState;
  /** What a reader needs first, such as "All systems operational". */
  title: string;
  /** A line under the title. */
  description?: string;
  /** When the page was last checked, as it is shown, such as "Updated 2 minutes ago". */
  updated?: string;
  /** The same moment for machines, as an ISO string. Makes `updated` a `<time dateTime>`. */
  updatedDateTime?: string;
}

export interface ServiceStatusProps extends BlockSectionProps, BlockHeadingProps {
  /** The banner over everything. */
  overall?: ServiceStatusOverall;
  /** The services, in the order to show them. */
  services: ServiceStatusService[];
  /** A heading over the services, such as "Services". */
  servicesTitle?: ReactNode;
  /**
   * The visible word for each state, such as "Operational". Required: a state
   * is never shown by colour alone, and the block has no copy of its own.
   */
  stateLabels: Record<ServiceStatusState, string>;
  /**
   * The legend's word for a tick with no data, such as "No data". Give it
   * whenever a tick's `state` is `no-data`; without it the legend leaves that
   * colour unexplained and so leaves it out.
   */
  noDataLabel?: string;
  /** Current and past incidents, newest first. */
  incidents?: ServiceStatusIncident[];
  /** A heading over the incidents, such as "Incidents". */
  incidentsTitle?: ReactNode;
  /** Shown in place of the incidents when there are none, such as "No incidents in the last 14 days". */
  noIncidents?: ReactNode;
  /** Planned maintenance windows. */
  maintenance?: ServiceStatusIncident[];
  /** A heading over the maintenance windows, such as "Scheduled maintenance". */
  maintenanceTitle?: ReactNode;
  /**
   * The tick colours with their words, under the services. Defaults to true;
   * it shows only when a service has ticks.
   */
  legend?: boolean;
  /** Under everything, such as a way to subscribe to updates. */
  footer?: ReactNode;
  /** The element to render instead of `<section>`. Its own children are replaced. */
  render?: ReactElement;
}
