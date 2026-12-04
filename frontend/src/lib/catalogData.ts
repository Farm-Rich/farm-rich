import type {
  AddonFrequency,
  FulfilmentStatus,
  PaymentGateway,
  PlanType,
  StockStatus,
  SubstitutionPreference,
} from "./validators";

export interface CuratedBox {
  id: string;
  code: string;
  category: "Curated Boxes";
  name: string;
  badge: string | null;
  badgeStyle: "turmeric" | "emerald" | null;
  weeklyPriceKobo: number;
  monthlyPriceKobo: number;
  imageUrl: string;
  galleryImages?: string[];
  fallbackImageUrl: string;
  description: string;
  contents: string[];
}

export interface IndividualProduceItem {
  id: string;
  name: string;
  unitLabel: string;
  category:
    | "Prep Veggies"
    | "Fresh Fruits"
    | "Stew & Soup Bases"
    | "Nuts, Seeds & Spices";
  priceKobo: number;
  stockStatus: StockStatus;
  statusLabel: string;
  imageUrl: string;
  galleryImages?: string[];
  fallbackImageUrl: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  tierName: string;
  deliveryFeeKobo: number;
  isActive: boolean;
}

export interface DeliverySlot {
  id: string;
  dayOfWeek: "SATURDAY" | "WEDNESDAY";
  dayLabel: string;
  timeWindow: string;
  slotsLeft: number;
  maxCapacity: number;
  status: "open" | "full";
  note: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  email: string;
  zoneId: string;
  streetAddress: string;
  landmark: string;
  gatePassNote: string;
  produceHandlingNote: string;
  isDefault: boolean;
}

export interface OrderItemSnapshot {
  id: string;
  productId: string;
  productNameSnapshot: string;
  lockedUnitPriceKobo: number;
  quantity: number;
  addonFrequency: AddonFrequency;
  isAddon: boolean;
  type: "box" | "item";
  contents?: string[];
  addons?: { name: string; unitPriceKobo: number }[];
}

export interface FulfilmentInstance {
  id: string;
  weekNumber: number;
  scheduledDateLabel: string;
  scheduledIsoDate: string;
  slotId: string;
  slotLabel: string;
  zoneName: string;
  streetAddress: string;
  cutoffTimestamp: string;
  status: FulfilmentStatus;
  riderName?: string;
}

export interface CustomerOrder {
  id: string;
  orderRef: string;
  gateway: PaymentGateway;
  gatewayRef: string;
  planType: PlanType;
  status: "PENDING_PAYMENT" | "PAID" | "CANCELLED" | "REFUNDED";
  zoneId: string;
  zoneName: string;
  slotId: string;
  slotLabel: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone: string;
  isGift: boolean;
  recipientName?: string;
  recipientPhone?: string;
  giftNote?: string;
  streetAddress: string;
  landmark: string;
  gatePassNote?: string;
  produceHandlingNote?: string;
  substitutionPreference: SubstitutionPreference;
  subtotalKobo: number;
  discountKobo: number;
  deliveryFeeKobo: number;
  totalPaidKobo: number;
  createdAt: string;
  items: OrderItemSnapshot[];
  fulfilmentInstances: FulfilmentInstance[];
}

export interface FaqItem {
  q: string;
  a: string;
}

export const CATALOGUE_CATEGORIES = [
  "All Items",
  "Curated Boxes",
  "Prep Veggies",
  "Fresh Fruits",
  "Stew & Soup Bases",
  "Nuts, Seeds & Spices",
] as const;

export type CatalogueCategory = (typeof CATALOGUE_CATEGORIES)[number];

