import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, ArrowUpRight, CheckCircle2, LoaderCircle, Mail } from "lucide-react";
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
  const profilePath = localizedLanguages.has(language) ? `/${language}/userprofile` : "/userprofile";
  const localizedLoginPath = localizedLanguages.has(language) ? `/${language}/login` : "/login";
  const providerError = new URLSearchParams(location.search).has("error");
  const [authMethods, setAuthMethods] = useState<{ google: boolean; yandex: boolean; telegram: boolean; magicLink: boolean } | null>(null);
  const [email, setEmail] = useState("");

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
          yandex: config.yandex === true,
          telegram: config.telegram === true,
          magicLink: config.magicLink === true
        });
      })
      .catch(() => {
        if (active) setAuthMethods({ google: false, yandex: false, telegram: false, magicLink: false });
      });
    return () => { active = false; };
  }, []);
  const [busy, setBusy] = useState<"google" | "yandex" | "telegram" | "email" | null>(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [validationError, setValidationError] = useState("");

  if (!sessionPending && session) return <Navigate to={state?.from || profilePath} replace />;

  async function signInWithGoogle() {
    setError("");
    setBusy("google");
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: profilePath,
        errorCallbackURL: localizedLoginPath
      });
      if (result.error) {
        const details = result.error as { code?: unknown; message?: unknown; status?: unknown; statusText?: unknown };
        const code = typeof details.code === "string" ? details.code : "OAUTH_REQUEST_FAILED";
        const message = typeof details.message === "string" ? details.message.slice(0, 180) : "";
        const status = typeof details.status === "number" ? ` (HTTP ${details.status})` : "";
        setError(`Google sign-in: ${code}${status}${message ? ` — ${message}` : ""}`);
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message.slice(0, 180) : "Unknown client error";
      setError(`Google sign-in request failed: ${message}`);
    } finally {
      setBusy(null);
    }
  }

  async function signInWithYandex() {
    setError("");
    setBusy("yandex");
    try {
      const result = await authClient.signIn.social({
        provider: "yandex",
        callbackURL: profilePath,
        errorCallbackURL: localizedLoginPath,
        newUserCallbackURL: profilePath
      });
      if (result.error) setError(t("auth.login.error"));
    } catch {
      setError(t("auth.login.providerUnavailable"));
    } finally {
      setBusy(null);
    }
  }

  async function signInWithTelegram() {
    setError("");
    setBusy("telegram");
    try {
      const result = await authClient.signIn.social({
        provider: "telegram-oidc",
        callbackURL: profilePath,
        errorCallbackURL: localizedLoginPath,
        newUserCallbackURL: profilePath,
        scopes: ["openid", "profile"]
      });
      if (result.error) setError(t("auth.login.error"));
    } catch {
      setError(t("auth.login.providerUnavailable"));
    } finally {
      setBusy(null);
    }
  }

  async function sendMagicLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setValidationError("");
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setValidationError(t("auth.login.emailRequired"));
      return;
    }
    setBusy("email");
    try {
      const result = await authClient.signIn.magicLink({
        email: normalizedEmail,
        callbackURL: profilePath,
        newUserCallbackURL: profilePath,
        errorCallbackURL: localizedLoginPath
      });
      if (result.error) {
        setError(t("auth.login.error"));
      } else {
        setSent(true);
      }
    } catch {
      setError(t("auth.login.error"));
    } finally {
      setBusy(null);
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

          {sent ? (
            <div className="auth-success-state" role="status">
              <span className="auth-success-icon"><CheckCircle2 size={26} /></span>
              <h2>{t("auth.login.sentTitle")}</h2>
              <p>{t("auth.login.sentDescription")}</p>
              <strong className="auth-sent-email">{email.trim()}</strong>
              <button className="auth-text-button" type="button" onClick={() => setSent(false)}>{t("auth.login.sendAgain")}</button>
            </div>
          ) : (
            <>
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
                      disabled={busy !== null || !authMethods.google}
                      title={!authMethods.google ? t("auth.login.providerSetupRequired") : undefined}
                      aria-describedby={!authMethods.google ? "auth-google-status" : undefined}
                    >
                      {busy === "google" ? <LoaderCircle className="auth-spinner-icon" size={19} /> : <span className="auth-provider-mark auth-google-mark" aria-hidden="true">G</span>}
                      <span className="auth-provider-copy">
                        <strong>{t("auth.login.google")}</strong>
                        <small>{t("auth.login.googleHint")}</small>
                      </span>
                      {!authMethods.google && <span className="auth-provider-status" id="auth-google-status">{t("auth.login.notConfigured")}</span>}
                    </button>
                    <button
                      className="auth-social-button auth-social-button--yandex"
                      type="button"
                      onClick={signInWithYandex}
                      disabled={busy !== null || !authMethods.yandex}
                      title={!authMethods.yandex ? t("auth.login.providerSetupRequired") : undefined}
                      aria-describedby={!authMethods.yandex ? "auth-yandex-status" : undefined}
                    >
                      {busy === "yandex" ? <LoaderCircle className="auth-spinner-icon" size={19} /> : <span className="auth-provider-mark auth-yandex-mark" aria-hidden="true">Я</span>}
                      <span className="auth-provider-copy">
                        <strong>{t("auth.login.yandex")}</strong>
                        <small>{t("auth.login.yandexHint")}</small>
                      </span>
                      {!authMethods.yandex && <span className="auth-provider-status" id="auth-yandex-status">{t("auth.login.notConfigured")}</span>}
                    </button>
                    <button
                      className="auth-social-button auth-social-button--telegram"
                      type="button"
                      onClick={signInWithTelegram}
                      disabled={busy !== null || !authMethods.telegram}
                      title={!authMethods.telegram ? t("auth.login.providerSetupRequired") : undefined}
                      aria-describedby={!authMethods.telegram ? "auth-telegram-status" : undefined}
                    >
                      {busy === "telegram" ? <LoaderCircle className="auth-spinner-icon" size={19} /> : <span className="auth-provider-mark auth-telegram-mark" aria-hidden="true">➤</span>}
                      <span className="auth-provider-copy">
                        <strong>{t("auth.login.telegram")}</strong>
                        <small>{t("auth.login.telegramHint")}</small>
                      </span>
                      {!authMethods.telegram && <span className="auth-provider-status" id="auth-telegram-status">{t("auth.login.notConfigured")}</span>}
                    </button>
                  </div>

                  {authMethods.magicLink && (
                    <>
                      <div className="auth-divider"><span>{t("auth.login.divider")}</span></div>
                      <form className="auth-email-form" onSubmit={sendMagicLink}>
                <label htmlFor="auth-email">{t("auth.login.emailLabel")}</label>
                <div className={validationError ? "auth-input-wrap has-error" : "auth-input-wrap"}>
                  <Mail size={17} aria-hidden="true" />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    required
                    maxLength={254}
                    value={email}
                    onChange={(event) => { setEmail(event.target.value); setValidationError(""); }}
                    placeholder={t("auth.login.emailPlaceholder")}
                    aria-invalid={Boolean(validationError)}
                    aria-describedby={validationError ? "auth-email-error" : undefined}
                  />
                </div>
                {validationError && <p className="auth-field-error" id="auth-email-error">{validationError}</p>}
                <button className="auth-submit-button" type="submit" disabled={busy !== null}>
                  {busy === "email" ? <><LoaderCircle className="auth-spinner-icon" size={17} />{t("auth.login.sending")}</> : <>{t("auth.login.submit")}<ArrowUpRight size={17} /></>}
                </button>
                      </form>
                    </>
                  )}

                  {!authMethods.google && !authMethods.yandex && !authMethods.telegram && !authMethods.magicLink && (
                    <p className="auth-error-message" role="status">{t("auth.login.providerUnavailable")}</p>
                  )}
                </>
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
