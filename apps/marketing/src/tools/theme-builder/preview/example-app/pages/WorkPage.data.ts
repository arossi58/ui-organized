/**
 * mossway.co/work: gardens Mossway has built with other people. The places
 * and the people are made up, like the rest of Mossway's world; the photos
 * are the app's own (`photos.ts`).
 */
import {
  BLOG_PHOTOS,
  LANDING_PHOTOS,
  LIFESTYLE_PHOTOS,
  PRODUCT_PHOTOS,
  type Photo,
} from "../photos";

export const WORK_CATEGORIES = [
  { id: "kitchens", label: "Restaurants and hotels" },
  { id: "schools", label: "Schools and libraries" },
  { id: "workplaces", label: "Workplaces" },
  { id: "homes", label: "Homes" },
] as const;

export type WorkCategory = (typeof WORK_CATEGORIES)[number]["id"];

export interface CaseStudy {
  id: string;
  title: string;
  /** A sentence for the card and under the case study's title. */
  summary: string;
  client: string;
  location: string;
  /** When the gardens went in, as it is shown. */
  installed: string;
  /** What was installed, such as "12 Pod Max". */
  gardens: string;
  /** What comes off them, such as "1.4 kg of herbs a week". */
  harvest: string;
  categories: WorkCategory[];
  tags: string[];
  photo: Photo;
  /** The case study: what was asked, what was built, and how it went. */
  brief: string;
  built: string;
  result: string;
  /** Something the client said, and who said it. */
  quote: { text: string; by: string };
}

