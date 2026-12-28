export type PackageType = "One Time" | "Recurring";

export interface SubscriptionPackage {
  id: number;
  displayName: string;
  description: string;
  image: string;
  subTotal: number | string;
  packageType?: PackageType;
  quarterlyPrice?: number | string | null;
  halfYearPrice?: number | string | null;
  annualPrice?: number | string | null;
}

export type PlanId = "12M" | "6M" | "3M" | "TRIAL";

export interface SubscriptionPlan {
  id: PlanId;
  label: string;
  subLabel: string; 
  months: number; 
  deliveries: number; 
  pricePerDelivery: number;
  freeDelivery: boolean;
  badge?: { text: string; tone: "orange" | "green" };
  isTrial: boolean;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export const getSubscriptionPlans = (pkg: SubscriptionPackage): SubscriptionPlan[] => {
  const base = Number(pkg.subTotal) || 0;
  const planPrice: Record<Exclude<PlanId, "TRIAL">, number> = {
    "12M": round2(Number(pkg.annualPrice) || 0),
    "6M": round2(Number(pkg.halfYearPrice) || 0),
    "3M": round2(Number(pkg.quarterlyPrice) || 0),
  };
  const priceFor = (id: Exclude<PlanId, "TRIAL">) => planPrice[id];

  const plans: SubscriptionPlan[] = [
    {
      id: "12M",
      label: "12 Months",
      subLabel: "Subscription",
      months: 12,
      deliveries: 52,
      pricePerDelivery: priceFor("12M"),
      freeDelivery: true,
      badge: { text: "Great Value", tone: "orange" },
      isTrial: false,
    },
    {
      id: "6M",
      label: "6 Months",
      subLabel: "Subscription",
      months: 6,
      deliveries: 26,
      pricePerDelivery: priceFor("6M"),
      freeDelivery: true,
      badge: { text: "Most Popular", tone: "green" },
      isTrial: false,
    },
    {
      id: "3M",
      label: "3 Months",
      subLabel: "Subscription",
      months: 3,
      deliveries: 12,
      pricePerDelivery: priceFor("3M"),
      freeDelivery: true,
      isTrial: false,
    },
    {
      id: "TRIAL",
      label: "Trial Pack",
      subLabel: "Single Order",
      months: 0,
      deliveries: 1,
      pricePerDelivery: round2(base),
      freeDelivery: false,
      isTrial: true,
    },
  ];
  return plans.filter((plan) => plan.isTrial || plan.pricePerDelivery > 0);
};

export const SUBSCRIPTION_SELECTION_KEY = "packageSubscriptionSelection";
export const PACKAGE_SUBSCRIPTION_ROUTE = "/package-subscription";

export interface SubscriptionAddonItem {
  productTypeId?: number;
  displayName: string;
  quantity: number;
  marketplaceItems?: { id: number; name: string; quantity?: number; isEnable?: number }[];
}

export interface RawSubscriptionAddon {
  id: number;
  displayName: string;
  image: string;
  description?: string | null;
  quarterlyPrice: number;
  halfYearPrice: number;
  annualPrice: number;
  savings: number;
  items: SubscriptionAddonItem[];
}

export interface SubscriptionAddon {
  id: number;
  displayName: string;
  image: string;
  description?: string | null;
  pricePerDelivery: number;
  savings: number;
  items: SubscriptionAddonItem[];
}

export interface SubscriptionSelection {
  package: SubscriptionPackage;
  plan: SubscriptionPlan;
  addons?: SubscriptionAddon[];
}

const PLAN_PRICE_KEY: Record<Exclude<PlanId, "TRIAL">, "annualPrice" | "halfYearPrice" | "quarterlyPrice"> = {
  "12M": "annualPrice",
  "6M": "halfYearPrice",
  "3M": "quarterlyPrice",
};

export const priceAddonsForPlan = (addons: RawSubscriptionAddon[], plan: SubscriptionPlan): SubscriptionAddon[] => {
  if (plan.isTrial) return [];
  const key = PLAN_PRICE_KEY[plan.id as Exclude<PlanId, "TRIAL">];
  return addons
    .map((a) => ({
      id: a.id,
      displayName: a.displayName,
      image: a.image,
      description: a.description,
      pricePerDelivery: round2(Number(a[key]) || 0),
      savings: Math.max(round2(Number(a.savings) || 0), 0),
      items: a.items || [],
    }))
    .filter((a) => a.pricePerDelivery > 0);
};

export interface SelectionTotals {
  deliveries: number;
  mainPerDelivery: number;
  addonPerDelivery: number;
  perDelivery: number;
  mainTotal: number;
  addonTotal: number;
  grandTotal: number;
  savings: number;
  itemCount: number;
}

export const getSelectionTotals = (selection: SubscriptionSelection): SelectionTotals => {
  const addons = selection.addons ?? [];
  const deliveries = selection.plan.deliveries;
  const mainPerDelivery = selection.plan.pricePerDelivery;
  const addonPerDelivery = round2(addons.reduce((sum, a) => sum + a.pricePerDelivery, 0));
  const mainTotal = round2(mainPerDelivery * deliveries);
  const addonTotal = round2(addonPerDelivery * deliveries);
  return {
    deliveries,
    mainPerDelivery,
    addonPerDelivery,
    perDelivery: round2(mainPerDelivery + addonPerDelivery),
    mainTotal,
    addonTotal,
    grandTotal: round2(mainTotal + addonTotal),
    savings: round2(addons.reduce((sum, a) => sum + (a.savings > 0 ? a.savings : 0), 0)),
    itemCount: 1 + addons.length,
  };
};

export const saveSubscriptionSelection = (selection: SubscriptionSelection): void => {
  try {
    sessionStorage.setItem(SUBSCRIPTION_SELECTION_KEY, JSON.stringify(selection));
  } catch {
    // storage unavailable: the subscription page will send the user back home
  }
};

export const readSubscriptionSelection = (): SubscriptionSelection | null => {
  try {
    const raw = sessionStorage.getItem(SUBSCRIPTION_SELECTION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SubscriptionSelection;
    if (!parsed?.package?.id || !parsed?.plan?.id) return null;
    const plan = getSubscriptionPlans(parsed.package).find((p) => p.id === parsed.plan.id);
    if (!plan) return null;
    const addons = Array.isArray(parsed.addons) && !plan.isTrial ? parsed.addons : [];
    return { package: parsed.package, plan, addons };
  } catch {
    return null;
  }
};

export const clearSubscriptionSelection = (): void => {
  try {
    sessionStorage.removeItem(SUBSCRIPTION_SELECTION_KEY);
  } catch {
    // ignore
  }
};

export interface SubscriptionDeliveryAddress {
  source: "saved" | "recent" | "new";
  addressKey?: string | null;
  saveAs: string;
  title: string;
  fullName: string;
  phoneCode1: string;
  phone1: string;
  buildingType: "Apartment" | "House";
  buildingNo: string;
  buildingName: string;
  houseNo: string;
  street: string;
  city: string;
  latitude: number | null;
  longitude: number | null;
}

export interface SubscriptionCheckoutData {
  address: SubscriptionDeliveryAddress;
  scheduleType: "Once a week";
  preferredDay: string;
  timeSlot: string;
  orderDates: string[];
  deliveries: number;
  pricePerDelivery: number;
  packageTotal: number;
  deliveryFee: number;
  grandTotal: number;
}

const SUBSCRIPTION_CHECKOUT_KEY = "packageSubscriptionCheckout";

export const saveSubscriptionCheckoutData = (data: SubscriptionCheckoutData): void => {
  try {
    sessionStorage.setItem(SUBSCRIPTION_CHECKOUT_KEY, JSON.stringify(data));
  } catch {
    // ignore
  }
};

export const readSubscriptionCheckoutData = (): SubscriptionCheckoutData | null => {
  try {
    const raw = sessionStorage.getItem(SUBSCRIPTION_CHECKOUT_KEY);
    return raw ? (JSON.parse(raw) as SubscriptionCheckoutData) : null;
  } catch {
    return null;
  }
};

export const clearSubscriptionCheckoutData = (): void => {
  try {
    sessionStorage.removeItem(SUBSCRIPTION_CHECKOUT_KEY);
  } catch {
    // ignore
  }
};

export const formatPrice = (price: number | string): string => {
  const fixed = Number(price || 0).toFixed(2);
  const [intPart, decPart] = fixed.split(".");
  return `${intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${decPart}`;
};

export const toDateStr = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