export const CURATED_BOXES: CuratedBox[] = [
  {
    id: "box-1",
    code: "FM1",
    category: "Curated Boxes",
    name: "Nigerian Leafy Greens & Soup Bundle (FM1)",
    badge: null,
    badgeStyle: null,
    weeklyPriceKobo: 1450000,
    monthlyPriceKobo: 5336000,
    imageUrl:
      "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=900&q=85",
    fallbackImageUrl:
      "https://placehold.co/800x600/123524/FAF9F5?text=Leafy+Greens+Bundle+FM1",
    description:
      "Freshly harvested indigenous Nigerian leafy greens for rich traditional soups and healthy family meals.",
    contents: [
      "Ugu (Fluted Pumpkin Leaves) - 2 Large Bunches",
      "Waterleaf - 2 Crisp Bunches",
      "Efo Tete (Green Amaranth) - 2 Bunches",
      "Afang (Okazi Leaves) - 1 Sliced Bundle",
      "Scent Leaf (Nchuanwu) - 1 Aromatic Bunch",
      "Bitter Leaf (Washed & Squeezed) - 1 Family Pack",
    ],
  },
  {
    id: "box-2",
    code: "FM2",
    category: "Curated Boxes",
    name: "Fresh Salad, Stew & Stir-Fry Box (FM2)",
    badge: "Most Popular",
    badgeStyle: "turmeric",
    weeklyPriceKobo: 1800000,
    monthlyPriceKobo: 6624000,
    imageUrl:
      "https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=900&q=85",
    fallbackImageUrl:
      "https://placehold.co/800x600/1F5E3B/FAF9F5?text=Salad+Stew+%26+Stir-Fry+FM2",
    description:
      "Everyday Abuja kitchen staples: crunchy salad vegetables, vibrant bell peppers, and ripe stew tomatoes.",
    contents: [
      "English Cucumber - 3 Large",
      "Bell Peppers (Red, Yellow & Green) - 1.5kg Mix",
      "Crunchy Carrots - 1.5kg",
      "Fresh Beetroot - 500g",
      "Plum Tomatoes - 3kg Basket",
      "Spring Onions & Red Onions - 1.5kg",
    ],
  },
  {
    id: "box-3",
    code: "FM3",
    category: "Curated Boxes",
    name: "Ready-to-Cook Prep Veggies & Fruit Combo",
    badge: "Busy Household Favorite",
    badgeStyle: "emerald",
    weeklyPriceKobo: 2250000,
    monthlyPriceKobo: 8280000,
    imageUrl:
      "https://images.unsplash.com/photo-1610832958506-aa56368176cf?auto=format&fit=crop&w=900&q=85",
    fallbackImageUrl:
      "https://placehold.co/800x600/123524/FAF9F5?text=Prep+Veggies+%26+Fruit+Combo",
    description:
      "Hygienically washed, chopped, and sealed soup greens paired with sweet ripe Nigerian fruits.",
    contents: [
      "Washed & Chopped Ugu - 2 Sealed Packs (500g each)",
      "Shredded Waterleaf - 2 Sealed Packs (500g each)",
      "Cut Okro (Freshly Sliced) - 1 Family Pack (500g)",
      "Diced Carrots & Stir-Fry Mix - 1 Sealed Pack",
      "Sweet Ripe Pineapple - 2 Whole",
      "Ripe Bananas - 1 Large Bunch",
    ],
  },
  {
    id: "box-4",
    code: "FM4",
    category: "Curated Boxes",
    name: "One-Soup Wonder & Kitchen Essentials Box",
    badge: null,
    badgeStyle: null,
    weeklyPriceKobo: 2600000,
    monthlyPriceKobo: 9568000,
    imageUrl:
      "https://images.unsplash.com/photo-1596040033229-a9821ebd058d?auto=format&fit=crop&w=900&q=85",
    fallbackImageUrl:
      "https://placehold.co/800x600/1F5E3B/FAF9F5?text=One-Soup+Wonder+Essentials",
    description:
      "Complete dry pantry and protein soup pack so you can cook rich Nigerian soups without market stress.",
    contents: [
      "Melon Seeds (Egusi - Ground) - 1kg Pack",
      "Ogbono Seeds (Cleaned) - 500g Pack",
      "Dry Smoked Catfish - 4 Medium Pieces",
      "Ground Crayfish (Grade A) - 500g Pack",
      "Pure Red Palm Oil - 1 Litre Sealed Bottle",
      "Yam Flour (Elubo) - 2kg Pack",
    ],
  },
];

