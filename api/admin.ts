import type { IncomingMessage, ServerResponse } from "node:http";
import { auth } from "../src/server/auth.js";
import {
  appendLeadNote,
  createDatabase,
  ensureSchema,
  getLead,
  getLeadStats,
  listLeads,
  updateLeadStatus,
  type LeadFilter,
  type LeadStatus
} from "../telegram-crm.js";

type AdminRequest = IncomingMessage & { body?: unknown };
type AdminResponse = ServerResponse & {
  status: (code: number) => AdminResponse;
  json: (body: unknown) => void;
};

const statuses: LeadStatus[] = ["new", "in_progress", "waiting", "completed", "rejected"];

function requestHeaders(req: AdminRequest): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (typeof value === "string") headers.set(key, value);
    else if (Array.isArray(value)) headers.set(key, value.join(", "));
  }
  return headers;
}

function isSameOrigin(req: AdminRequest): boolean {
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

function parseBody(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) return value as Record<string, unknown>;
  if (typeof value === "string") {
    try {
      const parsed: unknown = JSON.parse(value);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? parsed as Record<string, unknown>
        : {};
    } catch {
      return {};
    }
  }
  return {};
}

function clean(value: unknown, maxLength: number): string {
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ").slice(0, maxLength) : "";
}

export default async function handler(req: AdminRequest, res: AdminResponse) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Vary", "Cookie");

  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ ok: false, code: "method_not_allowed" });
  }
  if (req.method === "POST" && !isSameOrigin(req)) {
    return res.status(403).json({ ok: false, code: "origin_not_allowed" });
  }

  let session;
  try {
    session = await auth.api.getSession({ headers: requestHeaders(req) });
  } catch {
    return res.status(503).json({ ok: false, code: "authentication_unavailable" });
  }
  if (!session) return res.status(401).json({ ok: false, code: "authentication_required" });

  // Telegram OIDC creates this synthetic email only after the signed ID token is verified.
  // The same Telegram account is the private administrator identity used by the CRM webhook.
  const adminTelegramIds = (process.env.MJL_ADMIN_TELEGRAM_IDS || process.env.TELEGRAM_CHAT_ID || "")
    .split(",").map((id) => id.trim()).filter((id) => /^\\d+$/.test(id));
  const telegramAccountId = /^telegram-(\\d+)@telegram\\.mjlfulfillment\\.invalid$/.exec(session.user.email || "")?.[1];
  if (!telegramAccountId || !adminTelegramIds.includes(telegramAccountId)) {
    return res.status(403).json({ ok: false, code: "admin_access_required" });
  }

  let sql: ReturnType<typeof createDatabase>;
  try {
    sql = createDatabase();
    await ensureSchema(sql);
  } catch {
    return res.status(503).json({ ok: false, code: "database_unavailable" });
  }

  if (req.method === "GET") {
    const url = new URL(req.url || "/api/admin", "https://mjlfulfillment.vercel.app");
    const requestedStatus = url.searchParams.get("status") || "all";
    const filter: LeadFilter = statuses.includes(requestedStatus as LeadStatus)
      ? requestedStatus as LeadStatus
      : "all";
    const offsetValue = Number(url.searchParams.get("offset") || 0);
    const offset = Number.isFinite(offsetValue) ? Math.max(0, Math.floor(offsetValue)) : 0;
    try {
      const [stats, page] = await Promise.all([
        getLeadStats(sql),
        listLeads(sql, filter, 10, offset)
      ]);
      return res.status(200).json({ ok: true, stats, leads: page.items, total: page.total, offset });
    } catch {
      return res.status(503).json({ ok: false, code: "database_unavailable" });
    }
  }

  const body = parseBody(req.body);
  const action = clean(body.action, 24);
  const leadId = clean(body.leadId, 24);
  if (!/^\d{1,18}$/.test(leadId)) {
    return res.status(400).json({ ok: false, code: "invalid_lead_id" });
  }

  try {
    if (action === "status") {
      const nextStatus = clean(body.status, 24) as LeadStatus;
      if (!statuses.includes(nextStatus)) {
        return res.status(400).json({ ok: false, code: "invalid_status" });
      }
      const updated = await updateLeadStatus(sql, leadId, nextStatus, `web:${session.user.id}`);
      if (!updated) return res.status(404).json({ ok: false, code: "lead_not_found" });
      return res.status(200).json({ ok: true, lead: updated });
    }

    if (action === "note") {
      const note = clean(body.note, 1000);
      if (!note) return res.status(400).json({ ok: false, code: "note_required" });
      const existing = await getLead(sql, leadId);
      if (!existing) return res.status(404).json({ ok: false, code: "lead_not_found" });
      const updated = await appendLeadNote(sql, leadId, note, `web:${session.user.id}`);
      if (!updated) return res.status(404).json({ ok: false, code: "lead_not_found" });
      return res.status(200).json({ ok: true, lead: updated });
    }

    if (action === "detail") {
      const lead = await getLead(sql, leadId);
      if (!lead) return res.status(404).json({ ok: false, code: "lead_not_found" });
      return res.status(200).json({ ok: true, lead });
    }

    return res.status(400).json({ ok: false, code: "invalid_action" });
  } catch {
    return res.status(503).json({ ok: false, code: "database_unavailable" });
  }
}
