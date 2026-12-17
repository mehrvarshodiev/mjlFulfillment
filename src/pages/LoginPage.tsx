import { useEffect, useState } from "react";
import { ArrowLeft, LoaderCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, Navigate, useLocation } from "react-router-dom";
import { authClient } from "../auth/auth-client";
import { MjlLogo } from "../components/brand/MjlLogo";

type LoginLocationState = { from?: string };

export function LoginPage() {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const state = location.state as LoginLocationState | null;
  const { data: session, isPending: sessionPending } = authClient.useSession();
  const language = (i18n.resolvedLanguage || "ru").split("-")[0] ?? "ru";
  const localizedLanguages = new Set<string>(["en", "zh", "ky", "kk", "uz", "tg"]);
  const profilePath = localizedLanguages.has(language) ? `/${language}/userprofile` : "/userprofile";\n  const returnPath = state?.from || profilePath;
  const localizedLoginPath = localizedLanguages.has(language) ? `/${language}/login` : "/login";
  const providerError = new URLSearchParams(location.search).has("error");
  const [authMethods, setAuthMethods] = useState<{ google: boolean; yandex: boolean; telegram: boolean; magicLink: boolean } | null>(null);
  const [busyProvider, setBusyProvider] = useState<"google" | "telegram" | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch("/api/auth-status", { credentials: "same-origin", cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("Authentication status unavailable");
        return response.json() as Promise<{ google?: boolean; yandex?: boolean; telegram?: boolean; magicLink?: boolean }>;
      })
      .then((config) => {
        if (active) setAuthMethods({
          google: config.google === true,
          yandex: false,
          telegram: config.telegram === true,
          magicLink: false
        });
      })
      .catch(() => {
        if (active) setAuthMethods({ google: false, yandex: false, telegram: false, magicLink: false });
      });
    return () => { active = false; };
  }, []);

  if (!sessionPending && session) return <Navigate to={state?.from || profilePath} replace />;

  async function signInWithGoogle() {
    setError("");
    setBusyProvider("google");
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: returnPath,
        newUserCallbackURL: returnPath,
        errorCallbackURL: localizedLoginPath
      });
      if (result.error) {
        const details = result.error as { code?: unknown; message?: unknown; status?: unknown };
        const code = typeof details.code === "string" ? details.code : "OAUTH_REQUEST_FAILED";
        const message = typeof details.message === "string" ? details.message.slice(0, 180) : "";
        const status = typeof details.status === "number" ? ` (HTTP ${details.status})` : "";
        setError(`Google sign-in: ${code}${status}${message ? ` — ${message}` : ""}`);
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message.slice(0, 180) : "Unknown client error";
      setError(`Google sign-in request failed: ${message}`);
    } finally {
      setBusyProvider(null);
    }
  }

  async function signInWithTelegram() {
    setError("");
    setBusyProvider("telegram");
    try {
      const result = await authClient.signIn.social({
        provider: "telegram-oidc",
        scopes: ["openid", "profile"],
        callbackURL: returnPath,
        newUserCallbackURL: returnPath,
        errorCallbackURL: localizedLoginPath
      });
      if (result.error) {
        const details = result.error as { code?: unknown; message?: unknown; status?: unknown };
        const code = typeof details.code === "string" ? details.code : "TELEGRAM_OAUTH_REQUEST_FAILED";
        const message = typeof details.message === "string" ? details.message.slice(0, 180) : "";
        const status = typeof details.status === "number" ? ` (HTTP ${details.status})` : "";
        setError(`Telegram sign-in: ${code}${status}${message ? ` — ${message}` : ""}`);
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message.slice(0, 180) : "Unknown client error";
      setError(`Telegram sign-in request failed: ${message}`);
    } finally {
      setBusyProvider(null);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-page-glow" aria-hidden="true" />
      <div className="auth-page-top">
        <Link to="/" className="auth-back-link"><ArrowLeft size={16} />{t("auth.login.back")}</Link>
        <Link to="/" className="auth-brand" aria-label="MJL Fulfillment — home"><MjlLogo /></Link>
      </div>
      <section className="auth-card">
        <div className="auth-card-visual" aria-hidden="true">
          <div className="auth-orbit auth-orbit--one" />
          <div className="auth-orbit auth-orbit--two" />
          <div className="auth-visual-mark">MJL<span>.</span></div>
          <div className="auth-visual-caption">FULFILLMENT / CLIENT PORTAL</div>
          <div className="auth-visual-stats">
            <span><i />{t("auth.profile.receiving")}</span>
            <span><i />{t("auth.profile.labeling")}</span>
            <span><i />{t("auth.profile.dispatch")}</span>
          </div>
        </div>
        <div className="auth-card-content">
          <span className="auth-eyebrow">{t("auth.login.eyebrow")}</span>
          <h1>{t("auth.login.title")}</h1>
          <p className="auth-intro">{t("auth.login.description")}</p>

          {authMethods === null ? (
            <div className="auth-social-buttons" aria-live="polite" aria-busy="true">
              <div className="auth-social-button" aria-hidden="true">
                <LoaderCircle className="auth-spinner-icon" size={18} />
                {t("auth.login.sending")}
              </div>
            </div>
          ) : (
            <>
              <div className="auth-social-buttons" aria-label={t("auth.login.socialHeading")}>
                <button
                  className="auth-social-button auth-social-button--google"
                  type="button"
                  onClick={signInWithGoogle}
                  disabled={busyProvider !== null || !authMethods.google}
                  title={!authMethods.google ? t("auth.login.providerSetupRequired") : undefined}
                  aria-describedby={!authMethods.google ? "auth-google-status" : undefined}
                >
                  {busyProvider === "google" ? <LoaderCircle className="auth-spinner-icon" size={19} /> : <span className="auth-provider-mark auth-google-mark" aria-hidden="true">G</span>}
                  <span className="auth-provider-copy">
                    <strong>{t("auth.login.google")}</strong>
                    <small>{t("auth.login.googleHint")}</small>
                  </span>
                  {!authMethods.google && <span className="auth-provider-status" id="auth-google-status">{t("auth.login.notConfigured")}</span>}
                </button>
                <button
                  className="auth-social-button auth-social-button--yandex"
                  type="button"
                  disabled
                  title={t("auth.login.providerSetupRequired")}
                  aria-describedby="auth-yandex-status"
                >
                  <span className="auth-provider-mark auth-yandex-mark" aria-hidden="true">Я</span>
                  <span className="auth-provider-copy">
                    <strong>{t("auth.login.yandex")}</strong>
                    <small>{t("auth.login.yandexHint")}</small>
                  </span>
                  <span className="auth-provider-status" id="auth-yandex-status">{t("auth.login.notConfigured")}</span>
                </button>
                <button
                  className="auth-social-button auth-social-button--telegram"
                  type="button"
                  onClick={signInWithTelegram}
                  disabled={busyProvider !== null || !authMethods.telegram}
                  title={!authMethods.telegram ? t("auth.login.providerSetupRequired") : undefined}
                  aria-describedby={!authMethods.telegram ? "auth-telegram-status" : undefined}
                >
                  {busyProvider === "telegram" ? <LoaderCircle className="auth-spinner-icon" size={19} /> : <span className="auth-provider-mark auth-telegram-mark" aria-hidden="true">➤</span>}
                  <span className="auth-provider-copy">
                    <strong>{t("auth.login.telegram")}</strong>
                    <small>{t("auth.login.telegramHint")}</small>
                  </span>
                  {!authMethods.telegram && <span className="auth-provider-status" id="auth-telegram-status">{t("auth.login.notConfigured")}</span>}
                </button>
              </div>

              {!authMethods.google && !authMethods.telegram && (
                <p className="auth-error-message" role="status">{t("auth.login.providerUnavailable")}</p>
              )}
            </>
          )}

          {(error || providerError) && <p className="auth-error-message" role="alert">{error || t("auth.login.error")}</p>}
          <p className="auth-security-note">{t("auth.login.security")}</p>
          <p className="auth-security-note">{t("auth.login.accountCreation")}</p>
        </div>
      </section>
      <p className="auth-page-footer">© {new Date().getFullYear()} MJL FULFILLMENT · CLIENT PORTAL</p>
    </main>
  );
}
