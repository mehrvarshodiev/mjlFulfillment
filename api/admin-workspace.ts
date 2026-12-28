import type { IncomingMessage, ServerResponse } from "node:http";
import { neon } from "@neondatabase/serverless";
import { auth } from "../src/server/auth.js";
import { isAdminIdentity } from "../src/server/admin-access.js";
import { createDatabase, ensureSchema } from "../telegram-crm.js";

type Request = IncomingMessage & { body?: unknown };
type Response = ServerResponse & { status: (code: number) => Response; json: (body: unknown) => void };
type Sql = ReturnType<typeof neon>;
type ShipmentStatus = "created" | "received" | "processing" | "ready" | "dispatched" | "delivered" | "cancelled";
type InvoiceStatus = "draft" | "sent" | "paid" | "overdue" | "cancelled";

const shipmentStatuses: ShipmentStatus[] = ["created", "received", "processing", "ready", "dispatched", "delivered", "cancelled"];
const invoiceStatuses: InvoiceStatus[] = ["draft", "sent", "paid", "overdue", "cancelled"];

function headers(req: Request): Headers {
  const result = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") result.set(key, value);
    else if (Array.isArray(value)) result.set(key, value.join(", "));
  }
  return result;
}

function sameOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  const rawHost = req.headers["x-forwarded-host"] ?? req.headers.host;
  const host = (Array.isArray(rawHost) ? rawHost[0] : rawHost)?.split(",")[0]?.trim().toLowerCase();
  if (typeof origin !== "string" || !host) return false;
  const rawProto = req.headers["x-forwarded-proto"];
  const protocol = (typeof rawProto === "string" ? rawProto.split(",")[0]?.trim() : "")
    || (host.startsWith("localhost") ? "http" : "https");
  try { return new URL(origin).origin === protocol + "://" + host; } catch { return false; }
}

function bodyOf(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  if (typeof value === "string") {
    try { const parsed: unknown = JSON.parse(value); return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {}; }
    catch { return {}; }
  }
  return {};
}
function text(value: unknown, max = 500): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, max) : "";
}
function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}
function fail(res: Response, status: number, code: string) {
  return res.status(status).json({ ok: false, code });
}

