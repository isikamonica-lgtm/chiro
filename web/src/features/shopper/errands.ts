import { bookingTimeWindows, kenyaNow } from "./bookings";

export const errandTypes = [
  {
    id: "shopping",
    title: "Shopping from a list",
    description:
      "Let someone pick up groceries, water or everyday supplies from nearby shops.",
    example:
      "Buy the items on my list from a shop in my neighbourhood and bring them to my home.",
    pickupRequired: false,
  },
  {
    id: "parcel",
    title: "Parcel pickup & drop-off",
    description:
      "Get help collecting a parcel and taking it to an agreed local destination.",
    example:
      "Collect a small parcel from the collection point and bring it to my address.",
    pickupRequired: true,
  },
  {
    id: "laundry",
    title: "Laundry drop-off & collection",
    description:
      "Have laundry taken to your chosen cleaner, or collect it when it is ready.",
    example:
      "Collect my ready laundry from the cleaner and deliver it to my home.",
    pickupRequired: true,
  },
  {
    id: "documents",
    title: "Document delivery",
    description:
      "Arrange a local handover of documents between two agreed locations.",
    example:
      "Collect an envelope from my office and deliver it to the named recipient.",
    pickupRequired: true,
  },
  {
    id: "collection",
    title: "Local collections",
    description:
      "Collect an item you have already arranged with a shop or another person.",
    example:
      "Pick up my prepaid order from the shop and bring it to my address.",
    pickupRequired: true,
  },
  {
    id: "other",
    title: "Another local errand",
    description:
      "Describe a different everyday task and explain where you need help.",
    example:
      "Describe the task, what needs to be handled and the location where you need help.",
    pickupRequired: false,
  },
] as const;

export type ErrandType = (typeof errandTypes)[number];
export type ErrandRequest = {
  type: string;
  description: string;
  pickup: string;
  destination: string;
  timing: "flexible" | "scheduled";
  date: string;
  timeWindow: string;
  budget: string;
  contactName: string;
  phone: string;
};
export const findErrandType = (id: string | null) =>
  errandTypes.find((type) => type.id === id);

export function validateErrandRequest(request: ErrandRequest) {
  const type = findErrandType(request.type);
  if (!type) return "Choose the kind of errand you need help with.";
  if (
    request.description.trim().length < 20 ||
    request.description.length > 2000
  )
    return "Describe the errand in 20–2,000 characters.";
  if (type.pickupRequired && !request.pickup.trim())
    return "Add the collection location for this errand.";
  if (!request.destination.trim())
    return "Add the destination or location where you need help.";
  if (request.pickup.length > 500 || request.destination.length > 500)
    return "Keep each location within 500 characters.";
  if (!request.contactName.trim() || request.contactName.length > 100)
    return "Enter a contact name of up to 100 characters.";
  if (!/^[+]?[0-9 ()-]{7,19}$/.test(request.phone.trim()))
    return "Enter a valid contact phone number.";
  if (
    request.budget &&
    (!/^\d+(\.\d{1,2})?$/.test(request.budget) ||
      Number(request.budget) <= 0 ||
      !Number.isSafeInteger(Math.round(Number(request.budget) * 100)))
  )
    return "Enter a valid positive budget with up to two decimal places, or leave it blank.";
  if (request.timing !== "flexible" && request.timing !== "scheduled")
    return "Choose flexible timing or a preferred date.";
  if (request.timing === "scheduled") {
    const now = kenyaNow();
    const date = new Date(request.date + "T12:00:00+03:00");
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(request.date) ||
      !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== request.date ||
      request.date < now.date
    )
      return "Choose today or a future date.";
    const window = bookingTimeWindows.find(
      (entry) => entry.value === request.timeWindow,
    );
    if (
      !window ||
      (request.date === now.date && window.endMinute <= now.minute)
    )
      return "Choose a time window that has not ended.";
  }
  return "";
}
