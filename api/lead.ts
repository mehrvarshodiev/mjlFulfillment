import { normalizeTelegramUsername, verifyTelegramProof } from "./telegram-auth.js";
import { pricing, type FulfillmentModel, type PackagingType } from "../src/data/pricing.js";
import {
  type ApiRequest,
  type ApiResponse,
  clean,
  createDatabase,
  ensureSchema,
  escapeHtml,
  insertLead,
  isValidPhone,
  leadNumber,
  markNotification,
  telegramCall
} from "../telegram-crm.js";

type LeadPayload = {
  name?: unknown;
  phone?: unknown;
  company?: unknown;
  country?: unknown;
  productType?: unknown;
  volume?: unknown;
  marketplace?: unknown;
  telegram?: unknown;
  calculator?: unknown;
  website?: unknown;
};

type CalculatorPayload = {
  marketplace: "wb" | "ozon" | "both";
  model: FulfillmentModel;
  units: number;
  packaging: PackagingType;
  marking: boolean;
  storageDays: number;
  pickup: boolean;
};

function parseCalculatorPayload(value: unknown): CalculatorPayload | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const candidate = value as Record<string, unknown>;
  if (
    !["wb", "ozon", "both"].includes(String(candidate.marketplace)) ||
    !["FBO", "FBS"].includes(String(candidate.model)) ||
    !["standard", "protective", "custom"].includes(String(candidate.packaging)) ||
    typeof candidate.units !== "number" || !Number.isInteger(candidate.units) ||
    candidate.units < 10 || candidate.units > 5000 || candidate.units % 10 !== 0 ||
    typeof candidate.storageDays !== "number" || !Number.isInteger(candidate.storageDays) ||
    candidate.storageDays < 0 || candidate.storageDays > 60 ||
    typeof candidate.marking !== "boolean" ||
    typeof candidate.pickup !== "boolean"
  ) return null;

  return {
    marketplace: candidate.marketplace as CalculatorPayload["marketplace"],
    model: candidate.model as FulfillmentModel,
    units: candidate.units,
    packaging: candidate.packaging as PackagingType,
    marking: candidate.marking,
    storageDays: candidate.storageDays,
    pickup: candidate.pickup
  };
}

function createCalculatorNote(quote: CalculatorPayload): string {
  const marketplace = quote.marketplace === "wb"
    ? "Wildberries"
    : quote.marketplace === "ozon" ? "Ozon" : "Wildberries + Ozon";
  const packaging = quote.packaging === "standard"
    ? "стандартная"
    : quote.packaging === "protective" ? "защитная" : "индивидуальная";
  const total = quote.units * (
    pricing.receivingPerUnit +
    pricing.inspectionPerUnit +
    pricing.packagingPerUnit[quote.packaging] +
    (quote.marking ? pricing.markingPerUnit : 0) +
    quote.storageDays * pricing.storagePerUnitPerDay +
    pricing.dispatchPerUnit[quote.model]
  ) + (quote.pickup ? pricing.pickupFee : 0);

  return [
    "Предварительный расчёт с сайта (демонстрационные тарифы, не оферта)",
    `Модель: ${quote.model}`,
    `Маркетплейс: ${marketplace}`,
    `Количество: ${quote.units.toLocaleString("ru-RU")} ед.`,
    `Упаковка: ${packaging}`,
    `Маркировка: ${quote.marking ? "да" : "нет"}`,
    `Хранение: ${quote.storageDays} дн.`,
    `Забор груза: ${quote.pickup ? "да" : "нет"}`,
    `Ориентировочная сумма: ${Math.round(total).toLocaleString("ru-RU")} ₽`
  ].join("; ");
}

const recentRequests = new Map<string, number[]>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 5;

function isAllowedOrigin(req: ApiRequest): boolean {
  const origin = req.headers.origin;
  if (typeof origin !== "string" || !origin) return false;

  const forwardedHost = req.headers["x-forwarded-host"];
  const fallbackHost = req.headers.host;
  const rawHost = Array.isArray(forwardedHost)
    ? forwardedHost[0]
    : forwardedHost ?? (Array.isArray(fallbackHost) ? fallbackHost[0] : fallbackHost);
  const host = rawHost?.split(",")[0]?.trim().toLowerCase();
  if (!host) return false;

  const forwardedProto = req.headers["x-forwarded-proto"];
  const protocol = (typeof forwardedProto === "string" ? forwardedProto.split(",")[0]?.trim() : "")
    || (host.startsWith("localhost") || host.startsWith("127.0.0.1") ? "http" : "https");

  try {
    return new URL(origin).origin === new URL(protocol + "://" + host).origin;
  } catch {
    return false;
  }
}

