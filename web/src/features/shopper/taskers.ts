import type { ErrandType } from "./errands";

export type TaskerProfile = {
  id: string;
  name: string;
  locality: string;
  introduction: string;
  errandTypes: readonly ErrandType["id"][];
  photoUrl?: string;
};

// Illustrative profiles until a public tasker directory is available.
export const sampleTaskers: readonly TaskerProfile[] = [
  {
    id: "sample-david",
    name: "David Ouma",
    locality: "Milimani",
    introduction: "Help collecting your shopping and bringing parcels home.",
    errandTypes: ["shopping", "parcel"],
  },
  {
    id: "sample-grace",
    name: "Grace Njeri",
    locality: "Section 58",
    introduction: "A hand with document drop-offs and local collections.",
    errandTypes: ["documents", "collection"],
  },
  {
    id: "sample-peter",
    name: "Peter Onyango",
    locality: "Lanet",
    introduction: "Support with getting ready laundry and parcels back home.",
    errandTypes: ["laundry", "parcel"],
  },
  {
    id: "sample-joy",
    name: "Joy Wambui",
    locality: "Milimani",
    introduction: "An extra hand for everyday shopping and agreed pickups.",
    errandTypes: ["shopping", "collection"],
  },
  {
    id: "sample-amina",
    name: "Amina Otieno",
    locality: "Milimani",
    introduction:
      "A helping hand with your shopping list and everyday pickups.",
    errandTypes: ["shopping", "collection"],
  },
  {
    id: "sample-brian",
    name: "Brian Mwangi",
    locality: "Section 58",
    introduction: "Help getting parcels and documents to their next stop.",
    errandTypes: ["parcel", "documents"],
  },
  {
    id: "sample-faith",
    name: "Faith Achieng",
    locality: "Milimani",
    introduction: "Support with laundry collections and trips to local shops.",
    errandTypes: ["laundry", "shopping"],
  },
  {
    id: "sample-kevin",
    name: "Kevin Kamau",
    locality: "Lanet",
    introduction: "An extra hand for collections and local parcel drop-offs.",
    errandTypes: ["collection", "parcel"],
  },
];
