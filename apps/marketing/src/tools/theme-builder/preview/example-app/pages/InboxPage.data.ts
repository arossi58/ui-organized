/**
 * The Inbox's tickets: Mossway's support queue on the morning of Monday 30
 * November 2026. Every customer and order is a real one from `data.ts`, so the
 * ticket about order #10482 is about the order the Orders page lists.
 */

/** The page's "now": the queue is read at 10:40 on Monday morning. */
export const NOW = "2026-11-30T10:40";

export type TicketStatus = "open" | "pending" | "on-hold" | "solved";
export type TicketPriority = "urgent" | "high" | "normal" | "low";
export type TicketChannel = "Email" | "Chat";

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: "Open",
  pending: "Pending",
  "on-hold": "On hold",
  solved: "Solved",
};

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  urgent: "Urgent",
  high: "High",
  normal: "Normal",
  low: "Low",
};

export const PRIORITIES: TicketPriority[] = ["urgent", "high", "normal", "low"];
export const CHANNELS: TicketChannel[] = ["Email", "Chat"];

export interface TicketAttachment {
  name: string;
  /** Bytes. */
  size: number;
}

export interface TicketMessage {
  type: "message";
  id: string;
  /** `customer` for the ticket's customer, otherwise a TEAM id. */
  author: string;
  /** Local ISO date and time. */
  at: string;
  /** Paragraphs, or list items when `format.list` is set. */
  body: string[];
  /** A note only the team sees. */
  internal?: boolean;
  attachments?: TicketAttachment[];
  format?: { bold?: boolean; italic?: boolean; list?: boolean };
}

/** A line in the thread for something the team did: "Carmela set priority to High". */
export interface TicketEvent {
  type: "event";
  id: string;
  at: string;
  text: string;
}

export type TicketEntry = TicketMessage | TicketEvent;

export interface Ticket {
  id: string;
  subject: string;
  customerId: string;
  /** The order the ticket is about, from ORDERS. */
  orderId?: string;
  channel: TicketChannel;
  status: TicketStatus;
  priority: TicketPriority;
  /** A TEAM id, or null while nobody owns it. */
  assignee: string | null;
  labels: string[];
  unread: boolean;
  entries: TicketEntry[];
}

