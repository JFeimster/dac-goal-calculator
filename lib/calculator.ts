export type BusinessAge = "<6m" | "6-24m" | "2+";
export type AccountType = "personal" | "business";
export type NsfProfile = "0-5" | "6+";

export interface CalculatorInput {
  desiredMonthlyIncome: number;
  lowestMonthlyRevenue: number;
  commissionTier: number;
  businessAge: BusinessAge;
  accountType: AccountType;
  ficoScore: number;
  nsfProfile: NsfProfile;
  stateCode: string;
}

export interface CurrencyBand {
  low: number;
  high: number;
  label: string;
}

export interface MultipleBand {
  low: number;
  high: number;
  label: string;
}

export interface FundingLane {
  bucket: "giggle" | "bankbreezy";
  product: "giggle" | "corerate" | "flexrate" | "manual-review";
  badge: string;
  heading: string;
  subheading: string;
  summary: string;
  restrictions?: string[];
  metrics: Array<{
    label: string;
    value: string;
  }>;
}

export interface CalculationResult {
  desiredMonthlyIncome: number;
  lowestMonthlyRevenue: number;
  commissionTier: number;
  commissionTierDecimal: number;
  tpbrNeeded: number;
  requiredClients: number;
  requiredOwnerConversations: number;
  roundedClients: number;
  roundedOwnerConversations: number;
  approvalBand: CurrencyBand;
  repaymentBand: MultipleBand;
  repaymentExample: CurrencyBand;
  lane: FundingLane;
}

const MIN_TIER = 10;
const MAX_TIER = 80;
const AVG_BONUS_REVENUE = 4000;
const GIGGLE_BLOCKED_STATES = new Set(["NY", "CA", "OR"]);

export function sanitizeInput(raw: unknown): CalculatorInput {
  const input = (raw ?? {}) as Partial<CalculatorInput>;

  const desiredMonthlyIncome = Number(input.desiredMonthlyIncome ?? 10000);
  const lowestMonthlyRevenue = Number(input.lowestMonthlyRevenue ?? 25000);
  const commissionTier = Number(input.commissionTier ?? 50);
  const ficoScore = Number(input.ficoScore ?? 680);
  const businessAge = normalizeBusinessAge(input.businessAge);
  const accountType = normalizeAccountType(input.accountType);
  const nsfProfile = normalizeNsfProfile(input.nsfProfile);
  const stateCode = String(input.stateCode ?? "DC").toUpperCase();

  if (!Number.isFinite(desiredMonthlyIncome) || desiredMonthlyIncome <= 0) {
    throw new Error("desiredMonthlyIncome must be a positive number.");
  }

  if (!Number.isFinite(lowestMonthlyRevenue) || lowestMonthlyRevenue < 0) {
    throw new Error("lowestMonthlyRevenue must be a non-negative number.");
  }

  if (
    !Number.isFinite(commissionTier) ||
    commissionTier < MIN_TIER ||
    commissionTier > MAX_TIER
  ) {
    throw new Error("commissionTier must be between 10 and 80.");
  }

  if (!Number.isFinite(ficoScore) || ficoScore < 300 || ficoScore > 850) {
    throw new Error("ficoScore must be between 300 and 850.");
  }

  return {
    desiredMonthlyIncome,
    lowestMonthlyRevenue,
    commissionTier,
    businessAge,
    accountType,
    ficoScore,
    nsfProfile,
    stateCode,
  };
}

function normalizeBusinessAge(value: unknown): BusinessAge {
  if (value === "<6m" || value === "6-24m" || value === "2+") return value;
  return "6-24m";
}

function normalizeAccountType(value: unknown): AccountType {
  if (value === "personal" || value === "business") return value;
  return "business";
}

function normalizeNsfProfile(value: unknown): NsfProfile {
  if (value === "0-5" || value === "6+") return value;
  return "0-5";
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
}

function formatCurrencyBand(band: CurrencyBand): string {
  if (band.low === band.high) return formatCurrency(band.low);
  return `${formatCurrency(band.low)} - ${formatCurrency(band.high)}`;
}

function getApprovalBand(
  input: CalculatorInput,
  product: FundingLane["product"]
): CurrencyBand {
  const rev = input.lowestMonthlyRevenue;

  if (product === "giggle") {
    return {
      low: Math.min(rev * 0.25, 10000),
      high: Math.min(rev * 0.75, 10000),
      label: "Giggle rule-of-thumb approval band",
    };
  }

  if (product === "corerate") {
    return {
      low: rev * 1,
      high: rev * 2,
      label: "CoreRate rule-of-thumb approval band",
    };
  }

  if (product === "flexrate") {
    return {
      low: rev * 1,
      high: rev * 2,
      label: "FlexRate rule-of-thumb approval band",
    };
  }

  return {
    low: 0,
    high: 0,
    label: "Manual review needed",
  };
}

function getRepaymentBand(product: FundingLane["product"]): MultipleBand {
  if (product === "corerate") {
    return {
      low: 1.15,
      high: 1.25,
      label: "CoreRate repayment band",
    };
  }

  if (product === "flexrate") {
    return {
      low: 1.26,
      high: 1.5,
      label: "FlexRate repayment band",
    };
  }

  if (product === "giggle") {
    return {
      low: 1.29,
      high: 1.69,
      label: "Giggle repayment band",
    };
  }

  return {
    low: 0,
    high: 0,
    label: "Manual review needed",
  };
}

function getRepaymentExample(
  approvalBand: CurrencyBand,
  repaymentBand: MultipleBand
): CurrencyBand {
  return {
    low: approvalBand.low * repaymentBand.low,
    high: approvalBand.high * repaymentBand.high,
    label: "Illustrative repayment range",
  };
}

