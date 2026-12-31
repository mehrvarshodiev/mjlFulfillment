import { NextResponse } from "next/server";

type LeadPayload = {
  name?: string;
  phone?: string;
  telegram?: string;
  marketplace?: string;
  scheme?: string;
  quantity?: number;
  estimate?: string;
  estimatePerUnit?: string;
};

function clean(value: unknown, maxLength = 500): string {
  return String(value ?? "").trim().slice(0, maxLength);
}

export async function POST(request: Request) {
  let payload: LeadPayload;

  try {
    payload = (await request.json()) as LeadPayload;
  } catch {
    return NextResponse.json({ ok: false, error: "Некорректный формат данных." }, { status: 400 });
  }

  const name = clean(payload.name, 100);
  const phone = clean(payload.phone, 40);
  const telegram = clean(payload.telegram, 80);
  const marketplace = clean(payload.marketplace, 80);
  const scheme = clean(payload.scheme, 20);
  const quantity = Number(payload.quantity ?? 0);

  if (!name || (!phone && !telegram)) {
    return NextResponse.json(
      { ok: false, error: "Укажите имя и телефон или Telegram." },
      { status: 400 }
    );
  }

  if (!Number.isFinite(quantity) || quantity < 1 || quantity > 1000000) {
    return NextResponse.json({ ok: false, error: "Проверьте количество товаров." }, { status: 400 });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return NextResponse.json({ ok: true }, { headers: { "x-telegram-mode": "mock" } });
  }

  const lines = [
    "🟦 <b>Новая заявка — MJL Fulfillment</b>",
    "",
    "👤 <b>Имя:</b> " + escapeHtml(name),
    "📞 <b>Телефон:</b> " + escapeHtml(phone || "не указан"),
    "✈️ <b>Telegram:</b> " + escapeHtml(telegram || "не указан"),
    "🛍 <b>Маркетплейс:</b> " + escapeHtml(marketplace || "не выбран"),
    "📦 <b>Схема:</b> " + escapeHtml(scheme || "не выбрана"),
    "🔢 <b>Количество:</b> " + quantity.toLocaleString("ru-RU") + " шт.",
    "🧮 <b>Оценка партии:</b> " + escapeHtml(clean(payload.estimate, 80) || "не рассчитана"),
    "🏷 <b>Оценка за единицу:</b> " + escapeHtml(clean(payload.estimatePerUnit, 80) || "не рассчитана")
  ];

  try {
    const telegramResponse = await fetch("https://api.telegram.org/bot" + token + "/sendMessage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join("\n"),
        parse_mode: "HTML",
        disable_web_page_preview: true
      }),
      cache: "no-store"
    });

    if (!telegramResponse.ok) {
      return NextResponse.json({ ok: false, error: "Не удалось доставить заявку в Telegram." }, { status: 502 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false, error: "Ошибка соединения с Telegram." }, { status: 502 });
  }
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}