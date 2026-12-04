import type { IncomingMessage, ServerResponse } from "node:http";

type ApiRequest = IncomingMessage;
type ApiResponse = ServerResponse & {
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
};

export default function handler(_req: ApiRequest, res: ApiResponse) {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Type", "application/json; charset=utf-8");

  return res.status(200).json({
    google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    yandex: false,
    magicLink: false,
    telegram: Boolean(
      (process.env.TELEGRAM_OIDC_CLIENT_ID || process.env.TELEGRAM_LOGIN_CLIENT_ID) &&
      (process.env.TELEGRAM_OIDC_CLIENT_SECRET || process.env.TELEGRAM_LOGIN_CLIENT_SECRET)
    )
  });
}
