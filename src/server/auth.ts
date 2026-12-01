import { Pool } from "@neondatabase/serverless";
import { betterAuth } from "better-auth";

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
  emailAndPassword: { enabled: false },
  socialProviders: googleConfigured
    ? {
        google: {
          clientId: process.env.GOOGLE_CLIENT_ID!,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET!
        }
      }
    : {},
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
