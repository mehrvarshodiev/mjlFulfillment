import type { IncomingMessage, ServerResponse } from "node:http";
import { neon } from "@neondatabase/serverless";
import { auth } from "../src/server/auth.js";

type Request = IncomingMessage;
type Response = ServerResponse & { status: (code: number) => Response; json: (body: unknown) => void };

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
  if (!host) return false;
  if (typeof origin !== "string") return req.method === "GET";
  const rawProto = req.headers["x-forwarded-proto"];
  const protocol = (typeof rawProto === "string" ? rawProto.split(",")[0]?.trim() : "") || (host.startsWith("localhost") ? "http" : "https");
  try { return new URL(origin).origin === protocol + "://" + host; } catch { return false; }
}

export default async function handler(req: Request, res: Response) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Vary", "Cookie");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, code: "method_not_allowed" });
  }
  if (!sameOrigin(req)) return res.status(403).json({ ok: false, code: "origin_not_allowed" });
  let session;
  try { session = await auth.api.getSession({ headers: headers(req) }); }
  catch { return res.status(503).json({ ok: false, code: "authentication_unavailable" }); }
  if (!session) return res.status(401).json({ ok: false, code: "authentication_required" });
  const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!databaseUrl) return res.status(503).json({ ok: false, code: "database_unavailable" });

  try {
    const sql = neon(databaseUrl);
    await sql`CREATE TABLE IF NOT EXISTS mjl_shipments (
      id BIGSERIAL PRIMARY KEY, customer_user_id TEXT NOT NULL, reference TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL, marketplace TEXT NOT NULL DEFAULT '',
      fulfillment_model TEXT NOT NULL DEFAULT 'FBO' CHECK (fulfillment_model IN ('FBO','FBS')),
      items_count INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'created'
        CHECK (status IN ('created','received','processing','ready','dispatched','delivered','cancelled')),
      tracking_code TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`CREATE TABLE IF NOT EXISTS mjl_invoices (
      id BIGSERIAL PRIMARY KEY, invoice_number TEXT UNIQUE, customer_user_id TEXT NOT NULL,
      description TEXT NOT NULL, amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
      currency CHAR(3) NOT NULL DEFAULT 'RUB',
      status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','sent','paid','overdue','cancelled')),
      due_date DATE, paid_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    const [shipments, invoices] = await Promise.all([
      sql`SELECT id::text AS id, reference, title, marketplace, fulfillment_model, items_count,
        status, tracking_code, created_at, updated_at FROM mjl_shipments
        WHERE customer_user_id=${session.user.id} ORDER BY created_at DESC LIMIT 100`,
      sql`SELECT id::text AS id, invoice_number, description, amount::text AS amount, currency,
        status, due_date, paid_at, created_at FROM mjl_invoices
        WHERE customer_user_id=${session.user.id} ORDER BY created_at DESC LIMIT 100`
    ]);
    return res.status(200).json({ ok: true, shipments, invoices });
  } catch {
    return res.status(503).json({ ok: false, code: "database_unavailable" });
  }
}
