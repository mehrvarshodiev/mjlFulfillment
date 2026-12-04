import { neon } from "@neondatabase/serverless";
import type { IncomingMessage, ServerResponse } from "node:http";
import { auth } from "../src/server/auth.js";
import { getVerifiedTelegramProof } from "./telegram-auth.js";

type ApiRequest = IncomingMessage;
type ApiResponse = ServerResponse & {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
};

function requestHeaders(req: ApiRequest): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(", "));
  }
  return headers;
}

function isSameOrigin(req: ApiRequest): boolean {
  const origin = req.headers.origin;
  if (typeof origin !== "string" || !origin) return false;
  const forwardedHost = req.headers["x-forwarded-host"];
  const host = (typeof forwardedHost === "string" ? forwardedHost : req.headers.host)
    ?.split(",")[0]?.trim().toLowerCase();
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

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Vary", "Cookie, Origin");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ ok: false, code: "method_not_allowed" });
  }
  if (!isSameOrigin(req)) return res.status(403).json({ ok: false, code: "origin_not_allowed" });

  let session;
  try {
    session = await auth.api.getSession({ headers: requestHeaders(req) });
  } catch {
    return res.status(503).json({ ok: false, code: "authentication_unavailable" });
  }
  if (!session) return res.status(401).json({ ok: false, code: "unauthorized" });

  const proof = getVerifiedTelegramProof(req.headers.cookie);
  if (!proof) return res.status(400).json({ ok: false, code: "telegram_proof_missing_or_expired" });

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return res.status(503).json({ ok: false, code: "database_unavailable" });

  try {
    const sql = neon(databaseUrl);
    await sql`CREATE TABLE IF NOT EXISTS mjl_customer_profiles (
      user_id TEXT PRIMARY KEY,
      contact_name VARCHAR(160) NOT NULL DEFAULT '',
      company_name VARCHAR(180) NOT NULL DEFAULT '',
      inn VARCHAR(12),
      phone VARCHAR(40) NOT NULL DEFAULT '',
      telegram VARCHAR(40) NOT NULL DEFAULT '',
      marketplaces JSONB NOT NULL DEFAULT '[]'::jsonb,
      fulfillment_model VARCHAR(3) NOT NULL DEFAULT 'FBO',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`;
    await sql`ALTER TABLE mjl_customer_profiles ADD COLUMN IF NOT EXISTS telegram_user_id TEXT`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS mjl_customer_profiles_telegram_user_id_unique
      ON mjl_customer_profiles (telegram_user_id) WHERE telegram_user_id IS NOT NULL`;
    await sql`INSERT INTO mjl_customer_profiles (user_id, contact_name)
      VALUES (${session.user.id}, ${session.user.name || ""})
      ON CONFLICT (user_id) DO NOTHING`;
    const rows = await sql`UPDATE mjl_customer_profiles
      SET telegram = ${proof.username}, telegram_user_id = ${proof.telegramUserId}, updated_at = NOW()
      WHERE user_id = ${session.user.id}
      RETURNING telegram`;
    return res.status(200).json({ ok: true, telegram: rows[0]?.telegram ?? proof.username, verified: true });
  } catch (error) {
    const databaseError = error as { code?: string };
    if (databaseError.code === "23505") {
      return res.status(409).json({ ok: false, code: "telegram_already_linked" });
    }
    return res.status(503).json({ ok: false, code: "telegram_link_unavailable" });
  }
}