function rateLimited(req: ApiRequest): boolean {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = (typeof forwarded === "string" ? forwarded.split(",")[0] ?? "unknown" : "unknown").trim();
  const now = Date.now();
  const active = (recentRequests.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (active.length >= MAX_REQUESTS) {
    recentRequests.set(ip, active);
    return true;
  }
  active.push(now);
  recentRequests.set(ip, active);
  return false;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, code: "method_not_allowed" });
  }
  if (!isAllowedOrigin(req)) {
    return res.status(403).json({ ok: false, code: "origin_not_allowed" });
  }
  const contentLength = Number(req.headers["content-length"] ?? 0);
  if (contentLength > 12_000) {
    return res.status(413).json({ ok: false, code: "payload_too_large" });
  }
  if (rateLimited(req)) {
    return res.status(429).json({ ok: false, code: "rate_limited" });
  }

  const payload = (req.body && typeof req.body === "object" ? req.body : {}) as LeadPayload;
  if (clean(payload.website, 200)) {
    return res.status(200).json({ ok: true });
  }

  const calculator = payload.calculator === undefined || payload.calculator === null
    ? null
    : parseCalculatorPayload(payload.calculator);
  if (payload.calculator !== undefined && payload.calculator !== null && !calculator) {
    return res.status(400).json({ ok: false, code: "invalid_calculator_context" });
  }

  const lead = {
    name: clean(payload.name, 100),
    phone: clean(payload.phone, 40),
    company: clean(payload.company, 120),
    country: clean(payload.country, 80),
    productType: clean(payload.productType, 120),
    volume: clean(payload.volume, 80),
    marketplace: clean(payload.marketplace, 80),
    telegram: clean(payload.telegram, 80),
    notes: calculator ? createCalculatorNote(calculator) : ""
  };

  if (
    !lead.name ||
    !lead.phone ||
    !lead.company ||
    !lead.country ||
    !lead.productType ||
    !lead.volume ||
    !["both", "wildberries", "ozon", "other"].includes(lead.marketplace) ||
    !isValidPhone(lead.phone)
  ) {
    return res.status(400).json({ ok: false, code: "invalid_fields" });
  }

  if (lead.telegram) {
    const telegramUsername = normalizeTelegramUsername(lead.telegram);
    if (!telegramUsername) {
      return res.status(400).json({ ok: false, code: "invalid_telegram_username" });
    }
    if (!verifyTelegramProof(req.headers.cookie, telegramUsername)) {
      return res.status(400).json({ ok: false, code: "telegram_not_verified" });
    }
    lead.telegram = `@${telegramUsername}`;
  }

  let sql: ReturnType<typeof createDatabase>;
  let leadId: string;
  try {
    sql = createDatabase();
    await ensureSchema(sql);
    leadId = await insertLead(sql, lead);
  } catch {
    return res.status(503).json({ ok: false, code: "database_unavailable" });
  }

  let notification = "pending";
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (process.env.TELEGRAM_BOT_TOKEN && chatId) {
    const lines = [
      "✨ <b>НОВАЯ ЗАЯВКА · MJL FULFILLMENT</b>",
      "",
      `<b>Номер:</b> ${leadNumber(leadId)}`,
      `<b>Статус:</b> 🆕 Новая`,
      "",
      `<b>Имя:</b> ${escapeHtml(lead.name)}`,
      `<b>Телефон:</b> ${escapeHtml(lead.phone)}`,
      `<b>Компания:</b> ${escapeHtml(lead.company || "Не указана")}`,
      `<b>Страна:</b> ${escapeHtml(lead.country)}`,
      `<b>Тип товара:</b> ${escapeHtml(lead.productType)}`,
      `<b>Объём:</b> ${escapeHtml(lead.volume)}`,
      `<b>Маркетплейс:</b> ${escapeHtml(lead.marketplace || "Не указан")}`,
      `<b>Telegram:</b> ${escapeHtml(lead.telegram || "Не указан")}`,
      ...(lead.notes ? ["", "<b>Параметры расчёта:</b>", escapeHtml(lead.notes)] : []),
      "",
      "<i>Заявка сохранена в CRM.</i>"
    ];
    try {
      const sent = await telegramCall<{ message_id: number }>("sendMessage", {
        chat_id: chatId,
        text: lines.join("\n"),
        parse_mode: "HTML",
        disable_web_page_preview: true,
        reply_markup: {
          inline_keyboard: [
            [{ text: "👁 Открыть заявку", callback_data: `lead:${leadId}:open` }],
            [{ text: "🟡 Взять в работу", callback_data: `lead:${leadId}:status:in_progress` }]
          ]
        }
      });
      await markNotification(sql, leadId, "sent", sent.message_id);
      notification = "sent";
    } catch {
      try {
        await markNotification(sql, leadId, "failed");
      } catch {
        // The lead itself is already stored; notification state can be reconciled later.
      }
    }
  } else {
    try {
      await markNotification(sql, leadId, "failed");
    } catch {
      // Do not discard a successfully saved lead if notification metadata cannot be updated.
    }
  }

  return res.status(200).json({
    ok: true,
    leadId: leadNumber(leadId),
    notification
  });
}
