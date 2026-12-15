import { calculateEstimate } from "../src/features/calculator/calculateEstimate.js";
import { parseCalculatorQuoteContext } from "../src/features/calculator/quoteContext.js";
import { pricing } from "../src/data/pricing.js";

type QuoteRequest = { method?: string; body?: unknown };
type QuoteResponse = {
  status: (code: number) => QuoteResponse;
  setHeader: (name: string, value: string) => void;
  json: (body: Record<string, unknown>) => void;
};

export default function handler(req: QuoteRequest, res: QuoteResponse) {
  res.setHeader("Cache-Control", "no-store");

  if (req.method === "GET") {
    res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
    return res.status(200).json({
      ok: true,
      currency: "RUB",
      indicative: true,
      limits: {
        minUnits: 50,
        maxUnits: 10_000,
        unitsStep: 50,
        maxStorageDays: 60,
      },
      pricing,
      disclaimer: "Расчёт предварительный. Тарифы демонстрационные и требуют подтверждения менеджером.",
    });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ ok: false, code: "method_not_allowed" });
  }

  const quote = parseCalculatorQuoteContext(req.body);
  if (!quote) {
    return res.status(400).json({ ok: false, code: "invalid_quote" });
  }

  const estimate = calculateEstimate({
    units: quote.units,
    model: quote.model,
    packaging: quote.packaging,
    marking: quote.marking,
    storageDays: quote.storageDays,
    pickup: quote.pickup,
  });

  return res.status(200).json({
    ok: true,
    currency: "RUB",
    indicative: true,
    estimate,
    disclaimer: "Предварительная оценка по демонстрационным тарифам. Итоговую стоимость подтвердит менеджер.",
  });
}
