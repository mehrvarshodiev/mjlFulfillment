import type { IncomingMessage, ServerResponse } from "node:http";
import { toNodeHandler } from "better-auth/node";
import { neon } from "@neondatabase/serverless";
import { auth } from "./auth.js";

const handleAuth = toNodeHandler(auth.handler);

let telegramSchemaReady: Promise<void> | null = null;

function ensureTelegramUsernameColumn(): Promise<void> {
  if (!telegramSchemaReady) {
    const databaseUrl = process.env.DATABASE_URL;
    if (!databaseUrl) throw new Error("DATABASE_URL is required for authentication.");
    const sql = neon(databaseUrl);
    telegramSchemaReady = sql`ALTER TABLE "user" ADD COLUMN IF NOT EXISTS telegram_username TEXT`
      .then(() => undefined)
      .catch((error: unknown) => {
        telegramSchemaReady = null;
        throw error;
      });
  }
  return telegramSchemaReady;
}

export async function authHandler(req: IncomingMessage, res: ServerResponse) {
  const requestUrl = new URL(req.url || "/", "http://vercel.local");
  const authPathValues = requestUrl.searchParams.getAll("__auth_path");
  const rewrittenAuthPath = authPathValues[0] ?? null;

  if (authPathValues.length > 1) {
    res.statusCode = 400;
    res.end("Invalid authentication route");
    return;
  }

  if (rewrittenAuthPath !== null) {
    const segments = rewrittenAuthPath.split("/");
    if (
      !rewrittenAuthPath ||
      rewrittenAuthPath.startsWith("/") ||
      segments.some((segment) => !segment || segment === "." || segment === "..")
    ) {
      res.statusCode = 400;
      res.end("Invalid authentication route");
      return;
    }

    requestUrl.searchParams.delete("__auth_path");
    req.url = `/api/auth/${rewrittenAuthPath}${requestUrl.search}`;
  }

  const path = (req.url || "").split("?")[0] || "/";
  const startedAt = Date.now();

  res.on("finish", () => {
    // Never log request bodies, cookies, OAuth codes, tokens, or query strings.
    console.info("[mjl-auth-request]", JSON.stringify({
      method: req.method || "UNKNOWN",
      path,
      status: res.statusCode,
      durationMs: Date.now() - startedAt
    }));
  });

  try {
    await ensureTelegramUsernameColumn();
    await handleAuth(req, res);
  } catch (error) {
    const candidate = error instanceof Error ? error : new Error("Unknown authentication handler error");
    console.error("[mjl-auth-handler-error]", JSON.stringify({
      method: req.method || "UNKNOWN",
      path,
      name: candidate.name,
      message: candidate.message.slice(0, 240)
    }));
    if (!res.headersSent) {
      res.statusCode = 500;
      res.end("Authentication request failed");
    }
  }
}
