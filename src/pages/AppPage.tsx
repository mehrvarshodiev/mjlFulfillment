import { useTranslation } from "react-i18next";
import { ArrowUpRight, Calculator, CircleUserRound, Headset, ShieldCheck, Smartphone } from "lucide-react";
import { Link } from "react-router-dom";
import { PWAInstallButton } from "../components/app/PWAInstallButton";

export function AppPage() {
  const { t } = useTranslation();
  const features = [
    { icon: CircleUserRound, key: "account" },
    { icon: Calculator, key: "quote" },
    { icon: Headset, key: "support" }
  ];
  return (
    <main className="app-install-page">
      <section className="app-install-hero section-wrap">
        <div className="app-install-copy">
          <span className="section-kicker">{t("appInstall.eyebrow")}</span>
          <h1>{t("appInstall.title")}</h1>
          <p>{t("appInstall.description")}</p>
          <div className="app-install-actions">
            <PWAInstallButton installLabel={t("appInstall.install")} guideLabel={t("appInstall.guide")} installedLabel={t("appInstall.installed")} />
            <Link to="/userprofile" className="button-secondary">{t("auth.profile.title")}<ArrowUpRight size={16}/></Link>
          </div>
          <div className="app-install-trust"><ShieldCheck size={16}/><span>{t("appInstall.privacy")}</span></div>
        </div>
        <div className="app-device-preview" aria-label="MJL Fulfillment mobile app preview">
          <div className="app-device-frame">
            <div className="app-device-status"><span>9:41</span><span>● ● ●</span></div>
            <div className="app-device-brand"><span className="app-device-logo">MJL</span><span>FULFILLMENT</span></div>
            <div className="app-device-greeting">{t("appInstall.eyebrow")}</div>
            <strong>{t("appInstall.title")}</strong>
            <div className="app-device-stat"><span className="app-package-glyph">M</span><span>{t("services.title")}</span></div>
            <div className="app-device-stat"><Calculator size={17}/><span>{t("appInstall.features.quote.title")}</span></div>
            <div className="app-device-stat"><CircleUserRound size={17}/><span>{t("appInstall.features.account.title")}</span></div>
            <div className="app-device-bottom"><span>mjlfulfillment.vercel.app</span><span className="app-device-dot"/></div>
          </div>
        </div>
      </section>
      <section className="app-install-features section-wrap">
        <div className="section-heading"><div><span className="section-kicker">MJL / MOBILE</span><h2>{t("appInstall.featuresTitle")}</h2></div></div>
        <div className="app-install-feature-grid">
          {features.map(({ icon: Icon, key }) => <article className="app-install-feature" key={key}>
            <Icon size={22} aria-hidden="true"/>
            <h3>{t(`appInstall.features.${key}.title`)}</h3>
            <p>{t(`appInstall.features.${key}.text`)}</p>
          </article>)}
        </div>
      </section>
      <section className="app-install-guide section-wrap" id="install-help">
        <div className="section-heading"><div><span className="section-kicker">{t("appInstall.guide")}</span><h2>{t("appInstall.install")}</h2></div></div>
        <div className="app-install-guide-grid">
          <article className="app-install-guide-card">
            <div className="app-install-guide-icon"><Smartphone size={22}/></div>
            <h3>{t("appInstall.android.title")}</h3><p>{t("appInstall.android.intro")}</p>
            <ol><li>{t("appInstall.android.steps.one")}</li><li>{t("appInstall.android.steps.two")}</li><li>{t("appInstall.android.steps.three")}</li></ol>
          </article>
          <article className="app-install-guide-card">
            <div className="app-install-guide-icon"><Smartphone size={22}/></div>
            <h3>{t("appInstall.ios.title")}</h3><p>{t("appInstall.ios.intro")}</p>
            <ol><li>{t("appInstall.ios.steps.one")}</li><li>{t("appInstall.ios.steps.two")}</li><li>{t("appInstall.ios.steps.three")}</li></ol>
          </article>
        </div>
        <p className="app-install-note"><ShieldCheck size={17}/>{t("appInstall.offline")}</p>
      </section>
    </main>
  );
}
