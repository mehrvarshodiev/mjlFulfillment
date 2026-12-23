import type { IncomingMessage, ServerResponse } from "node:http";
import { neon } from "@neondatabase/serverless";

type Request = IncomingMessage;
type Response = ServerResponse & { status: (code: number) => Response; json: (body: unknown) => void };

export default async function handler(req: Request, res: Response) {
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, code: "method_not_allowed" });
  }
  const slug = typeof req.url === "string"
    ? new URL(req.url, "https://mjlfulfillment.vercel.app").searchParams.get("slug")?.trim().toLowerCase() || ""
    : "";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return res.status(400).json({ ok: false, code: "invalid_slug" });
  const databaseUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!databaseUrl) return res.status(503).json({ ok: false, code: "database_unavailable" });
  try {
    const sql = neon(databaseUrl);
    const rows = await sql`SELECT slug,title,description,body,seo_title,seo_description,updated_at
      FROM mjl_content_pages WHERE slug=${slug} AND published=TRUE LIMIT 1`;
    if (!rows[0]) return res.status(404).json({ ok: false, code: "page_not_found" });
    return res.status(200).json({ ok: true, page: rows[0] });
  } catch {
    return res.status(503).json({ ok: false, code: "content_unavailable" });
  }
}