export const CASE_STUDIES: CaseStudy[] = [
  {
    id: "fennel-and-rye",
    title: "A herb wall for forty covers a night",
    summary:
      "Twelve gardens on the wall of an open kitchen, so the garnish is cut to order in front of the table that ordered it.",
    client: "Fennel and Rye",
    location: "Leeds, UK",
    installed: "March 2026",
    gardens: "12 Pod Max",
    harvest: "1.4 kg of herbs a week",
    categories: ["kitchens"],
    tags: ["Wall kit", "Pod Max"],
    photo: PRODUCT_PHOTOS["wall-kit"]!,
    brief:
      "Fennel and Rye were spending more on cut herbs than on olive oil, and binning a third of them. The chef wanted basil, chervil and lovage within reach of the pass, and wanted diners to see where they came from.",
    built:
      "Twelve Pod Max gardens on a wall kit behind the pass, on one schedule that dims the light during service so it doesn't wash out the room. The tanks are plumbed to a single top-up point the kitchen porter fills on a Monday.",
    result:
      "The herb order went from five deliveries a week to one. Waste is down to the stalks, and those go in the stock.",
    quote: {
      text: "People ask about the wall before they ask about the menu. Then they order whatever is growing on it.",
      by: "Head chef, Fennel and Rye",
    },
  },
  {
    id: "harbour-lane",
    title: "Thirty classrooms, one harvest festival",
    summary:
      "A garden on every windowsill of a primary school, and a term of science lessons that ended in soup.",
    client: "Harbour Lane Primary School",
    location: "Hull, UK",
    installed: "September 2025",
    gardens: "30 Pod 2",
    harvest: "One very large pot of soup",
    categories: ["schools"],
    tags: ["Pod 2", "Education"],
    photo: LIFESTYLE_PHOTOS[0]!,
    brief:
      "The school's growing beds are under snow or under footballs for most of the school year. The science lead wanted every class to see a plant through from seed to plate inside one term.",
    built:
      "One Pod 2 for each classroom, with a class account in the app so the readings go on the whiteboard. We wrote six lesson plans with the staff, from germination to photosynthesis to knife skills.",
    result:
      "Every class harvested inside nine weeks. Attendance at the harvest festival doubled, and the caretaker now grows chili in the boiler room.",
    quote: {
      text: "Year three can tell you what a photoperiod is. I could not have told you that in September.",
      by: "Science lead, Harbour Lane Primary School",
    },
  },
  {
    id: "northlight",
    title: "Lunch that grows beside the coffee machine",
    summary:
      "A shared salad bar for a studio of sixty, tended by nobody in particular and eaten by everyone.",
    client: "Northlight Studios",
    location: "Manchester, UK",
    installed: "January 2026",
    gardens: "8 Pod Max, 4 Light Bars",
    harvest: "About 40 salads a week",
    categories: ["workplaces"],
    tags: ["Pod Max", "Light Bar"],
    photo: PRODUCT_PHOTOS["light-bar"]!,
    brief:
      "Northlight's kitchen had no window and a plant graveyard. They wanted something green that survived a studio where nobody's job is watering.",
    built:
      "Eight gardens on a counter under four Light Bars, planted on a stagger so something is always ready. The tank alerts go to a shared channel instead of one person's phone.",
    result:
      "Nothing has died. The Friday lunch order is down by a third, and the rocket has its own fan account on the studio chat.",
    quote: {
      text: "It is the only thing in the building that everyone looks after and nobody was asked to.",
      by: "Studio manager, Northlight Studios",
    },
  },
  {
    id: "ember-and-oak",
    title: "Chili on the pass",
    summary:
      "Four varieties of chili for a wood-fire kitchen that used to fly its Scotch bonnets in.",
    client: "Ember and Oak",
    location: "Bristol, UK",
    installed: "June 2026",
    gardens: "6 Pod Max",
    harvest: "300 chilis a month",
    categories: ["kitchens"],
    tags: ["Pod Max", "Chili pods"],
    photo: PRODUCT_PHOTOS["chili-pack"]!,
    brief:
      "Ember and Oak build their menu on heat, and their chilis were arriving by air, a week old. They asked whether a Pod could fruit a Scotch bonnet indoors in an English winter.",
    built:
      "Six Pod Max gardens on the sixteen-hour chili schedule, set back from the ovens where the air is warm but not dry. We swapped two pods for Padróns so there is something to pick while the hot ones ripen.",
    result:
      "The first bonnets came in week fourteen, and the kitchen has not ordered one since. The Padróns became a bar snack.",
    quote: {
      text: "A chili that was on the plant an hour ago is a different ingredient. We rewrote two dishes around it.",
      by: "Chef and owner, Ember and Oak",
    },
  },
  {
    id: "quill-street",
    title: "A teaching garden that fits on a trolley",
    summary:
      "Three gardens on wheels that travel between a library's branches with a box of seeds to lend.",
    client: "Quill Street Library",
    location: "Sheffield, UK",
    installed: "April 2026",
    gardens: "3 Pod 2",
    harvest: "180 seed pods lent",
    categories: ["schools"],
    tags: ["Pod 2", "Community"],
    photo: BLOG_PHOTOS.windowsill,
    brief:
      "The library runs a seed-lending shelf and wanted people to see what the seeds become. It has five branches and no garden at any of them.",
    built:
      "Three Pod 2 gardens on a book trolley with a battery that lasts a working day, so the display moves branch to branch each month. Borrowers take a pod home and bring back a photo.",
    result:
      "The seed shelf has lent more this year than in the four before it, and two branches have asked for a trolley of their own.",
    quote: {
      text: "It gets wheeled into story time. The basil has heard a great many picture books.",
      by: "Branch librarian, Quill Street Library",
    },
  },
  {
    id: "tidewater",
    title: "Mint tea for a hundred rooms",
    summary:
      "A hotel that grows the mint for its room service on the breakfast counter guests walk past.",
    client: "The Tidewater Hotel",
    location: "Whitby, UK",
    installed: "May 2026",
    gardens: "10 Pod Max",
    harvest: "900 cups of tea a month",
    categories: ["kitchens", "workplaces"],
    tags: ["Pod Max", "Wall kit"],
    photo: LIFESTYLE_PHOTOS[2]!,
    brief:
      "The Tidewater serves fresh mint tea to every room and was throwing away more mint than it poured. The manager wanted the tea to start somewhere a guest could see.",
    built:
      "Ten gardens along the breakfast counter, mint in the end pods so its roots stay out of everything else, with lemon balm and chamomile between. Housekeeping cuts to order from a list the app prints at six.",
    result:
      "Mint waste is close to nothing. The tea is the most photographed thing in the hotel after the harbour.",
    quote: {
      text: "Guests pick their own sprig now. I did not plan that, and I would not stop it.",
      by: "General manager, The Tidewater Hotel",
    },
  },
  {
    id: "flat-nine",
    title: "Salad all year in a flat with no balcony",
    summary:
      "One counter, one north-facing window and a family of four who wanted to stop buying bagged leaves.",
    client: "A family in Flat 9",
    location: "Glasgow, UK",
    installed: "November 2025",
    gardens: "1 Pod Max, 1 Soil Sensor",
    harvest: "Three bowls a week",
    categories: ["homes"],
    tags: ["Pod Max", "Soil Sensor"],
    photo: LIFESTYLE_PHOTOS[1]!,
    brief:
      "A ground-floor flat that gets about an hour of direct sun in December. The family had tried a windowsill trough twice and grown mostly disappointment.",
    built:
      "One Pod Max on the counter, planted with butterhead, rocket and mizuna a week apart, and a Soil Sensor in the one houseplant that had survived, so the children could compare the two.",
    result:
      "A year on, the garden has not been empty for a single week. The houseplant is also still alive, which is a first.",
    quote: {
      text: "The kids eat salad they have grown and would not touch the same leaves from a bag.",
      by: "The family in Flat 9",
    },
  },
  {
    id: "saltbox",
    title: "Basil for the test kitchen",
    summary:
      "A bakery's development kitchen with a herb for every focaccia it has not invented yet.",
    client: "Saltbox Bakery",
    location: "York, UK",
    installed: "August 2026",
    gardens: "4 Pod 2",
    harvest: "A tray of focaccia a day",
    categories: ["kitchens", "workplaces"],
    tags: ["Pod 2", "Herb pods"],
    photo: LANDING_PHOTOS.harvest,
    brief:
      "Saltbox develop a new loaf every month and wanted to try herbs their supplier does not carry, a handful at a time, without ordering a crate.",
    built:
      "Four Pod 2 gardens in the test kitchen with a rolling set of twelve varieties. When a herb makes it onto the menu, it moves to the supplier and its pod goes to the next experiment.",
    result:
      "Three of this year's loaves started in a pod. The Thai basil and chili focaccia sells out by ten.",
    quote: {
      text: "It lets us be wrong cheaply. Most ideas are bad, and now a bad one costs us a seed pod.",
      by: "Head baker, Saltbox Bakery",
    },
  },
];
