import type { IncomingMessage, ServerResponse } from "node:http";
import { toNodeHandler } from "better-auth/node";
import { auth } from "../src/server/auth.js";

// Better Auth consumes the raw request body itself.
export const config = {
  api: {
    bodyParser: false
  }
};

const handleAuth = toNodeHandler(auth.handler);

export default async function authHandler(req: IncomingMessage, res: ServerResponse) {
  // Vercel's file-based Functions router does not support catch-all files in
  // non-Next.js projects. vercel.json rewrites /api/auth/:path* here and
  // carries the original path in __auth_path.
  const rewrittenUrl = new URL(req.url || "/", "http://vercel.local");
  const authPath = rewrittenUrl.searchParams.get("__auth_path");

  if (!authPath || authPath.split("/").some((segment) => segment === "." || segment === "..")) {
    res.statusCode = 400;
    res.end("Invalid authentication route");
    return;
  }

  rewrittenUrl.searchParams.delete("__auth_path");
  req.url = "/api/auth/" + authPath + rewrittenUrl.search;

  const path = req.url.split("?")[0] || "/api/auth";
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
