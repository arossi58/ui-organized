/**
 * docs.mossway.co: the developer docs for the Mossway API and the Pod. The
 * Quickstart is written out in full in `DocsPage.tsx`; every other page gets a
 * lede and a few short sections, enough to read as the real thing.
 */

export type DocGroupId = "getting-started" | "devices" | "api" | "sdks";

export interface DocGroup {
  id: DocGroupId;
  label: string;
}

export const DOC_GROUPS: DocGroup[] = [
  { id: "getting-started", label: "Getting started" },
  { id: "devices", label: "Devices" },
  { id: "api", label: "API reference" },
  { id: "sdks", label: "SDKs" },
];

export interface DocSection {
  id: string;
  title: string;
  paragraphs: string[];
  code?: { code: string; language: string; title?: string };
}

export interface DocPage {
  id: string;
  group: DocGroupId;
  title: string;
  lede: string;
  updated: string;
  /** For pages under API reference: the method and path the page documents. */
  endpoint?: string;
  sections: DocSection[];
}

/** The Quickstart's sections, for its "On this page" rail. Its content lives in the page. */
export const QUICKSTART_SECTIONS: { id: string; title: string; sub?: boolean }[] = [
  { id: "before", title: "Before you start" },
  { id: "setup", title: "Set up in three steps" },
  { id: "request", title: "Read the latest reading" },
  { id: "parameters", title: "Parameters", sub: true },
  { id: "response", title: "Response", sub: true },
  { id: "rate-limits", title: "Rate limits" },
  { id: "next", title: "Next steps" },
];

