import { Pool } from "@neondatabase/serverless";
import { betterAuth } from "better-auth";
import { genericOAuth } from "better-auth/plugins";

const databaseUrl = process.env.DATABASE_URL;
const authSecret = process.env.BETTER_AUTH_SECRET;

if (!databaseUrl) throw new Error("DATABASE_URL is required for authentication.");
if (!authSecret || authSecret.length < 32) {
  throw new Error("BETTER_AUTH_SECRET must be set to a random value of at least 32 characters.");
}

const productionHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const deploymentHost = process.env.VERCEL_URL;
const branchHost = process.env.VERCEL_BRANCH_URL;
const isPreview = process.env.VERCEL_ENV === "preview";
const previewHost = branchHost || deploymentHost;

const baseURL =
  (isPreview && previewHost ? "https://" + previewHost : undefined) ||
  process.env.BETTER_AUTH_URL ||
  (productionHost ? "https://" + productionHost : undefined) ||
  "http://localhost:3000";

const previewOrigins = isPreview
  ? [branchHost, deploymentHost]
      .filter((host): host is string => Boolean(host))
      .map((host) => "https://" + host)
  : [];

const trustedOrigins = [
  baseURL,
  "https://mjlfulfillment.vercel.app",
  ...previewOrigins,
  ...(process.env.BETTER_AUTH_TRUSTED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
];

const database = new Pool({
  connectionString: databaseUrl,
  max: 5,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 10_000
});

const googleConfigured = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
// Reuse the BotFather OIDC credentials already used by the Telegram username-verification flow.
const telegramClientId = process.env.TELEGRAM_OIDC_CLIENT_ID || process.env.TELEGRAM_LOGIN_CLIENT_ID;
const telegramClientSecret = process.env.TELEGRAM_OIDC_CLIENT_SECRET || process.env.TELEGRAM_LOGIN_CLIENT_SECRET;
const telegramConfigured = Boolean(telegramClientId && telegramClientSecret);

export const auth = betterAuth({
  appName: "MJL Fulfillment",
  baseURL,
  basePath: "/api/auth",
  secret: authSecret,
  trustedOrigins,
  database,
  // Neon PostgreSQL auth tables use UUID primary keys with gen_random_uuid() defaults.
  advanced: {
    database: {
      generateId: false
    }
  },
  user: {
    additionalFields: {
      telegramUsername: {
        type: "string",
        required: false,
        input: false,
        fieldName: "telegram_username"
      }
    }
  },
  emailAndPassword: { enabled: false },
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!
        }
      }
    : {},
  plugins: telegramConfigured
    ? [
        genericOAuth({
          config: [
            {
              providerId: "telegram-oidc",
              clientId: telegramClientId!,
              clientSecret: telegramClientSecret!,
              discoveryUrl: "https://oauth.telegram.org/.well-known/openid-configuration",
              requireIdTokenVerification: true,
              redirectURI: `${baseURL}/api/auth/callback/telegram-oidc`,
              scopes: ["openid", "profile"],
              pkce: true,
              tokenEndpointAuth: { method: "client_secret_basic" },
              // Telegram puts profile claims in the verified ID token and has no UserInfo endpoint.
              // Better Auth verifies signature, issuer, audience and nonce before invoking this callback.
              getUserInfo: async (tokens) => {
                const idToken = tokens.idToken;
                const payloadPart = idToken?.split(".")[1];
                if (!payloadPart) return null;

                try {
                  const claims = JSON.parse(Buffer.from(payloadPart, "base64url").toString("utf8")) as {
                    sub?: unknown;
                    name?: unknown;
                    preferred_username?: unknown;
                    picture?: unknown;
                  };
                  if (typeof claims.sub !== "string" || !/^\d+$/.test(claims.sub)) return null;

                  const picture = typeof claims.picture === "string" ? claims.picture : undefined;
                  return {
                    id: claims.sub,
                    sub: claims.sub,
                    name: typeof claims.name === "string" ? claims.name : "",
                    preferred_username: typeof claims.preferred_username === "string"
                      ? claims.preferred_username
                      : "",
                    picture,
                    image: picture,
                    emailVerified: false
                  };
                } catch {
                  return null;
                }
              },
              mapProfileToUser: (profile) => {
                const telegramId = String(profile.sub ?? profile.id ?? "");
                if (!telegramId) throw new Error("Telegram did not return a stable account identifier.");
                const username = typeof profile.preferred_username === "string"
                  ? profile.preferred_username
                  : "";
                const fullName = typeof profile.name === "string" ? profile.name.trim() : "";
                const name = fullName || (username ? `@${username}` : `Telegram user ${telegramId}`);
                return {
                  email: `telegram-${telegramId}@telegram.mjlfulfillment.invalid`,
                  name,
                  telegramUsername: username || undefined,
                  image: typeof profile.picture === "string" ? profile.picture : undefined,
                  emailVerified: false
                };
              }
            }
          ]
        })
      ]
    : [],
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 8
  }
});
