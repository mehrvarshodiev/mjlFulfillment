export type AdminIdentity = {
  email?: string | null;
  emailVerified?: boolean;
  telegramUsername?: string | null;
};

const ADMIN_GOOGLE_EMAIL = "mehrvarshodiev2406@gmail.com";
const ADMIN_TELEGRAM_USERNAME = "mehrvar_01";

export function isAdminIdentity(user: AdminIdentity): boolean {
  const email = user.email?.trim().toLowerCase();
  if (user.emailVerified === true && email === ADMIN_GOOGLE_EMAIL) return true;

  const username = user.telegramUsername?.trim().replace(/^@/, "").toLowerCase();
  if (username === ADMIN_TELEGRAM_USERNAME) return true;

  const telegramId = /^telegram-(\\d+)@telegram\\.mjlfulfillment\\.invalid$/.exec(email || "")?.[1];
  const allowedIds = (process.env.MJL_ADMIN_TELEGRAM_IDS || "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => /^\\d+$/.test(id));

  return Boolean(telegramId && allowedIds.includes(telegramId));
}