async function ensureWorkspace(sql: Sql) {
  await sql`CREATE TABLE IF NOT EXISTS mjl_customer_profiles (
    user_id TEXT PRIMARY KEY, contact_name VARCHAR(160) NOT NULL DEFAULT '',
    company_name VARCHAR(180) NOT NULL DEFAULT '', inn VARCHAR(12), phone VARCHAR(40) NOT NULL DEFAULT '',
    telegram VARCHAR(40) NOT NULL DEFAULT '', telegram_user_id TEXT, marketplaces JSONB NOT NULL DEFAULT '[]'::jsonb,
    fulfillment_model VARCHAR(3) NOT NULL DEFAULT 'FBO', created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`ALTER TABLE mjl_customer_profiles ADD COLUMN IF NOT EXISTS telegram_user_id TEXT`;
  await sql`CREATE UNIQUE INDEX IF NOT EXISTS mjl_customer_profiles_telegram_user_id_unique
    ON mjl_customer_profiles (telegram_user_id) WHERE telegram_user_id IS NOT NULL`;
  await sql`CREATE TABLE IF NOT EXISTS mjl_shipments (
    id BIGSERIAL PRIMARY KEY,
    customer_user_id TEXT NOT NULL,
    reference TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    marketplace TEXT NOT NULL DEFAULT '',
    fulfillment_model TEXT NOT NULL DEFAULT 'FBO' CHECK (fulfillment_model IN ('FBO','FBS')),
    items_count INTEGER NOT NULL DEFAULT 0 CHECK (items_count >= 0),
    status TEXT NOT NULL DEFAULT 'created' CHECK (status IN ('created','received','processing','ready','dispatched','delivered','cancelled')),
    tracking_code TEXT NOT NULL DEFAULT '',
    notes TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS mjl_shipments_customer_idx ON mjl_shipments(customer_user_id, created_at DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS mjl_shipments_status_idx ON mjl_shipments(status, created_at DESC)`;
  await sql`CREATE TABLE IF NOT EXISTS mjl_shipment_events (
    id BIGSERIAL PRIMARY KEY,
    shipment_id BIGINT NOT NULL REFERENCES mjl_shipments(id) ON DELETE CASCADE,
    actor_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    message TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS mjl_shipment_events_idx ON mjl_shipment_events(shipment_id, created_at DESC)`;
  await sql`CREATE TABLE IF NOT EXISTS mjl_invoices (
    id BIGSERIAL PRIMARY KEY,
    invoice_number TEXT UNIQUE,
    customer_user_id TEXT NOT NULL,
    description TEXT NOT NULL,
    amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
    currency CHAR(3) NOT NULL DEFAULT 'RUB',
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','paid','overdue','cancelled')),
    due_date DATE,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE INDEX IF NOT EXISTS mjl_invoices_customer_idx ON mjl_invoices(customer_user_id, created_at DESC)`;
  await sql`CREATE TABLE IF NOT EXISTS mjl_content_pages (
    id BIGSERIAL PRIMARY KEY,
    slug TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    body TEXT NOT NULL DEFAULT '',
    seo_title TEXT NOT NULL DEFAULT '',
    seo_description TEXT NOT NULL DEFAULT '',
    published BOOLEAN NOT NULL DEFAULT FALSE,
    updated_by TEXT NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
  await sql`CREATE TABLE IF NOT EXISTS mjl_site_content (
    id BIGSERIAL PRIMARY KEY, page_key TEXT NOT NULL, locale VARCHAR(5) NOT NULL,
    content JSONB NOT NULL DEFAULT '{}'::jsonb, published_content JSONB, published BOOLEAN NOT NULL DEFAULT FALSE,
    updated_by TEXT NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), UNIQUE(page_key, locale)
  )`;
  await sql`ALTER TABLE mjl_site_content ADD COLUMN IF NOT EXISTS published_content JSONB`;
  await sql`UPDATE mjl_site_content SET published_content=content WHERE published=TRUE AND published_content IS NULL`;
  await sql`CREATE TABLE IF NOT EXISTS mjl_workspace_events (
    id BIGSERIAL PRIMARY KEY,
    actor_id TEXT NOT NULL,
    entity_type TEXT NOT NULL,
    entity_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`;
}

async function audit(sql: Sql, actor: string, type: string, id: string, event: string, details: Record<string, unknown> = {}) {
  await sql`INSERT INTO mjl_workspace_events (actor_id, entity_type, entity_id, event_type, details)
    VALUES (${actor}, ${type}, ${id}, ${event}, ${JSON.stringify(details)}::jsonb)`;
}

export default async function handler(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Vary", "Cookie");
  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return fail(res, 405, "method_not_allowed");
  }
  if (req.method === "POST" && !sameOrigin(req)) return fail(res, 403, "origin_not_allowed");
  if (req.method === "POST" && Number(req.headers["content-length"] || 0) > 25000) return fail(res, 413, "payload_too_large");

  let session;
  try { session = await auth.api.getSession({ headers: headers(req) }); }
  catch { return fail(res, 503, "authentication_unavailable"); }
  if (!session) return fail(res, 401, "authentication_required");

  if (!isAdminIdentity(session.user)) return fail(res, 403, "admin_access_required");

  if (req.method === "GET") {
    const requestUrl = new URL(req.url || "/api/admin-workspace", "https://mjlfulfillment.vercel.app");
    if (requestUrl.searchParams.get("resource") === "admin-access") {
      return res.status(200).json({ ok: true, isAdmin: true });
    }
  }

  const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!databaseUrl) return fail(res, 503, "database_unavailable");
  let sql: Sql;
  try { sql = createDatabase(); await ensureSchema(sql); await ensureWorkspace(sql); }
  catch { return fail(res, 503, "database_unavailable"); }

  if (req.method === "GET") {
    const url = new URL(req.url || "/api/admin-workspace", "https://mjlfulfillment.vercel.app");
    const resource = url.searchParams.get("resource") || "overview";
    const offset = Math.min(10000, Math.max(0, Number(url.searchParams.get("offset") || 0) || 0));
    const limit = 25;
    try {
      if (resource === "overview") {
        const [leads, customers, shipments, invoices, revenue] = await Promise.all([
          sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status='new')::int AS new FROM mjl_leads`,
          sql`SELECT COUNT(*)::int AS total FROM mjl_customer_profiles`,
          sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status NOT IN ('delivered','cancelled'))::int AS active FROM mjl_shipments`,
          sql`SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE status='sent')::int AS sent,
            COALESCE(SUM(amount) FILTER (WHERE status='paid' AND currency='RUB'),0)::numeric(14,2)::text AS paid FROM mjl_invoices`,
          sql`SELECT COUNT(*)::int AS total FROM mjl_content_pages`
        ]) as unknown as [Record<string, unknown>[], Record<string, unknown>[], Record<string, unknown>[], Record<string, unknown>[], Record<string, unknown>[]];
        return res.status(200).json({ ok: true, overview: { leads: leads[0], customers: customers[0], shipments: shipments[0], invoices: invoices[0], content: revenue[0] } });
      }
      if (resource === "customers") {
        const [items, count] = await Promise.all([
          sql`SELECT user_id, contact_name, company_name, inn, phone, telegram, marketplaces, fulfillment_model, updated_at
            FROM mjl_customer_profiles ORDER BY updated_at DESC LIMIT ${limit} OFFSET ${offset}`,
          sql`SELECT COUNT(*)::int AS total FROM mjl_customer_profiles`
        ]) as unknown as [Record<string, unknown>[], Array<{ total?: number | string }>];
        return res.status(200).json({ ok: true, items, total: Number(count[0]?.total || 0), offset });
      }
      if (resource === "shipments") {
        const [items, count] = await Promise.all([
          sql`SELECT s.*, p.contact_name, p.company_name, p.phone FROM mjl_shipments s
            LEFT JOIN mjl_customer_profiles p ON p.user_id=s.customer_user_id
            ORDER BY s.created_at DESC LIMIT ${limit} OFFSET ${offset}`,
          sql`SELECT COUNT(*)::int AS total FROM mjl_shipments`
        ]) as unknown as [Record<string, unknown>[], Array<{ total?: number | string }>];
        return res.status(200).json({ ok: true, items, total: Number(count[0]?.total || 0), offset });
      }
      if (resource === "invoices") {
        const [items, count] = await Promise.all([
          sql`SELECT i.*, p.contact_name, p.company_name, p.phone FROM mjl_invoices i
            LEFT JOIN mjl_customer_profiles p ON p.user_id=i.customer_user_id
            ORDER BY i.created_at DESC LIMIT ${limit} OFFSET ${offset}`,
          sql`SELECT COUNT(*)::int AS total FROM mjl_invoices`
        ]) as unknown as [Record<string, unknown>[], Array<{ total?: number | string }>];
        return res.status(200).json({ ok: true, items, total: Number(count[0]?.total || 0), offset });
      }
      if (resource === "site-content") {
        const locale = url.searchParams.get("locale") || "ru";
        const pageKey = url.searchParams.get("pageKey") || "";
        if (!["ru","en","zh","ky","kk","uz","tg"].includes(locale) || !["home","services","china","about","contacts","appInstall"].includes(pageKey)) return fail(res, 400, "invalid_content_target");
        const rows = (await sql`SELECT page_key, locale, content, published,
          (published_content IS NOT NULL) AS has_published,
          (published_content IS NOT NULL AND content IS DISTINCT FROM published_content) AS has_draft_changes,
          updated_at
          FROM mjl_site_content WHERE locale=${locale} AND page_key=${pageKey} LIMIT 1`) as unknown as Array<Record<string, unknown>>;
        return res.status(200).json({ ok: true, record: rows[0] || null });
      }
      if (resource === "content") {
        const [items, count] = await Promise.all([
          sql`SELECT id::text AS id, slug, title, description, body, seo_title, seo_description, published, updated_at
            FROM mjl_content_pages ORDER BY updated_at DESC LIMIT ${limit} OFFSET ${offset}`,
          sql`SELECT COUNT(*)::int AS total FROM mjl_content_pages`
        ]) as unknown as [Record<string, unknown>[], Array<{ total?: number | string }>];
        return res.status(200).json({ ok: true, items, total: Number(count[0]?.total || 0), offset });
      }
      return fail(res, 400, "invalid_resource");
    } catch { return fail(res, 503, "database_unavailable"); }
  }

  const body = bodyOf(req.body);
  const action = text(body.action, 32);
  const actor = session.user.id;
  try {
    if (action === "create_shipment") {
      const customerId = text(body.customerUserId, 120);
      const title = text(body.title, 180);
      const marketplace = text(body.marketplace, 30);
      const model = body.fulfillmentModel === "FBS" ? "FBS" : body.fulfillmentModel === "FBO" ? "FBO" : null;
      const count = Number(body.itemsCount);
      const reference = text(body.reference, 50).toUpperCase();
      if (!customerId || !title || !/^[A-Z0-9][A-Z0-9-]{2,49}$/.test(reference) || !model || !["wildberries","ozon","both"].includes(marketplace) || !Number.isInteger(count) || count < 0 || count > 10000000) return fail(res, 400, "invalid_shipment");
      const customer = (await sql`SELECT user_id FROM mjl_customer_profiles WHERE user_id=${customerId} LIMIT 1`) as unknown as Array<Record<string, unknown>>;
      if (!customer[0]) return fail(res, 404, "customer_not_found");
      const inserted = (await sql`INSERT INTO mjl_shipments (customer_user_id, reference, title, marketplace, fulfillment_model, items_count, tracking_code, notes)
        VALUES (${customerId}, ${reference}, ${title}, ${marketplace}, ${model}, ${count}, ${text(body.trackingCode, 100)}, ${text(body.notes, 1500)})
        RETURNING id::text AS id, reference`) as unknown as Array<{ id?: string }>;
      const id = String(inserted[0]?.id || "");
      await sql`INSERT INTO mjl_shipment_events (shipment_id, actor_id, event_type, message)
        VALUES (${id}, ${actor}, 'created', 'Отправление создано')`;
      await audit(sql, actor, "shipment", id, "created", { reference });
      return res.status(201).json({ ok: true, id, reference });
    }
    if (action === "update_shipment") {
      const id = text(body.id, 24);
      const status = text(body.status, 24) as ShipmentStatus;
      if (!/^\d+$/.test(id) || !shipmentStatuses.includes(status)) return fail(res, 400, "invalid_shipment_update");
      const rows = (await sql`UPDATE mjl_shipments SET status=${status}, tracking_code=${text(body.trackingCode,100)}, updated_at=NOW() WHERE id=${id}
        RETURNING id::text AS id, reference, status`) as unknown as Array<Record<string, unknown>>;
      if (!rows[0]) return fail(res, 404, "shipment_not_found");
      await sql`INSERT INTO mjl_shipment_events (shipment_id, actor_id, event_type, message)
        VALUES (${id}, ${actor}, 'status_changed', ${status})`;
      await audit(sql, actor, "shipment", id, "updated", { status });
      return res.status(200).json({ ok: true, shipment: rows[0] });
    }
    if (action === "create_invoice") {
      const customerId = text(body.customerUserId, 120);
      const description = text(body.description, 240);
      const amount = Number(body.amount);
      const currency = text(body.currency, 3).toUpperCase() || "RUB";
      const dueDate = text(body.dueDate, 10);
      if (!customerId || !description || !Number.isFinite(amount) || amount <= 0 || amount > 100000000000 || !["RUB","CNY","USD","EUR"].includes(currency) || (dueDate && !isCalendarDate(dueDate))) return fail(res, 400, "invalid_invoice");
      const customer = (await sql`SELECT user_id FROM mjl_customer_profiles WHERE user_id=${customerId} LIMIT 1`) as unknown as Array<Record<string, unknown>>;
      if (!customer[0]) return fail(res, 404, "customer_not_found");
      const inserted = (await sql`INSERT INTO mjl_invoices (customer_user_id, description, amount, currency, due_date)
        VALUES (${customerId}, ${description}, ${amount.toFixed(2)}, ${currency}, ${dueDate || null})
        RETURNING id::text AS id`) as unknown as Array<{ id?: string }>;
      const id = String(inserted[0]?.id || "");
      const invoiceNumber = `MJL-${new Date().getFullYear()}-${id.padStart(6,"0")}`;
      await sql`UPDATE mjl_invoices SET invoice_number=${invoiceNumber} WHERE id=${id}`;
      await audit(sql, actor, "invoice", id, "created", { invoiceNumber, amount, currency });
      return res.status(201).json({ ok: true, id, invoiceNumber });
    }
    if (action === "update_invoice") {
      const id = text(body.id, 24);
      const status = text(body.status, 24) as InvoiceStatus;
      if (!/^\d+$/.test(id) || !invoiceStatuses.includes(status)) return fail(res, 400, "invalid_invoice_update");
      const rows = (await sql`UPDATE mjl_invoices SET status=${status}, paid_at=CASE WHEN ${status}='paid' THEN COALESCE(paid_at,NOW()) ELSE paid_at END,
        updated_at=NOW() WHERE id=${id} RETURNING id::text AS id, invoice_number, status`) as unknown as Array<Record<string, unknown>>;
      if (!rows[0]) return fail(res, 404, "invoice_not_found");
      await audit(sql, actor, "invoice", id, "status_changed", { status });
      return res.status(200).json({ ok: true, invoice: rows[0] });
    }
    if (action === "save_site_content") {
      const locale = text(body.locale, 5);
      const pageKey = text(body.pageKey, 32);
      const published = body.published === true;
      const content = body.content;
      if (!["ru","en","zh","ky","kk","uz","tg"].includes(locale) || !["home","services","china","about","contacts","appInstall"].includes(pageKey)) return fail(res, 400, "invalid_content_target");
      if (!content || typeof content !== "object" || Array.isArray(content)) return fail(res, 400, "invalid_content");
      let serialized = "";
      try { serialized = JSON.stringify(content); } catch { return fail(res, 400, "invalid_content"); }
      if (serialized.length > 20000) return fail(res, 413, "content_too_large");
      const rows = (await sql`INSERT INTO mjl_site_content (page_key, locale, content, published_content, published, updated_by)
        VALUES (${pageKey}, ${locale}, ${serialized}::jsonb, CASE WHEN ${published} THEN ${serialized}::jsonb ELSE NULL END, ${published}, ${actor})
        ON CONFLICT (page_key, locale) DO UPDATE SET content=EXCLUDED.content,
          published_content=CASE WHEN ${published} THEN EXCLUDED.content ELSE mjl_site_content.published_content END,
          published=CASE WHEN ${published} THEN TRUE ELSE mjl_site_content.published END,
          updated_by=EXCLUDED.updated_by, updated_at=NOW()
        RETURNING page_key, locale, content, published,
          (published_content IS NOT NULL) AS has_published,
          (published_content IS NOT NULL AND content IS DISTINCT FROM published_content) AS has_draft_changes,
          updated_at`) as unknown as Array<Record<string, unknown>>;
      await audit(sql, actor, "site_content", pageKey + ":" + locale, published ? "published" : "draft_saved", { pageKey, locale });
      return res.status(200).json({ ok: true, record: rows[0] });
    }
    if (action === "save_content") {
      const slug = text(body.slug, 80).toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
      const title = text(body.title, 180);
      if (!slug || !title) return fail(res, 400, "invalid_content");
      const rows = (await sql`INSERT INTO mjl_content_pages (slug,title,description,body,seo_title,seo_description,published,updated_by)
        VALUES (${slug},${title},${text(body.description,500)},${typeof body.body === "string" ? body.body.trim().slice(0, 20000) : ""},${text(body.seoTitle,180)},${text(body.seoDescription,320)},${body.published===true},${actor})
        ON CONFLICT (slug) DO UPDATE SET title=EXCLUDED.title,description=EXCLUDED.description,body=EXCLUDED.body,
        seo_title=EXCLUDED.seo_title,seo_description=EXCLUDED.seo_description,published=EXCLUDED.published,updated_by=EXCLUDED.updated_by,updated_at=NOW()
        RETURNING id::text AS id,slug,title,published`) as unknown as Array<Record<string, unknown>>;
      await audit(sql, actor, "content", String(rows[0]?.id || ""), "saved", { slug, published: body.published===true });
      return res.status(200).json({ ok: true, page: rows[0] });
    }
    return fail(res, 400, "invalid_action");
  } catch {
    // Do not leak database details to the browser.
    return fail(res, 503, "database_unavailable");
  }
}
