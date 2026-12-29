import { parseMoneyInput } from "@/lib/formatters/money";
export const steps = [
  "property",
  "uploads",
  "review",
  "receipt",
  "verification",
] as const;
export type Step = (typeof steps)[number];
export const screens: Record<
  Step,
  {
    node: string;
    eyebrow: string;
    title: string;
    description: string;
    action: string;
  }
> = {
  property: {
    node: "51:1785",
    eyebrow: "STEP 1 OF 3 · The property",
    title: "Introduce your property.",
    description: "Only the essentials. Everything optional is under “Add more details”.",
    action: "Continue to photos",
  },
  uploads: {
    node: "51:2380",
    eyebrow: "STEP 2 OF 3 · Photos and proof",
    title: "Show the space. Share the proof.",
    description:
      "Add at least 5 property photos and 1 ownership or authorisation document. Evidence stays private.",
    action: "Continue to submit",
  },
  review: {
    node: "51:2567",
    eyebrow: "STEP 3 OF 3 · You and submit",
    title: "Tell us about you, then submit.",
    description:
      "No account needed. Our team will review the listing and contact you before publication.",
    action: "Submit for review",
  },
  receipt: {
    node: "51:2730",
    eyebrow: "NEXT STEPS",
    title: "Your property is with our team.",
    description:
      "Thanks for sharing it. Your submission is received; it is not yet verified or published.",
    action: "How verification works",
  },
  verification: {
    node: "51:2848",
    eyebrow: "NEXT STEPS",
    title: "Verification, step by step.",
    description:
      "Our team checks the submission, confirms the advertised details with you, and records the result.",
    action: "Back to home",
  },
};
export type Draft = Record<string, string>;
export const emptyDraft: Draft = {
  relationship: "",
  property_type: "apartment",
  intended_use: "residential",
  state: "FCT",
  city: "Abuja",
  area: "",
  listing_type: "rent",
  period: "year",
  negotiable: "no",
  payment_terms: "1 year upfront",
  charge_label: "",
  bedrooms: "",
  bathrooms: "",
  furnishing: "unfurnished",
  availability: "available",
  amenities: "",
};
export const sampleDraft: Draft = {
  ...emptyDraft,
  full_name: "Property owner",
  phone: "+2348012345678",
  email: "owner@example.com",
  relationship: "owner",
  title: "3-bedroom flat, Wuse 2",
  area: "Wuse 2",
  address: "12 Example Street, Wuse 2",
  hint: "Near the neighbourhood centre",
  description:
    "A bright three-bedroom apartment with generous living space in Wuse 2.",
  price: "3,500,000",
  charge_label: "Caution fee",
  charge: "350,000",
  bedrooms: "3",
  bathrooms: "3",
  amenities: "Parking,Generator,Fitted kitchen",
};
export type MediaKind = "photo" | "document" | "video";
export const limits = {
  photo: {
    max: 20,
    bytes: 10 * 1024 * 1024,
    types: ["image/jpeg", "image/png", "image/webp"],
  },
  document: {
    max: 10,
    bytes: 10 * 1024 * 1024,
    types: ["application/pdf", "image/jpeg", "image/png"],
  },
  video: {
    max: 1,
    bytes: 100 * 1024 * 1024,
    types: ["video/mp4", "video/webm"],
  },
};
export function fileProblem(
  kind: MediaKind,
  file: { type: string; size: number },
  count: number,
): string | null {
  const rule = limits[kind];
  if (count >= rule.max)
    return `Maximum ${rule.max} ${kind === "document" ? "evidence documents" : kind === "video" ? "video" : "photos"}.`;
  if (!rule.types.includes(file.type))
    return "This file type is not supported.";
  if (!file.size) return "This file is empty.";
  if (file.size > rule.bytes)
    return `Maximum ${kind === "video" ? 100 : 10} MB per file.`;
  return null;
}
export const defaultPaymentTerms = (d: Draft) =>
  d.listing_type === "sale"
    ? "Outright purchase"
    : d.period === "month"
      ? "Monthly payment"
      : "1 year upfront";
