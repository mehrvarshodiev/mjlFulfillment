import { useEffect, useState, type FormEvent } from "react";
import { ArrowUpRight, BadgeCheck, Building2, Check, ChevronRight, CircleUserRound, Clock3, LogOut, Mail, PackageCheck, Save, ShieldCheck, Truck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import { authClient } from "../auth/auth-client";
import "../styles/portal-records.css";

type Marketplace = "wildberries" | "ozon";
type FulfillmentModel = "FBO" | "FBS";
type PortalShipment = { id: string; reference: string; title: string; marketplace: string; fulfillment_model: string; items_count: number; status: string; tracking_code: string; created_at: string };
type PortalInvoice = { id: string; invoice_number: string; description: string; amount: string; currency: string; status: string; due_date: string | null; created_at: string };
type CustomerProfile = {
  contactName: string;
  companyName: string;
  inn: string;
  phone: string;
  telegram: string;
  telegramVerified: boolean;
  marketplaces: Marketplace[];
  fulfillmentModel: FulfillmentModel;
};

const emptyProfile: CustomerProfile = {
  contactName: "",
  companyName: "",
  inn: "",
  phone: "",
  telegram: "",
  telegramVerified: false,
  marketplaces: [],
  fulfillmentModel: "FBO"
};

function getInitials(name: string, email: string): string {
  const source = name.trim() || email.split("@")[0] || "MJL";
  return source.split(/[\s._-]+/).filter(Boolean).slice(0, 2).map((part) => part[0]!.toUpperCase()).join("");
}

function normalizeProfile(value: unknown): CustomerProfile {
  if (!value || typeof value !== "object") return emptyProfile;
  const row = value as Partial<CustomerProfile>;
  return {
    contactName: typeof row.contactName === "string" ? row.contactName : "",
    companyName: typeof row.companyName === "string" ? row.companyName : "",
    inn: typeof row.inn === "string" ? row.inn : "",
    phone: typeof row.phone === "string" ? row.phone : "",
    telegram: typeof row.telegram === "string" ? row.telegram : "",
    telegramVerified: row.telegramVerified === true,
    marketplaces: Array.isArray(row.marketplaces)
      ? row.marketplaces.filter((item): item is Marketplace => item === "wildberries" || item === "ozon")
      : [],
    fulfillmentModel: row.fulfillmentModel === "FBS" ? "FBS" : "FBO"
  };
}

export function UserProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const [profile, setProfile] = useState<CustomerProfile>(emptyProfile);
  const [portalShipments, setPortalShipments] = useState<PortalShipment[]>([]);
  const [portalInvoices, setPortalInvoices] = useState<PortalInvoice[]>([]);
  const [portalLoading, setPortalLoading] = useState(true);
  const [portalError, setPortalError] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const [feedback, setFeedback] = useState<"saved" | "loadError" | "saveError" | "required" | "">("");
  const [linkedProviders, setLinkedProviders] = useState<string[]>([]);
  const [telegramCandidate, setTelegramCandidate] = useState("");
  const [telegramBusy, setTelegramBusy] = useState(false);
  const [telegramMessage, setTelegramMessage] = useState<"verified" | "failed" | "cancelled" | "mismatch" | "alreadyLinked" | "">("");

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch("/api/customer-profile", { credentials: "include", cache: "no-store" });
        const result = await response.json() as { ok?: boolean; profile?: unknown };
        if (!response.ok || !result.ok) throw new Error("profile_load_failed");
        if (active) {
          const loadedProfile = normalizeProfile(result.profile);
          setProfile(loadedProfile);
          setTelegramCandidate(loadedProfile.telegram ? `@${loadedProfile.telegram}` : "");
        }
      } catch {
        if (active) setFeedback("loadError");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/customer-portal", { credentials: "include", cache: "no-store" })
      .then(async (response) => {
        const result = await response.json() as { ok?: boolean; shipments?: PortalShipment[]; invoices?: PortalInvoice[] };
        if (!response.ok || !result.ok) throw new Error("portal_load_failed");
        if (active) {
          setPortalShipments(Array.isArray(result.shipments) ? result.shipments : []);
          setPortalInvoices(Array.isArray(result.invoices) ? result.invoices : []);
        }
      })
      .catch(() => { if (active) setPortalError(true); })
      .finally(() => { if (active) setPortalLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const verification = params.get("telegramVerification");
    const username = (params.get("telegramUsername") || "").replace(/^@/, "").toLowerCase();
    if (!verification) return;

    params.delete("telegramVerification");
    params.delete("telegramUsername");
    const query = params.toString();
    window.history.replaceState(
      window.history.state,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`
    );

    if (verification !== "success" || !/^[a-z][a-z0-9_]{4,31}$/.test(username)) {
      setTelegramMessage(verification === "cancelled" ? "cancelled" : verification === "mismatch" ? "mismatch" : "failed");
      return;
    }

    let active = true;
    setTelegramBusy(true);
    fetch("/api/telegram-link", { method: "POST", credentials: "include" })
      .then(async (response) => {
        const result = await response.json() as { ok?: boolean; code?: string; telegram?: string; verified?: boolean };
        if (!response.ok || !result.ok) {
          if (result.code === "telegram_already_linked") throw new Error("alreadyLinked");
          throw new Error("failed");
        }
        if (active) {
          const profileResponse = await fetch("/api/customer-profile", { credentials: "include", cache: "no-store" });
          const profileResult = await profileResponse.json() as { ok?: boolean; profile?: unknown };
          if (!profileResponse.ok || !profileResult.ok) throw new Error("failed");
          const linkedProfile = normalizeProfile(profileResult.profile);
          setProfile(linkedProfile);
          setTelegramCandidate(`@${linkedProfile.telegram || result.telegram || username}`);
          setTelegramMessage("verified");
        }
      })
      .catch((error: unknown) => {
        if (active) setTelegramMessage(error instanceof Error && error.message === "alreadyLinked" ? "alreadyLinked" : "failed");
      })
      .finally(() => { if (active) setTelegramBusy(false); });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadAccounts() {
      try {
        const result = await authClient.listAccounts();
        if (active && result.data) {
          const methods = result.data.map((account: { providerId: string }) => account.providerId);
          setLinkedProviders([...new Set<string>(methods)]);
        }
      } catch {
        if (active) setLinkedProviders([]);
      }
    }
    void loadAccounts();
    return () => { active = false; };
  }, []);

  function update<K extends keyof CustomerProfile>(key: K, value: CustomerProfile[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
    if (feedback) setFeedback("");
  }

  function beginTelegramLink() {
    const username = telegramCandidate.trim().replace(/^@/, "").toLowerCase();
    if (!/^[a-z][a-z0-9_]{4,31}$/.test(username)) {
      setTelegramMessage("failed");
      return;
    }
    setTelegramMessage("");
    const params = new URLSearchParams({ username, returnTo: window.location.pathname });
    window.location.assign(`/api/telegram-auth?${params.toString()}`);
  }

  function toggleMarketplace(marketplace: Marketplace) {
    const next = profile.marketplaces.includes(marketplace)
      ? profile.marketplaces.filter((item) => item !== marketplace)
      : [...profile.marketplaces, marketplace];
    update("marketplaces", next);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback("");
    if (!profile.contactName.trim() || !profile.companyName.trim() || !profile.phone.trim() || profile.marketplaces.length === 0) {
      setFeedback("required");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/customer-profile", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(profile)
      });
      const result = await response.json() as { ok?: boolean; profile?: unknown };
      if (!response.ok || !result.ok) throw new Error("profile_save_failed");
      setProfile(normalizeProfile(result.profile));
      setFeedback("saved");
    } catch {
      setFeedback("saveError");
    } finally {
      setSaving(false);
    }
  }

  async function signOut() {
    setSigningOut(true);
    setSignOutError(false);
    try {
      const result = await authClient.signOut();
      if (result.error) {
        setSignOutError(true);
        return;
      }
      navigate("/login", { replace: true });
    } catch {
      setSignOutError(true);
    } finally {
      setSigningOut(false);
    }
  }

  const userName = session?.user.name || session?.user.email?.split("@")[0] || "MJL";
  const userEmail = session?.user.email || "";
  const avatar = session?.user.image;
  const telegramUsername = (session?.user as { telegramUsername?: string } | undefined)?.telegramUsername;
  const isAdmin = (
    session?.user.emailVerified === true &&
    session.user.email?.trim().toLowerCase() === "mehrvarshodiev2406@gmail.com"
  ) || telegramUsername?.trim().replace(/^@/, "").toLowerCase() === "mehrvar_01";
  const providerLabels: Record<string, string> = {
    email: t("auth.profile.linkedEmail"),
    credential: t("auth.profile.linkedEmail"),
    "magic-link": t("auth.profile.linkedEmail"),
    google: t("auth.profile.linkedGoogle"),
    "telegram-oidc": t("auth.login.telegram", "Telegram"),
    yandex: t("auth.profile.linkedYandex")
  };

  return (
    <main className="profile-page section-wrap">
      <div className="profile-page-heading">
        <div>
          <span className="section-kicker">{t("auth.profile.eyebrow")}</span>
          <h1>{t("auth.profile.title")}</h1>
          <p>{t("auth.profile.description")}</p>
        </div>
        <Link to="/services#calculator" className="profile-heading-cta">{t("auth.profile.createQuote")}<ArrowUpRight size={17} /></Link>
      </div>

      <section className="profile-identity-card">
        <div className="profile-identity-main">
          {avatar
            ? <img src={avatar} alt="" className="profile-avatar" referrerPolicy="no-referrer" />
            : <span className="profile-avatar profile-avatar--initials">{getInitials(userName, userEmail)}</span>}
          <div className="profile-identity-copy">
            <h2>{userName}</h2>
            <span><Mail size={14} />{userEmail.endsWith("@telegram.mjlfulfillment.invalid") ? t("auth.login.telegram", "Telegram") : userEmail}</span>
          </div>
        </div>
        <div className={session?.user.emailVerified ? "profile-verification is-verified" : "profile-verification"}>
          {session?.user.emailVerified ? <BadgeCheck size={16} /> : <ShieldCheck size={16} />}
          {session?.user.emailVerified ? t("auth.profile.verified") : t("auth.profile.unverified")}
        </div>
      </section>

      <div className="profile-content-grid">
        <div className="profile-main-column">
          <section className="profile-panel">
            <div className="profile-panel-heading">
              <span className="profile-panel-icon"><Building2 size={19} /></span>
              <div><h2>{t("auth.profile.accountData")}</h2><p>{t("auth.profile.description")}</p></div>
            </div>

            {loading ? (
              <div className="profile-loading"><span className="auth-spinner" />{t("auth.profile.loading")}</div>
            ) : (
              <form className="profile-form" onSubmit={saveProfile}>
                <label className="profile-field">
                  <span>{t("auth.profile.contactName")} <i>*</i></span>
                  <input required autoComplete="name" maxLength={160} value={profile.contactName} onChange={(event) => update("contactName", event.target.value)} />
                </label>
                <label className="profile-field">
                  <span>{t("auth.profile.companyName")} <i>*</i></span>
                  <input required autoComplete="organization" maxLength={180} value={profile.companyName} onChange={(event) => update("companyName", event.target.value)} />
                </label>
                <label className="profile-field">
                  <span>{t("auth.profile.inn")} <small>{t("auth.profile.innHint")}</small></span>
                  <input inputMode="numeric" autoComplete="off" maxLength={12} value={profile.inn} onChange={(event) => update("inn", event.target.value.replace(/\D/g, "").slice(0, 12))} />
                </label>
                <label className="profile-field">
                  <span>{t("auth.profile.phone")} <i>*</i></span>
                  <input type="tel" autoComplete="tel" maxLength={40} value={profile.phone} onChange={(event) => update("phone", event.target.value)} />
                </label>
                <div className="profile-field profile-field--full">
                  <label htmlFor="profile-telegram-candidate">
                    <span>{t("auth.profile.telegram")} <small>{t("auth.profile.telegramHint")}</small></span>
                    <input
                      id="profile-telegram-candidate"
                      autoComplete="off"
                      maxLength={40}
                      value={telegramCandidate}
                      onChange={(event) => setTelegramCandidate(event.target.value)}
                      placeholder="@username"
                    />
                  </label>
                  <div className="profile-telegram-actions">
                    <button type="button" className="contacts-telegram-verify" onClick={beginTelegramLink} disabled={telegramBusy || saving}>
                      {telegramBusy ? <LoaderCircleIcon /> : <ShieldCheck size={15} />}
                      {telegramBusy ? t("auth.profile.saving") : t("auth.profile.telegramVerify", "Подтвердить Telegram")}
                    </button>
                    {profile.telegramVerified && profile.telegram && (
                      <span className="profile-verification is-verified"><BadgeCheck size={14} />@{profile.telegram} · {t("auth.profile.telegramVerified", "Подтверждён")}</span>
                    )}
                  </div>
                  {telegramMessage && (
                    <p className={telegramMessage === "verified" ? "profile-feedback is-success" : "profile-feedback is-error"} role="status">
                      {telegramMessage === "verified" ? t("auth.profile.telegramVerified", "Telegram подтверждён и привязан")
                        : telegramMessage === "alreadyLinked" ? t("auth.profile.telegramAlreadyLinked", "Этот Telegram уже привязан к другому аккаунту")
                        : telegramMessage === "cancelled" ? t("auth.profile.telegramCancelled", "Проверка отменена")
                        : telegramMessage === "mismatch" ? t("auth.profile.telegramMismatch", "Username не совпадает с аккаунтом Telegram")
                        : t("auth.profile.telegramFailed", "Не удалось подтвердить Telegram. Попробуйте ещё раз.")}
                    </p>
                  )}
                </div>

                <div className="profile-field profile-field--full">
                  <span>{t("auth.profile.marketplaces")} <small>{t("auth.profile.marketplaceHint")}</small></span>
                  <div className="profile-choice-row">
                    <label className={profile.marketplaces.includes("wildberries") ? "profile-choice is-selected" : "profile-choice"}>
                      <input type="checkbox" checked={profile.marketplaces.includes("wildberries")} onChange={() => toggleMarketplace("wildberries")} />
                      <span className="profile-choice-check">{profile.marketplaces.includes("wildberries") && <Check size={13} />}</span>
                      <strong>{t("auth.profile.wildberries")}</strong>
                    </label>
                    <label className={profile.marketplaces.includes("ozon") ? "profile-choice is-selected" : "profile-choice"}>
                      <input type="checkbox" checked={profile.marketplaces.includes("ozon")} onChange={() => toggleMarketplace("ozon")} />
                      <span className="profile-choice-check">{profile.marketplaces.includes("ozon") && <Check size={13} />}</span>
                      <strong>{t("auth.profile.ozon")}</strong>
                    </label>
                  </div>
                </div>

                <div className="profile-field profile-field--full">
                  <span>{t("auth.profile.fulfillmentModel")}</span>
                  <div className="profile-choice-row">
                    {(["FBO", "FBS"] as const).map((model) => (
                      <label key={model} className={profile.fulfillmentModel === model ? "profile-choice is-selected" : "profile-choice"}>
                        <input type="radio" name="fulfillmentModel" checked={profile.fulfillmentModel === model} onChange={() => update("fulfillmentModel", model)} />
                        <span className="profile-choice-check">{profile.fulfillmentModel === model && <Check size={13} />}</span>
                        <strong>{t(model === "FBO" ? "auth.profile.fbo" : "auth.profile.fbs")}</strong>
                      </label>
                    ))}
                  </div>
                </div>

                {feedback && (
                  <p className={feedback === "saved" ? "profile-feedback is-success" : "profile-feedback is-error"} role={feedback === "saved" ? "status" : "alert"}>
                    {t("auth.profile." + feedback)}
                  </p>
                )}

                <div className="profile-form-actions">
                  <button className="auth-submit-button profile-save-button" type="submit" disabled={saving}>
                    {saving ? <><LoaderCircleIcon />{t("auth.profile.saving")}</> : <><Save size={16} />{t("auth.profile.save")}</>}
                  </button>
                </div>
              </form>
            )}
          </section>

          <section className="profile-panel profile-shipments-panel">
            <div className="profile-panel-heading">
              <span className="profile-panel-icon"><PackageCheck size={19} /></span>
              <div><h2>{t("auth.profile.shipments")}</h2><p>{t("auth.profile.shipmentsDescription")}</p></div>
            </div>
            {portalLoading ? (
              <div className="profile-shipment-empty"><span className="auth-spinner" /><p>{t("auth.profile.loading")}</p></div>
            ) : portalError ? (
              <div className="profile-shipment-empty"><h3>Не удалось загрузить историю</h3><p>Обновите страницу или попробуйте позже.</p></div>
            ) : portalShipments.length === 0 ? (
              <div className="profile-shipment-empty">
                <span className="profile-shipment-illustration"><Truck size={25} /></span>
                <h3>{t("auth.profile.emptyHistory")}</h3>
                <p>{t("auth.profile.emptyHistoryHint")}</p>
                <Link to="/services#calculator" className="profile-empty-cta">{t("auth.profile.createQuote")}<ChevronRight size={16} /></Link>
              </div>
            ) : (
              <div className="portal-record-list">
                {portalShipments.map((item) => <article className="portal-record" key={item.id}>
                  <div><strong>{item.reference}</strong><span>{item.title}</span><small>{item.marketplace} · {item.fulfillment_model} · {item.items_count} ед.</small></div>
                  <div className="portal-record-meta"><b>{({created:"Создано",received:"Принято",processing:"В обработке",ready:"Готово",dispatched:"Отправлено",delivered:"Доставлено",cancelled:"Отменено"} as Record<string,string>)[item.status] || item.status}</b>{item.tracking_code && <small>Трек: {item.tracking_code}</small>}</div>
                </article>)}
              </div>
            )}
            <div className="portal-invoices">
              <h3>Счета и оплаты</h3>
              {portalInvoices.length === 0 ? <p>Выставленных счетов пока нет.</p> : portalInvoices.map((item) => <article className="portal-record" key={item.id}>
                <div><strong>{item.invoice_number || "Счёт"}</strong><span>{item.description}</span><small>{item.due_date ? `Оплатить до: ${item.due_date}` : "Без срока оплаты"}</small></div>
                <div className="portal-record-meta"><b>{Number(item.amount).toLocaleString("ru-RU")} {item.currency}</b><small>{({draft:"Черновик",sent:"Выставлен",paid:"Оплачен",overdue:"Просрочен",cancelled:"Отменён"} as Record<string,string>)[item.status] || item.status}</small></div>
              </article>)}
            </div>
          </section>
        </div>

        <aside className="profile-side-column">
          <section className="profile-panel profile-account-panel">
            <div className="profile-panel-heading">
              <span className="profile-panel-icon"><CircleUserRound size={19} /></span>
              <div><h2>{t("auth.profile.accountSettings")}</h2><p>{t("auth.profile.accountNote")}</p></div>
            </div>
            {isAdmin && (
              <Link to="/admin" className="profile-heading-cta profile-admin-entry">
                <ShieldCheck size={16} /> Открыть панель администратора <ArrowUpRight size={16} />
              </Link>
            )}
            <div className="profile-linked-methods">
              <strong>{t("auth.profile.linkedMethods")}</strong>
              {linkedProviders.map((provider) => (
                <div className="profile-linked-method" key={provider}>
                  <span className={"profile-provider-mark profile-provider-mark--" + provider}>{provider === "google" ? "G" : provider === "yandex" ? "Я" : <Mail size={15} />}</span>
                  <span>{providerLabels[provider] || provider}</span>
                  <BadgeCheck size={15} className="profile-provider-check" />
                </div>
              ))}
            </div>
            {signOutError && <p className="profile-feedback is-error" role="alert">{t("auth.login.error")}</p>}
            <button type="button" className="profile-signout-button" onClick={signOut} disabled={signingOut}>
              {signingOut ? <span className="auth-spinner auth-spinner--small" /> : <LogOut size={16} />}
              {signingOut ? t("auth.profile.saving") : t("auth.profile.signOut")}
            </button>
          </section>
          <div className="profile-security-card">
            <span><ShieldCheck size={19} /></span>
            <strong>MJL FULFILLMENT</strong>
            <p>{t("auth.profile.accountNote")}</p>
            <small><Clock3 size={13} />{t("auth.profile.memberSince")}</small>
          </div>
        </aside>
      </div>
    </main>
  );
}

function LoaderCircleIcon() {
  return <span className="auth-spinner auth-spinner--small" aria-hidden="true" />;
}
