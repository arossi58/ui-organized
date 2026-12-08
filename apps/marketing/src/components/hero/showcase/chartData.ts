/**
 * Data for the dashboard's charts. The same project as the controls beside
 * them: the Acme Design System's installs, tokens and most used components.
 * DASHBOARD_SPEC prints these arrays, so the Code view and the charts can't
 * disagree.
 */

export const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

const REACT = [3200, 3450, 3900, 4300, 4650, 5200, 5600, 6300, 7100, 7800, 8900, 9800];
const VUE = [1400, 1500, 1650, 1800, 2000, 2150, 2400, 2650, 2900, 3250, 3600, 4100];
const SVELTE = [600, 700, 850, 1000, 1200, 1400, 1650, 1900, 2200, 2500, 2900, 3300];
const ANGULAR = [1100, 1150, 1250, 1300, 1450, 1550, 1700, 1850, 2000, 2200, 2400, 2600];

export const INSTALLS = MONTHS.map((month, i) => ({
  month,
  react: REACT[i]!,
  vue: VUE[i]!,
  svelte: SVELTE[i]!,
  angular: ANGULAR[i]!,
}));

export const INSTALL_SERIES = [
  { key: "react", label: "React" },
  { key: "vue", label: "Vue" },
  { key: "svelte", label: "Svelte" },
  { key: "angular", label: "Angular" },
];

export const TOKENS = [
  { type: "Color", count: 486 },
  { type: "Typography", count: 168 },
  { type: "Spacing", count: 142 },
  { type: "Shadow", count: 36 },
  { type: "Radius", count: 24 },
  { type: "Motion", count: 18 },
];

export const TOKEN_TOTAL = TOKENS.reduce((sum, row) => sum + row.count, 0).toLocaleString("en-US");

export const USAGE = [
  { component: "Button", uses: 412 },
  { component: "Input", uses: 286 },
  { component: "Select", uses: 194 },
  { component: "Dialog", uses: 131 },
  { component: "Tabs", uses: 109 },
  { component: "Table", uses: 84 },
];

export const USAGE_SERIES = [{ key: "uses", label: "Uses" }];