export const DOC_PAGES: DocPage[] = [
  {
    id: "introduction",
    group: "getting-started",
    title: "Introduction",
    lede: "The Mossway API lets your code read what a Pod senses and change what it does: soil moisture, light, temperature and the schedule that runs the grow light.",
    updated: "12 November 2026",
    sections: [
      {
        id: "what",
        title: "What you can build",
        paragraphs: [
          "Most people start with a dashboard: a page that shows every Pod in a home or a classroom and flags the thirsty ones. Others wire readings into a smart-home hub, or change light schedules from a calendar.",
          "Everything the Mossway app can do, the API can do. The app is built on it.",
        ],
      },
      {
        id: "concepts",
        title: "Gardens, Pods and readings",
        paragraphs: [
          "A garden is a group of Pods in one place, such as a kitchen. Each Pod belongs to one garden and reports a reading every ten minutes. A Soil Sensor paired to a Pod adds its numbers to that Pod's readings.",
        ],
      },
      {
        id: "versions",
        title: "Versions",
        paragraphs: [
          "This is version 2 of the API, released in March 2026. Version 1 keeps working until 31 March 2027; the changelog lists what moved.",
        ],
      },
    ],
  },
  {
    id: "quickstart",
    group: "getting-started",
    title: "Quickstart",
    lede: "Read your first soil reading in about five minutes. You'll create an API key, install the JavaScript SDK and ask a Pod how thirsty its basil is.",
    updated: "24 November 2026",
    sections: [],
  },
  {
    id: "authentication",
    group: "getting-started",
    title: "Authentication",
    lede: "Every request carries an API key in the Authorization header. Keys belong to a workspace, and each has the scopes you gave it when you made it.",
    updated: "24 November 2026",
    sections: [
      {
        id: "keys",
        title: "Test and live keys",
        paragraphs: [
          "Test keys start with mw_test_ and only see the sandbox garden, which returns realistic readings from a Pod we keep in the office. Live keys start with mw_live_ and see the gardens in your workspace.",
        ],
        code: {
          language: "sh",
          code: `curl https://api.mossway.co/v2/gardens \\\n  -H "Authorization: Bearer $MOSSWAY_API_KEY"`,
        },
      },
      {
        id: "scopes",
        title: "Scopes",
        paragraphs: [
          "Give a key the least it needs. readings:read is enough for a dashboard; schedules:write lets a key change when the light comes on.",
        ],
      },
      {
        id: "rotating",
        title: "Rotating a key",
        paragraphs: [
          "Roll a key from the dashboard and the old one keeps working for 24 hours, long enough to deploy the new one.",
        ],
      },
    ],
  },
  {
    id: "pairing",
    group: "devices",
    title: "Pairing a Pod",
    lede: "A Pod joins your workspace over Bluetooth the first time, then talks to the API over Wi-Fi. Pairing from code uses the same claim codes as the app.",
    updated: "2 November 2026",
    sections: [
      {
        id: "claim",
        title: "Claim codes",
        paragraphs: [
          "Every Pod ships with an eight-character claim code under its base. Post it to /v2/pods/claim with the garden it should join and the Pod appears in that garden within a minute of its next check-in.",
        ],
        code: {
          language: "sh",
          code: `curl https://api.mossway.co/v2/pods/claim \\\n  -H "Authorization: Bearer $MOSSWAY_API_KEY" \\\n  -d code=K7QF-29XM \\\n  -d garden=gdn_8Kq2Lw`,
        },
      },
      {
        id: "network",
        title: "Network requirements",
        paragraphs: [
          "Pods use 2.4 GHz Wi-Fi and need outbound HTTPS to api.mossway.co. Networks with a captive portal, such as many hotels and some schools, need the Pod's MAC address allowed first.",
        ],
      },
    ],
  },
  {
    id: "soil-sensor",
    group: "devices",
    title: "Soil Sensor",
    lede: "The Soil Sensor reads moisture, light and temperature every ten minutes and reports through the nearest Pod. Its readings arrive in the same objects as the Pod's own.",
    updated: "17 November 2026",
    sections: [
      {
        id: "values",
        title: "What it measures",
        paragraphs: [
          "Moisture is a percentage of the probe's calibrated range, not of water by volume: 0 is bone dry, 100 is a just-watered pot. Most herbs are happiest between 35 and 60.",
        ],
      },
      {
        id: "battery",
        title: "Battery",
        paragraphs: [
          "One AA lasts about a year. When it drops below 15% the sensor sets battery_low on its readings, and the sensor.battery_low webhook fires once.",
        ],
      },
    ],
  },
  {
    id: "firmware",
    group: "devices",
    title: "Firmware updates",
    lede: "Pods update themselves overnight, between 02:00 and 04:00 local time, and never while the light is on.",
    updated: "20 November 2026",
    sections: [
      {
        id: "channels",
        title: "Release channels",
        paragraphs: [
          "Most Pods are on the stable channel. Put a Pod on beta to get new firmware about two weeks early; 3.4, which adds earliestStart to schedules, is on beta now.",
        ],
      },
      {
        id: "pinning",
        title: "Pinning a version",
        paragraphs: [
          "Classrooms and labs sometimes need every Pod on the same firmware. Set firmware.pin on a garden and its Pods stay on that version until you clear it.",
        ],
      },
    ],
  },
  {
    id: "gardens",
    group: "api",
    title: "Gardens",
    lede: "A garden groups the Pods in one place. List them, read one, or rename it.",
    updated: "24 November 2026",
    endpoint: "GET /v2/gardens/{garden_id}",
    sections: [
      {
        id: "object",
        title: "The garden object",
        paragraphs: ["A garden carries its name, its time zone and the Pods in it. The time zone decides when a schedule's day starts."],
        code: {
          language: "json",
          code: `{\n  "id": "gdn_8Kq2Lw",\n  "object": "garden",\n  "name": "Kitchen",\n  "timezone": "Europe/London",\n  "pods": ["pod_3", "pod_7"]\n}`,
        },
      },
      {
        id: "list",
        title: "List gardens",
        paragraphs: ["GET /v2/gardens returns every garden the key can see, newest first, 20 to a page."],
      },
    ],
  },
  {
    id: "schedules",
    group: "api",
    title: "Schedules",
    lede: "A schedule tells a Pod when its light is on and how bright it is. Each Pod has one, and it runs on the Pod even when the Wi-Fi is down.",
    updated: "26 November 2026",
    endpoint: "PUT /v2/pods/{pod_id}/schedule",
    sections: [
      {
        id: "shape",
        title: "The schedule object",
        paragraphs: ["photoperiod is the length of the lit day. With followSunrise on, the day starts at local sunrise, but never before earliestStart."],
        code: {
          language: "json",
          code: `{\n  "photoperiod": "14h",\n  "followSunrise": true,\n  "earliestStart": "06:30",\n  "rampMinutes": 30,\n  "intensity": 0.85\n}`,
        },
      },
      {
        id: "applying",
        title: "When a change applies",
        paragraphs: ["A Pod finishes the current day before it switches, so a new schedule takes effect from the next sunrise."],
      },
    ],
  },
  {
    id: "webhooks",
    group: "api",
    title: "Webhooks",
    lede: "Webhooks push events to your server as they happen, so you don't have to poll for readings.",
    updated: "19 November 2026",
    endpoint: "POST /v2/webhooks",
    sections: [
      {
        id: "events",
        title: "Events",
        paragraphs: [
          "reading.created fires every ten minutes per Pod. moisture.low fires once when a Pod drops below its threshold, and again only after it has been watered.",
        ],
      },
      {
        id: "verifying",
        title: "Verifying signatures",
        paragraphs: [
          "Each delivery carries a Mossway-Signature header, an HMAC of the body with your endpoint's secret. Reject anything that doesn't match.",
        ],
        code: {
          language: "ts",
          code: `import { verifyWebhook } from "@mossway/sdk";\n\nconst event = verifyWebhook(body, headers["mossway-signature"], secret);`,
        },
      },
    ],
  },
  {
    id: "sdk-js",
    group: "sdks",
    title: "JavaScript",
    lede: "@mossway/sdk is the official client for Node 18 and later, Deno, Bun and the browser. It's typed, and it retries rate-limited requests for you.",
    updated: "24 November 2026",
    sections: [
      {
        id: "install",
        title: "Install",
        paragraphs: ["Add it with your package manager, then create one client and share it."],
        code: { language: "sh", code: "npm install @mossway/sdk" },
      },
      {
        id: "browser",
        title: "In the browser",
        paragraphs: ["Never ship a secret key to a browser. Mint a short-lived token on your server with mossway.tokens.create and pass that instead."],
      },
    ],
  },
  {
    id: "sdk-python",
    group: "sdks",
    title: "Python",
    lede: "mossway is the official client for Python 3.9 and later, with sync and async interfaces.",
    updated: "10 November 2026",
    sections: [
      {
        id: "install",
        title: "Install",
        paragraphs: ["Install it from PyPI."],
        code: { language: "sh", code: "pip install mossway" },
      },
      {
        id: "async",
        title: "Async",
        paragraphs: ["Use AsyncMossway in an asyncio app. Every method is the same, awaited."],
      },
    ],
  },
];

