import type { IncomingMessage, ServerResponse } from "node:http";
import { authHandler } from "../src/server/auth-handler.js";

// Better Auth consumes the raw request body itself.
export const config = {
  api: {
    bodyParser: false
  }
};

export default function handler(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || "/", "http://vercel.local");
  if (url.searchParams.get("__status") === "1") {
    res.setHeader("Cache-Control", "no-store, max-age=0");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.statusCode = 200;
    res.end(JSON.stringify({
      google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      yandex: false,
      magicLink: false,
      telegram: Boolean(
        (process.env.TELEGRAM_OIDC_CLIENT_ID || process.env.TELEGRAM_LOGIN_CLIENT_ID) &&
        (process.env.TELEGRAM_OIDC_CLIENT_SECRET || process.env.TELEGRAM_LOGIN_CLIENT_SECRET)
      )
    }));
    return;
  }
  return authHandler(req, res);
}
