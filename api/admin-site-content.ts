import type { IncomingMessage, ServerResponse } from "node:http";
import { neon } from "@neondatabase/serverless";
import { auth } from "../src/server/auth.js";
import { isAdminIdentity } from "../src/server/admin-access.js";

type Request = IncomingMessage & { body?: unknown };
type Response = ServerResponse & { status: (code: number) => Response; json: (body: unknown) => void };

const locales = ["ru", "en", "zh", "ky", "kk", "uz", "tg"] as const;
const pageKeys = ["home", "services", "china", "about", "contacts", "appInstall"] as const;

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
  const protocol = (typeof rawProto === "string" ? rawProto.split(",")[0]?.trim() : "") || (host.startsWith("localhost") ? "http" : "https");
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
function fail(res: Response, status: number, code: string) {
  return res.status(status).json({ ok: false, code });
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
  if (req.method === "POST" && Number(req.headers["content-length"] || 0) > 30000) return fail(res, 413, "payload_too_large");

  let session;
  try { session = await auth.api.getSession({ headers: headers(req) }); }
  catch { return fail(res, 503, "authentication_unavailable"); }
  if (!session) return fail(res, 401, "authentication_required");
  if (!isAdminIdentity(session.user)) return fail(res, 403, "admin_access_required");

  const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!databaseUrl) return fail(res, 503, "database_unavailable");
  const sql = neon(databaseUrl);
  try {
    await sql`CREATE TABLE IF NOT EXISTS mjl_site_content (
      id BIGSERIAL PRIMARY KEY,
      page_key TEXT NOT NULL,
      locale VARCHAR(5) NOT NULL,
      content JSONB NOT NULL DEFAULT '{}'::jsonb,
      published BOOLEAN NOT NULL DEFAULT FALSE,
      updated_by TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE(page_key, locale)
    )`;
    await sql`CREATE TABLE IF NOT EXISTS mjl_workspace_events (
      id BIGSERIAL PRIMARY KEY,
      actor_id TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      event_type TEXT NOT NULL,
      details JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
  } catch { return fail(res, 503, "database_unavailable"); }

  const url = new URL(req.url || "/api/admin-site-content", "https://mjlfulfillment.vercel.app");
  if (req.method === "GET") {
    const locale = url.searchParams.get("locale") || "ru";
    const pageKey = url.searchParams.get("pageKey") || "";
    if (!locales.includes(locale as typeof locales[number]) || !pageKeys.includes(pageKey as typeof pageKeys[number])) return fail(res, 400, "invalid_content_target");
    try {
      const rows = await sql`SELECT page_key, locale, content, published, updated_at
        FROM mjl_site_content WHERE locale=${locale} AND page_key=${pageKey} LIMIT 1`;
      return res.status(200).json({ ok: true, record: rows[0] || null });
    } catch { return fail(res, 503, "database_unavailable"); }
  }

  const body = bodyOf(req.body);
  const locale = typeof body.locale === "string" ? body.locale : "";
  const pageKey = typeof body.pageKey === "string" ? body.pageKey : "";
  const published = body.published === true;
  const content = body.content;
  if (!locales.includes(locale as typeof locales[number]) || !pageKeys.includes(pageKey as typeof pageKeys[number])) return fail(res, 400, "invalid_content_target");
  if (!content || typeof content !== "object" || Array.isArray(content)) return fail(res, 400, "invalid_content");
  let serialized = "";
  try { serialized = JSON.stringify(content); } catch { return fail(res, 400, "invalid_content"); }
  if (serialized.length > 20000) return fail(res, 413, "content_too_large");

  try {
    const rows = await sql`INSERT INTO mjl_site_content (page_key, locale, content, published, updated_by)
      VALUES (${pageKey}, ${locale}, ${serialized}::jsonb, ${published}, ${session.user.id})
      ON CONFLICT (page_key, locale) DO UPDATE SET content=EXCLUDED.content,
        published=EXCLUDED.published, updated_by=EXCLUDED.updated_by, updated_at=NOW()
      RETURNING page_key, locale, content, published, updated_at`;
    await sql`INSERT INTO mjl_workspace_events (actor_id, entity_type, entity_id, event_type, details)
      VALUES (${session.user.id}, 'site_content', ${pageKey || ""} || ':' || ${locale}, ${published ? "published" : "draft_saved"},
        ${JSON.stringify({ pageKey, locale })}::jsonb)`;
    return res.status(200).json({ ok: true, record: rows[0] });
  } catch { return fail(res, 503, "database_unavailable"); }
}