export const INDIVIDUAL_ITEMS: IndividualProduceItem[] = [
  {
    id: "prod-ugu",
    name: "Washed & Chopped Ugu Pack",
    unitLabel: "500g Sealed Pack",
    category: "Prep Veggies",
    priceKobo: 350000,
    stockStatus: "IN_STOCK",
    statusLabel: "In Stock for Sat Cycle",
    imageUrl:
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=700&q=85",
    fallbackImageUrl:
      "https://placehold.co/600x450/EEF4F0/123524?text=Chopped+Ugu+500g",
  },
  {
    id: "prod-pineapple",
    name: "Sweet Pineapple & Banana Pack",
    unitLabel: "2kg Combo Pack",
    category: "Fresh Fruits",
    priceKobo: 480000,
    stockStatus: "IN_STOCK",
    statusLabel: "In Stock for Sat Cycle",
    imageUrl:
      "https://images.unsplash.com/photo-1550258987-190a2d41a8ba?auto=format&fit=crop&w=700&q=85",
    fallbackImageUrl:
      "https://placehold.co/600x450/EEF4F0/123524?text=Pineapple+%26+Banana+2kg",
  },
  {
    id: "prod-stew",
    name: "Tatashe, Atarodo & Onion Stew Base",
    unitLabel: "2.5kg Fresh Basket",
    category: "Stew & Soup Bases",
    priceKobo: 520000,
    stockStatus: "IN_STOCK",
    statusLabel: "In Stock for Sat Cycle",
    imageUrl:
      "https://images.unsplash.com/photo-1588165171080-c89acfa5ee83?auto=format&fit=crop&w=700&q=85",
    fallbackImageUrl:
      "https://placehold.co/600x450/EEF4F0/123524?text=Tatashe+%26+Atarodo+2.5kg",
  },
  {
    id: "prod-egusi",
    name: "Ground Egusi & Crayfish Pack",
    unitLabel: "1kg Pantry Pack",
    category: "Stew & Soup Bases",
    priceKobo: 650000,
    stockStatus: "LIMITED",
    statusLabel: "Limited Harvest",
    imageUrl:
      "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=700&q=85",
    fallbackImageUrl:
      "https://placehold.co/600x450/EEF4F0/123524?text=Ground+Egusi+%26+Crayfish",
  },
  {
    id: "prod-cucumber",
    name: "Fresh Garden Egg & Cucumber Trio",
    unitLabel: "1.5kg Crisp Pack",
    category: "Prep Veggies",
    priceKobo: 320000,
    stockStatus: "IN_STOCK",
    statusLabel: "In Stock for Sat Cycle",
    imageUrl:
      "https://images.unsplash.com/photo-1449300079323-02e209d9d3a6?auto=format&fit=crop&w=700&q=85",
    fallbackImageUrl:
      "https://placehold.co/600x450/EEF4F0/123524?text=Garden+Egg+%26+Cucumber",
  },
  {
    id: "prod-suya",
    name: "Suya Spice (Yaji) & Pepper Soup Blend",
    unitLabel: "300g Twin Jar Pack",
    category: "Nuts, Seeds & Spices",
    priceKobo: 280000,
    stockStatus: "IN_STOCK",
    statusLabel: "In Stock for Sat Cycle",
    imageUrl:
      "https://images.unsplash.com/photo-1532336414038-cf19250c5757?auto=format&fit=crop&w=700&q=85",
    fallbackImageUrl:
      "https://placehold.co/600x450/EEF4F0/123524?text=Suya+Spice+%26+Pepper+Soup",
  },
  {
    id: "prod-tigernut",
    name: "Tiger Nuts, Dates & Groundnut Wellness Pack",
    unitLabel: "1kg Whole Pack",
    category: "Nuts, Seeds & Spices",
    priceKobo: 450000,
    stockStatus: "LIMITED",
    statusLabel: "Limited Harvest",
    imageUrl:
      "https://images.unsplash.com/photo-1508747703725-719777637510?auto=format&fit=crop&w=700&q=85",
    fallbackImageUrl:
      "https://placehold.co/600x450/EEF4F0/123524?text=Tiger+Nuts+%26+Dates+1kg",
  },
  {
    id: "prod-avocado",
    name: "Fresh Avocado & Mango Seasonal Pack",
    unitLabel: "1.5kg Seasonal Box",
    category: "Fresh Fruits",
    priceKobo: 420000,
    stockStatus: "OUT_OF_STOCK",
    statusLabel: "Out of Stock for This Cycle",
    imageUrl:
      "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=700&q=85",
    fallbackImageUrl:
      "https://placehold.co/600x450/EEF4F0/123524?text=Avocado+%26+Mango+Pack",
  },
];