function getLane(input: CalculatorInput): FundingLane {
  const isGiggleBucket =
    input.accountType === "personal" ||
    (input.lowestMonthlyRevenue >= 3000 && input.lowestMonthlyRevenue < 15000);

  if (isGiggleBucket) {
    const restrictions: string[] = [];

    if (GIGGLE_BLOCKED_STATES.has(input.stateCode)) {
      restrictions.push("Giggle does not provide funding in NY, CA, or OR.");
    }

    if (input.businessAge === "<6m") {
      restrictions.push("Giggle typically requires 4+ months in business.");
    }

    if (input.lowestMonthlyRevenue < 3000) {
      restrictions.push("Giggle typically requires at least $3,000 in monthly sales.");
    }

    return {
      bucket: "giggle",
      product: "giggle",
      badge: "Giggle Instant Approval",
      heading: "Faster small-dollar funding for lower-revenue or personal-account files.",
      subheading:
        "This route fits lower monthly revenue or applicants using a personal bank account.",
      summary:
        "Giggle applies when revenue is $3,000-$15,000 or when the bank account is personal rather than business.",
      restrictions,
      metrics: [
        { label: "Revenue fit", value: "$3,000 - $15,000 / month" },
        { label: "Approval band", value: "25% - 75% of monthly revenue, up to $10,000" },
        { label: "Repayment", value: "1.29x - 1.69x (avg 1.39x)" },
        { label: "Term / payment", value: "3-6 months | weekly payment" },
      ],
    };
  }

  const qualifiesCoreRate =
    input.accountType === "business" &&
    input.lowestMonthlyRevenue >= 15000 &&
    input.businessAge === "2+" &&
    input.ficoScore >= 680 &&
    input.nsfProfile === "0-5";

  if (qualifiesCoreRate) {
    return {
      bucket: "bankbreezy",
      product: "corerate",
      badge: "BankBreezy CoreRate",
      heading: "Best pricing lane for stronger files.",
      subheading:
        "This file clears the cleaner-credit, older-business threshold for CoreRate positioning.",
      summary:
        "CoreRate fits business-account files with $15k+ revenue, 2+ years in business, and roughly 680+ FICO.",
      metrics: [
        { label: "Approval band", value: "1x - 2x monthly revenue" },
        { label: "Repayment", value: "1.15x - 1.25x advanced amount" },
        { label: "Term / payment", value: "6-24 months | daily or weekly" },
        { label: "Fit cues", value: "2+ years | 680+ FICO | business checking" },
      ],
    };
  }

  const qualifiesFlexRate =
    input.accountType === "business" &&
    input.lowestMonthlyRevenue >= 15000 &&
    (input.businessAge === "6-24m" || input.businessAge === "2+") &&
    input.ficoScore >= 550 &&
    input.nsfProfile === "0-5";

  if (qualifiesFlexRate) {
    return {
      bucket: "bankbreezy",
      product: "flexrate",
      badge: "BankBreezy FlexRate",
      heading: "Larger funding lane for workable but less-prime files.",
      subheading:
        "This file qualifies for FlexRate positioning instead of premium CoreRate pricing.",
      summary:
        "FlexRate fits business-account files with $15k+ revenue, 6+ months in business, around 550+ FICO, and no more than 5 NSF/negative days in any of the last 3 months.",
      metrics: [
        { label: "Approval band", value: "1x - 2x monthly revenue" },
        { label: "Repayment", value: "1.26x - 1.50x advanced amount" },
        { label: "Term / payment", value: "4-24 months | daily or weekly" },
        { label: "Fit cues", value: "6+ months | 550+ FICO | early payoff discounts" },
      ],
    };
  }

  return {
    bucket: "bankbreezy",
    product: "manual-review",
    badge: "Needs Manual Review",
    heading: "Not a clean fit for CoreRate or FlexRate yet.",
    subheading:
      "The file may still need a human review, but it does not cleanly qualify for the primary BankBreezy lanes shown here.",
    summary:
      "This file clears the revenue and business-account threshold for bigger funding review, but misses at least one published fit cue for CoreRate or FlexRate.",
    metrics: [
      { label: "Revenue", value: "$15,000+ / month" },
      { label: "Account type", value: "Business checking required" },
      { label: "Common blockers", value: "FICO, time in business, or NSF profile" },
      { label: "Best next step", value: "Manual review / document check" },
    ],
  };
}

export function runCalculator(input: CalculatorInput): CalculationResult {
  const commissionTierDecimal = input.commissionTier / 100;

  const tpbrNeeded = input.desiredMonthlyIncome / commissionTierDecimal;
  const requiredClients = tpbrNeeded / 4000;
  const requiredOwnerConversations = requiredClients * 80;

  const roundedClients = Math.ceil(requiredClients);
  const roundedOwnerConversations = roundedClients * 80;

  const lane = getLane(input);
  const approvalBand = getApprovalBand(input, lane.product);
  const repaymentBand = getRepaymentBand(lane.product);
  const repaymentExample = getRepaymentExample(approvalBand, repaymentBand);

  return {
    desiredMonthlyIncome: input.desiredMonthlyIncome,
    lowestMonthlyRevenue: input.lowestMonthlyRevenue,
    commissionTier: input.commissionTier,
    commissionTierDecimal,
    tpbrNeeded,
    requiredClients,
    requiredOwnerConversations,
    roundedClients,
    roundedOwnerConversations,
    approvalBand,
    repaymentBand,
    repaymentExample,
    lane,
  };
}

export function displayBand(band: CurrencyBand): string {
  return formatCurrencyBand(band);
}