export function docById(id: string): DocPage {
  return DOC_PAGES.find((p) => p.id === id) ?? DOC_PAGES[1]!;
}

// ─── Quickstart code ──────────────────────────────────────────────────────────

export const ENV_FILE = "MOSSWAY_API_KEY=mw_test_4eC39HqLyjWDarjtT1zdp7dc";

export const INSTALL = {
  npm: "npm install @mossway/sdk",
  pnpm: "pnpm add @mossway/sdk",
  yarn: "yarn add @mossway/sdk",
};

export const FIRST_REQUEST = `import { Mossway } from "@mossway/sdk";

const mossway = new Mossway({ apiKey: process.env.MOSSWAY_API_KEY });

const reading = await mossway.readings.latest("gdn_8Kq2Lw", {
  sensors: ["moisture", "light"],
});

console.log(\`Soil moisture: \${reading.moisture}%\`);`;

export const CURL_REQUEST = `curl https://api.mossway.co/v2/gardens/gdn_8Kq2Lw/readings/latest \\
  -H "Authorization: Bearer $MOSSWAY_API_KEY" \\
  -G -d sensors=moisture,light`;

export const EXAMPLE_RESPONSE = `{
  "object": "reading",
  "garden": "gdn_8Kq2Lw",
  "pod": "pod_3",
  "taken_at": "2026-11-30T09:40:00Z",
  "moisture": 42,
  "light": { "lux": 18400, "on": true },
  "temperature": 21.5,
  "battery_low": false
}`;
