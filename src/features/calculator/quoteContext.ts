import type { FulfillmentModel, PackagingType } from "../../data/pricing.js";

export type CalculatorQuoteContext = {
  marketplace: "wb" | "ozon" | "both";
  model: FulfillmentModel;
  units: number;
  packaging: PackagingType;
  marking: boolean;
  storageDays: number;
  pickup: boolean;
};

export const calculatorQuoteLimits = {
  minUnits: 50,
  maxUnits: 10_000,
  unitsStep: 50,
  minStorageDays: 0,
  maxStorageDays: 60,
} as const;

/** Validate calculator context shared by the contact form and lead API. */
export function parseCalculatorQuoteContext(value: unknown): CalculatorQuoteContext | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;

  const candidate = value as Record<string, unknown>;
  const units = candidate.units;
  const storageDays = candidate.storageDays;

  if (
    !["wb", "ozon", "both"].includes(String(candidate.marketplace)) ||
    !["FBO", "FBS"].includes(String(candidate.model)) ||
    !["standard", "protective", "custom"].includes(String(candidate.packaging)) ||
    typeof units !== "number" ||
    !Number.isInteger(units) ||
    units < calculatorQuoteLimits.minUnits ||
    units > calculatorQuoteLimits.maxUnits ||
    units % calculatorQuoteLimits.unitsStep !== 0 ||
    typeof storageDays !== "number" ||
    !Number.isInteger(storageDays) ||
    storageDays < calculatorQuoteLimits.minStorageDays ||
    storageDays > calculatorQuoteLimits.maxStorageDays ||
    typeof candidate.marking !== "boolean" ||
    typeof candidate.pickup !== "boolean"
  ) {
    return null;
  }

  return {
    marketplace: candidate.marketplace as CalculatorQuoteContext["marketplace"],
    model: candidate.model as FulfillmentModel,
    units,
    packaging: candidate.packaging as PackagingType,
    marking: candidate.marking,
    storageDays,
    pickup: candidate.pickup,
  };
}