export function suggestedTitle(d: Draft): string {
  if (!d.property_type || !d.area || !d.listing_type) return "";
  const rooms = Number(d.bedrooms);
  const type = d.property_type.replaceAll("_", " ");
  const name =
    rooms > 0 && !["studio", "room"].includes(d.property_type)
      ? `${rooms}-bedroom ${type}`
      : type.charAt(0).toUpperCase() + type.slice(1);
  return `${name} for ${d.listing_type} in ${d.area}`.slice(0, 120);
}
export const listingTitle = (d: Draft) => d.title?.trim() || suggestedTitle(d);
const blank = (d: Draft, key: string) => !(d[key] ?? "").trim();
// Problems with fields inside the collapsed “Add more details” section.
export function optionalProblem(d: Draft): string | null {
  const title = d.title?.trim() ?? "";
  if (title && (title.length < 5 || title.length > 120))
    return "Use 5–120 characters for the listing title, or leave it empty to use the suggested one.";
  if (blank(d, "furnishing") || blank(d, "availability"))
    return "Choose furnishing and availability.";
  try {
    const charge = parseMoneyInput(d.charge ?? "");
    if (!!d.charge_label !== (charge !== null))
      return "Give the additional charge both a label and an amount, or leave both empty.";
  } catch {
    return "Enter a valid naira amount for the additional charge.";
  }
  if (
    ["furnishing", "payment_terms", "charge_label"].some(
      (key) => d[key] === "other" && blank(d, `${key}Other`),
    )
  )
    return "Specify your preference for each Other selection.";
  if (d.amenities?.split(",").includes("other") && blank(d, "amenitiesOther"))
    return "Specify your other amenities.";
  return null;
}
function propertyProblem(d: Draft): string | null {
  if (["listing_type", "property_type"].some((key) => blank(d, key)))
    return "Choose rent or sale and the property type.";
  if (["state", "city", "area"].some((key) => blank(d, key)))
    return "Choose the neighbourhood.";
  if ((d.address ?? "").trim().length < 5)
    return "Enter the exact address. It stays private.";
  try {
    const amount = parseMoneyInput(d.price ?? "");
    if (amount === null || amount < 100000)
      return "Enter a price of at least ₦1,000.";
  } catch {
    return "Enter a valid naira price with up to two decimal places.";
  }
  if (
    [d.bedrooms, d.bathrooms].some(
      (value) => !/^\d+$/.test(value ?? "") || Number(value) > 20,
    )
  )
    return "Choose the number of bedrooms and bathrooms.";
  const description = (d.description ?? "").trim();
  if (description.length < 20 || description.length > 5000)
    return "Describe the property in 20–5,000 characters.";
  return optionalProblem(d);
}
function contactProblem(d: Draft): string | null {
  const name = (d.full_name ?? "").trim();
  if (name.length < 2 || name.length > 150) return "Enter your full name.";
  if (
    !/^(?:\+[1-9]\d{7,14}|0\d{10})$/.test(
      (d.phone ?? "").replace(/[\s()\-]/g, ""),
    )
  )
    return "Enter a phone number like 08012345678 or +2348012345678.";
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))
    return "Check the email address, or leave it empty.";
  if (blank(d, "relationship")) return "Choose your relationship to the property.";
  return null;
}
export function stepProblem(
  step: Step,
  d: Draft,
  photos: number,
  documents: number,
): string | null {
  if (step === "property") return propertyProblem(d);
  if (step === "uploads" && (photos < 5 || documents < 1))
    return "Select at least 5 property photos and 1 ownership or authorisation document.";
  if (step === "review") return contactProblem(d);
  return null;
}
export function displayValue(d: Draft, key: string): string {
  return d[key] === "other"
    ? d[`${key}Other`] || "Not specified"
    : d[key] || "Not specified";
}
