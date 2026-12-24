import type { IncomingMessage, ServerResponse } from "node:http";
import { neon } from "@neondatabase/serverless";

type Request = IncomingMessage;
type Response = ServerResponse & { status: (code: number) => Response; json: (body: unknown) => void };
const locales = ["ru", "en", "zh", "ky", "kk", "uz", "tg"];

export default async function handler(req: Request, res: Response) {
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, code: "method_not_allowed" });
  }
  const url = new URL(req.url || "/api/site-content", "https://mjlfulfillment.vercel.app");
  const locale = url.searchParams.get("locale") || "ru";
  if (!locales.includes(locale)) return res.status(400).json({ ok: false, code: "invalid_locale" });
  const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!databaseUrl) return res.status(200).json({ ok: true, pages: {} });
  try {
    const sql = neon(databaseUrl);
    const rows = await sql`SELECT page_key, content FROM mjl_site_content
      WHERE locale=${locale} AND published=TRUE`;
    const pages: Record<string, unknown> = {};
    for (const row of rows) {
      if (typeof row.page_key === "string" && row.content && typeof row.content === "object" && !Array.isArray(row.content)) {
        pages[row.page_key] = row.content;
      }
    }
    return res.status(200).json({ ok: true, pages });
  } catch {
    // A content table is created on first admin save. A missing table must not break public pages.
    return res.status(200).json({ ok: true, pages: {} });
  }
}