export const TICKETS: Ticket[] = [
  {
    id: "MW-2291",
    subject: "Pod 2 light won't turn on",
    customerId: "c01",
    orderId: "#10482",
    channel: "Email",
    status: "open",
    priority: "high",
    assignee: "carmela",
    labels: ["Pod 2", "Grow light"],
    unread: true,
    entries: [
      {
        type: "message",
        id: "m1",
        author: "customer",
        at: "2026-11-28T19:12",
        body: [
          "Hi there,",
          "My Pod 2's grow light stopped coming on yesterday evening. The pump still runs and the app says the light is scheduled from 06:00 to 22:00, but the arm stays dark. I've unplugged it for a few minutes and plugged it back in, with no luck.",
          "Photo attached. The basil is starting to lean towards the window!",
          "Livia",
        ],
        attachments: [{ name: "pod2-dark-arm.jpg", size: 2_418_000 }],
      },
      { type: "event", id: "e1", at: "2026-11-30T08:41", text: "Carmela Soprano set priority to High" },
      {
        type: "message",
        id: "m2",
        author: "carmela",
        at: "2026-11-30T08:52",
        body: [
          "Hi Livia, sorry to hear the garden's gone dark, and thanks for the photo.",
          "Could you try a light reset for me? Hold the light button on the arm for ten seconds, until the ring blinks twice, then let go. If it still stays off, send me the serial number from the sticker under the base. It starts with MW2.",
        ],
      },
      {
        type: "message",
        id: "m3",
        author: "meadow",
        at: "2026-11-30T09:30",
        internal: true,
        body: [
          "Batch MW2-2409 had a run of loose ribbon cables in the light arm. If her serial is in that batch, skip the troubleshooting and send a replacement arm. It's a two-minute swap.",
        ],
      },
      {
        type: "message",
        id: "m4",
        author: "customer",
        at: "2026-11-30T10:18",
        body: [
          "Tried the reset. The ring blinked twice but the light is still off.",
          "The serial is MW2-2409-1187. I've just ordered two more Pods as Christmas presents (order #10482), so I'm hoping this isn't a common fault!",
        ],
        attachments: [{ name: "serial-sticker.jpg", size: 1_164_000 }],
      },
    ],
  },
  {
    id: "MW-2296",
    subject: "Soil Sensor not pairing",
    customerId: "c11",
    orderId: "#10472",
    channel: "Chat",
    status: "open",
    priority: "normal",
    assignee: "meadow",
    labels: ["Soil Sensor", "Bluetooth"],
    unread: true,
    entries: [
      {
        type: "message",
        id: "m1",
        author: "customer",
        at: "2026-11-30T09:58",
        body: [
          "Hello! My Soil Sensor arrived last week but the app can't find it. Bluetooth is on, the light on the sensor blinks blue and I'm standing right next to it. My phone is a Pixel 8.",
        ],
      },
      {
        type: "message",
        id: "m2",
        author: "meadow",
        at: "2026-11-30T10:06",
        body: [
          "Hi Charmaine, thanks for the detail, that helps. Since firmware 2.3 the sensor needs the app to have the Nearby devices permission on Android.",
          "Could you open Settings, then Apps, Mossway, Permissions, and allow Nearby devices? Then pull down to refresh on the Devices tab.",
        ],
      },
      {
        type: "message",
        id: "m3",
        author: "customer",
        at: "2026-11-30T10:31",
        body: [
          "That was it, it's paired now. Thank you!",
          "One more thing: it reads 0% moisture even though I watered this morning. Is that normal for the first day?",
        ],
      },
    ],
  },
  {
    id: "MW-2294",
    subject: "Ceramic Planter arrived cracked",
    customerId: "c03",
    orderId: "#10480",
    channel: "Email",
    status: "open",
    priority: "high",
    assignee: null,
    labels: ["Damaged in transit"],
    unread: true,
    entries: [
      {
        type: "message",
        id: "m1",
        author: "customer",
        at: "2026-11-29T16:47",
        body: [
          "Hi Mossway,",
          "My Ceramic Planter was delivered this afternoon and the glaze is cracked right through on one side. The box looked fine from the outside, so I think it happened before it was packed.",
          "I've attached photos of the crack and the box. Could you send a replacement? I'd rather not post the broken one back.",
          "Thanks, Irina",
        ],
        attachments: [
          { name: "planter-crack-front.jpg", size: 3_204_000 },
          { name: "planter-crack-detail.jpg", size: 2_870_000 },
          { name: "box-outside.jpg", size: 1_932_000 },
        ],
      },
    ],
  },
  {
    id: "MW-2290",
    subject: "Where is my Pod Max?",
    customerId: "c07",
    orderId: "#10476",
    channel: "Email",
    status: "pending",
    priority: "normal",
    assignee: "vinny",
    labels: ["Shipping"],
    unread: false,
    entries: [
      {
        type: "message",
        id: "m1",
        author: "customer",
        at: "2026-11-28T11:05",
        body: [
          "Hi, my Pod Max shipped on Friday but the tracking hasn't moved since it left the warehouse. Is it stuck somewhere? I was hoping to have it set up before my parents visit next weekend.",
        ],
      },
      {
        type: "message",
        id: "m2",
        author: "vinny",
        at: "2026-11-28T14:20",
        body: [
          "Hi Janice, thanks for your patience. I've checked with the carrier and your parcel was held at the Austin depot over the holiday weekend. It's booked to go out for delivery on Tuesday 1 December, well before your parents arrive.",
          "I'll keep this ticket open until it's with you.",
        ],
      },
      { type: "event", id: "e1", at: "2026-11-28T14:21", text: "Vinny Rossi set status to Pending" },
    ],
  },
  {
    id: "MW-2295",
    subject: "Payment failed but I was charged",
    customerId: "c10",
    orderId: "#10473",
    channel: "Email",
    status: "open",
    priority: "urgent",
    assignee: "vinny",
    labels: ["Billing"],
    unread: false,
    entries: [
      {
        type: "message",
        id: "m1",
        author: "customer",
        at: "2026-11-29T21:33",
        body: [
          "I ordered two Wall Mount Kits on Wednesday. Checkout said the payment failed, so I didn't try again, but my bank shows a charge of $68 and now I've had a shipping confirmation too.",
          "Have I paid or not? I don't want to be charged twice.",
        ],
      },
      {
        type: "message",
        id: "m2",
        author: "vinny",
        at: "2026-11-30T09:12",
        internal: true,
        body: [
          "The first authorisation failed and the retry went through a minute later, so he's only been charged once. The order never picked up the second attempt. Adriana, can you fix the payment status on #10473?",
        ],
      },
      { type: "event", id: "e1", at: "2026-11-30T09:13", text: "Vinny Rossi set priority to Urgent" },
    ],
  },
  {
    id: "MW-2287",
    subject: "Grow Light Bar flickers when dimmed",
    customerId: "c12",
    orderId: "#10471",
    channel: "Chat",
    status: "open",
    priority: "normal",
    assignee: "meadow",
    labels: ["Grow Light Bar", "Firmware"],
    unread: false,
    entries: [
      {
        type: "message",
        id: "m1",
        author: "customer",
        at: "2026-11-27T18:02",
        body: [
          "Both of my Grow Light Bars flicker when I dim them below about 40% in the app. At full brightness they're fine. Is there a fix?",
        ],
      },
      {
        type: "message",
        id: "m2",
        author: "meadow",
        at: "2026-11-27T18:30",
        body: [
          "Hi Corrado, that's a known issue with firmware 1.8 on the Light Bar, and 1.9 fixes it. It's rolling out this week, and you can install it now from the app: Devices, Grow Light Bar, then Check for updates.",
        ],
      },
      {
        type: "message",
        id: "m3",
        author: "customer",
        at: "2026-11-29T10:15",
        body: ["Updated one of them and the flicker is gone. The other one says it's up to date on 1.8 though?"],
      },
    ],
  },
  {
    id: "MW-2292",
    subject: "Change the delivery address on order #10462",
    customerId: "c09",
    orderId: "#10462",
    channel: "Email",
    status: "open",
    priority: "normal",
    assignee: null,
    labels: ["Address change"],
    unread: false,
    entries: [
      {
        type: "message",
        id: "m1",
        author: "customer",
        at: "2026-11-29T08:20",
        body: [
          "Hi, I'm moving house on Friday. Could you send order #10462 to my new address instead? It's 14 Brunswick Street, Fitzroy VIC 3065. I don't think it has shipped yet.",
          "Thanks so much, Jennifer",
        ],
      },
    ],
  },
  {
    id: "MW-2286",
    subject: "Which seed pods for a north-facing kitchen?",
    customerId: "c08",
    channel: "Chat",
    status: "pending",
    priority: "low",
    assignee: "carmela",
    labels: ["Seed pods"],
    unread: false,
    entries: [
      {
        type: "message",
        id: "m1",
        author: "customer",
        at: "2026-11-26T13:40",
        body: [
          "My kitchen faces north and gets almost no sun in winter. Will the herb pods still grow under the Pod 2 light alone, or should I start with something else?",
        ],
      },
      {
        type: "message",
        id: "m2",
        author: "carmela",
        at: "2026-11-26T14:02",
        body: [
          "Hi Artie, good question. The Pod 2 light is all the plants need, so the window doesn't matter. Basil, mint and chives are the easiest start: leave the light on the Herbs schedule, 16 hours a day, and you should see sprouts within a week.",
          "Let me know how they get on!",
        ],
      },
    ],
  },
  {
    id: "MW-2289",
    subject: "VAT invoice for our café order",
    customerId: "c05",
    orderId: "#10478",
    channel: "Email",
    status: "solved",
    priority: "normal",
    assignee: "adriana",
    labels: ["Billing", "Wholesale"],
    unread: false,
    entries: [
      {
        type: "message",
        id: "m1",
        author: "customer",
        at: "2026-11-28T09:10",
        body: [
          "Buongiorno! We ordered two Pod Max for our café in Bologna. Could you send an invoice with our VAT number, IT04718290378, for our accountant?",
        ],
      },
      {
        type: "message",
        id: "m2",
        author: "adriana",
        at: "2026-11-28T11:45",
        body: [
          "Buongiorno Rosalie, here's the invoice for order #10478 with your VAT number on it. Enjoy the Pods, and do send us a photo of them in the café!",
        ],
        attachments: [{ name: "invoice-10478.pdf", size: 184_000 }],
      },
      {
        type: "message",
        id: "m3",
        author: "customer",
        at: "2026-11-28T12:02",
        body: ["Perfetto, grazie mille!"],
      },
      { type: "event", id: "e1", at: "2026-11-28T12:10", text: "Adriana La Cerva set status to Solved" },
    ],
  },
  {
    id: "MW-2288",
    subject: "Wall Mount Kit missing two screws",
    customerId: "c06",
    orderId: "#10477",
    channel: "Email",
    status: "solved",
    priority: "low",
    assignee: "carmela",
    labels: ["Accessories"],
    unread: false,
    entries: [
      {
        type: "message",
        id: "m1",
        author: "customer",
        at: "2026-11-27T19:55",
        body: [
          "The Wall Mount Kit came with only two of the four wall screws. I've got the bracket and the plugs, just not enough screws.",
        ],
      },
      {
        type: "message",
        id: "m2",
        author: "carmela",
        at: "2026-11-28T08:30",
        body: [
          "Sorry about that, Tony. A pack of screws goes in the post today and should be with you by Wednesday. They're standard 5 × 50 mm wood screws, if you'd rather not wait.",
        ],
      },
      { type: "event", id: "e1", at: "2026-11-28T08:31", text: "Carmela Soprano set status to Solved" },
    ],
  },
  {
    id: "MW-2293",
    subject: "Please cancel order #10479",
    customerId: "c04",
    orderId: "#10479",
    channel: "Email",
    status: "solved",
    priority: "normal",
    assignee: "adriana",
    labels: ["Refund", "Pod 2"],
    unread: false,
    entries: [
      {
        type: "message",
        id: "m1",
        author: "customer",
        at: "2026-11-29T10:12",
        body: [
          "Hello, I ordered two Pod 2 gardens this morning as a gift, but my sister has already bought them one. Could you cancel order #10479 and refund me?",
        ],
      },
      {
        type: "message",
        id: "m2",
        author: "adriana",
        at: "2026-11-30T09:05",
        body: [
          "Hi Bobby, the parcel had already left our warehouse, so I've asked the carrier to bring it back to us and refunded the full $378 to your card today. Banks usually take three to five working days to show it.",
        ],
      },
      { type: "event", id: "e1", at: "2026-11-30T09:06", text: "Adriana La Cerva set status to Solved" },
    ],
  },
];

/** Canned answers the composer can drop in, the way every helpdesk keeps them. */
export const SAVED_REPLIES: { id: string; label: string; text: string }[] = [
  {
    id: "light-reset",
    label: "Light reset steps",
    text: "Could you try a light reset? Hold the light button on the arm for ten seconds, until the ring blinks twice, then let go.",
  },
  {
    id: "replacement-arm",
    label: "Replacement arm on its way",
    text: "Thanks for checking. Your Pod is from a batch with a known light arm fault, so I've sent a replacement arm by express post. It clips on in about two minutes, and there's no need to send the old one back.",
  },
  {
    id: "android-pairing",
    label: "Android pairing help",
    text: "On Android, the app needs the Nearby devices permission to find the sensor. Open Settings, then Apps, Mossway, Permissions, and allow Nearby devices.",
  },
  {
    id: "sensor-settling",
    label: "Soil Sensor first-day readings",
    text: "That's normal for the first day. The sensor calibrates to your soil over its first 24 hours, so readings settle by tomorrow morning.",
  },
];