export const ABUJA_ZONES: DeliveryZone[] = [
  {
    id: "maitama",
    name: "Maitama",
    tierName: "Central Abuja Tier",
    deliveryFeeKobo: 150000,
    isActive: true,
  },
  {
    id: "wuse2",
    name: "Wuse II",
    tierName: "Central Abuja Tier",
    deliveryFeeKobo: 150000,
    isActive: true,
  },
  {
    id: "asokoro",
    name: "Asokoro",
    tierName: "Central Abuja Tier",
    deliveryFeeKobo: 150000,
    isActive: true,
  },
  {
    id: "gwarinpa",
    name: "Gwarinpa",
    tierName: "Mainland Metro Tier",
    deliveryFeeKobo: 200000,
    isActive: true,
  },
  {
    id: "jabi",
    name: "Jabi / Utako",
    tierName: "Mainland Metro Tier",
    deliveryFeeKobo: 200000,
    isActive: true,
  },
  {
    id: "lugbe",
    name: "Lugbe / Airport Rd",
    tierName: "Airport Corridor Tier",
    deliveryFeeKobo: 250000,
    isActive: true,
  },
];

export const DELIVERY_SLOTS: DeliverySlot[] = [
  {
    id: "slot-sat-am",
    dayOfWeek: "SATURDAY",
    dayLabel: "This Saturday",
    timeWindow: "8:00 AM - 12:00 PM",
    slotsLeft: 4,
    maxCapacity: 30,
    status: "open",
    note: "Morning Harvest Drop (Most Popular)",
  },
  {
    id: "slot-sat-pm",
    dayOfWeek: "SATURDAY",
    dayLabel: "This Saturday",
    timeWindow: "12:00 PM - 4:00 PM",
    slotsLeft: 0,
    maxCapacity: 25,
    status: "full",
    note: "Capacity Reached for This Cycle",
  },
  {
    id: "slot-wed-am",
    dayOfWeek: "WEDNESDAY",
    dayLabel: "Next Wednesday",
    timeWindow: "9:00 AM - 1:00 PM",
    slotsLeft: 7,
    maxCapacity: 20,
    status: "open",
    note: "Mid-Week Kitchen Restock Drop",
  },
];

export const COVERED_ABUJA_AREAS = [
  "maitama",
  "wuse",
  "wuse 2",
  "wuse ii",
  "gwarinpa",
  "jabi",
  "guzape",
  "lugbe",
  "lokogoma",
  "kubwa",
  "utako",
  "asokoro",
] as const;

export const SUBSTITUTION_PREFERENCES: {
  id: SubstitutionPreference;
  title: string;
  desc: string;
}[] = [
  {
    id: "CALL_APPROVE",
    title: "Call me to approve any seasonal swap",
    desc: "Our Abuja hub calls or emails you before substituting any item that misses our harvest quality check.",
  },
  {
    id: "AUTO_REFUND",
    title: "Auto-refund unavailable item to my payment method",
    desc: "Deliver all available items and automatically refund the locked price of any missing item.",
  },
];

export const FAQS_DATA: FaqItem[] = [
  {
    q: "How does the 4-Week Monthly Subscription work?",
    a: "When you select the 4-Week Monthly Plan and pay upfront, our system automatically creates four separate weekly delivery schedules for you. Your box price is locked across all four deliveries with 8% monthly savings.",
  },
  {
    q: "Can I choose whether my add-ons are delivered once or every week?",
    a: "Yes. When customizing any box on a 4-Week Monthly Plan, you can toggle whether your selected add-ons should be added to Week 1 only (1x cost) or included in all 4 weekly deliveries (4x cost).",
  },
  {
    q: "What happens if a seasonal item in my box is unavailable?",
    a: "We never silently change a confirmed box. Under our 100% Farm-Fresh Guarantee, if an item does not meet our quality check on harvest morning, we contact you for approval on an equal-value substitute or process an instant refund.",
  },
  {
    q: "Which areas in Abuja do you currently deliver to?",
    a: "We deliver across Maitama, Wuse II, Asokoro, Gwarinpa, Jabi, Utako, Guzape, Lugbe, Lokogoma, and Kubwa using capped-capacity delivery windows.",
  },
];
