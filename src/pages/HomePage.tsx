import { ArrowDown, ArrowUpRight, Boxes, Calculator, Check, ClipboardCheck, ClipboardList, FileText, PackageCheck, ScanLine, Truck, Warehouse } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { WarehouseProof, LeadMagnet, SellerFaq } from "../components/marketing/CommercialSections";

export function HomePage() {
  const { t } = useTranslation();
  const services = [
    { icon: PackageCheck, title: t("services.receiving"), detail: t("home.serviceStages.inbound") },
    { icon: ScanLine, title: t("services.labeling"), detail: t("home.serviceStages.preparation") },
    { icon: Boxes, title: t("services.packing"), detail: t("home.serviceStages.packing") },
    { icon: Truck, title: t("services.dispatch"), detail: t("home.serviceStages.delivery") }
  ];
  const sellerBenefits = [
    { icon: ClipboardCheck, key: "oneWorkflow" },
    { icon: PackageCheck, key: "marketplaceModels" },
    { icon: Truck, key: "preparedHandoff" }
  ];
  const process = [
    { icon: FileText, number: "01", key: "request" },
    { icon: Calculator, number: "02", key: "scope" },
    { icon: ClipboardList, number: "03", key: "prepare" },
    { icon: PackageCheck, number: "04", key: "handoff" }
  ];

  return <main>
    <section className="hero-section section-wrap">
      <div className="hero-copy">
        <div className="eyebrow hero-reveal hero-reveal-1"><span className="status-dot"/>{t("home.eyebrow")}</div>
        <h1 className="hero-reveal hero-reveal-2">{t("home.title")}<span className="hero-period">.</span></h1>
        <p className="hero-description hero-reveal hero-reveal-3">{t("home.description")}</p>
        <div className="hero-actions hero-reveal hero-reveal-4"><Link to="/services#calculator" className="button-primary">{t("home.primaryCta")}<ArrowUpRight size={17}/></Link><a href={(import.meta.env.VITE_TELEGRAM_URL as string | undefined) || "/contacts?source=home"} target={(import.meta.env.VITE_TELEGRAM_URL as string | undefined) ? "_blank" : undefined} rel="noopener noreferrer" className="button-secondary">{t("common.telegram")}</a></div>
        <div className="hero-note"><ArrowDown size={15}/><span>{t("home.visual.processLabel")}</span></div>
      </div>
      <div className="hero-visual hero-visual-reveal">
        <div className="visual-glow"/>
        <div className="warehouse-card">
          <div className="warehouse-top"><div className="warehouse-label"><Warehouse size={17}/><span>MJL / LOGISTICS NETWORK</span></div><span className="live-indicator"><i/> {t("home.visual.statusLabel")}</span></div>
          <div className="warehouse-art" role="img" aria-label={t("home.visual.artAlt")}><div className="warehouse-grid"/><div className="warehouse-building"><div className="roof"/><div className="warehouse-door"/><div className="warehouse-windows"><i/><i/><i/><i/></div><div className="warehouse-sign">MJL <span>FULFILLMENT</span></div></div><div className="parcel parcel-one"/><div className="parcel parcel-two"/><div className="route-line"/></div>
          <div className="warehouse-bottom"><div><strong>WB <span>/</span> OZON</strong><small>{t("home.visual.marketplaceReady")}</small></div><div className="warehouse-stat"><b>06</b><small>{t("home.visual.operationStages")}</small></div></div>
        </div>
        <div className="floating-chip chip-top"><PackageCheck size={16}/><span>{t("home.visual.qualityControl")}</span><Check size={14}/></div>
        <div className="floating-chip chip-bottom"><Truck size={16}/><span>{t("home.visual.dispatchWorkflow")}</span></div>
      </div>
      <div className="hero-index">01 <span>—</span> 04</div>
    </section>

    <WarehouseProof />

    <section className="seller-value-section section-wrap" aria-labelledby="seller-value-title">
      <div className="seller-value-heading">
        <span className="section-kicker">{t("home.sellerValue.eyebrow")}</span>
        <h2 id="seller-value-title">{t("home.sellerValue.title")}</h2>
        <p>{t("home.sellerValue.description")}</p>
      </div>
      <div className="seller-value-grid">
        {sellerBenefits.map(({ icon: Icon, key }, index) => (
          <article className="seller-value-card" key={key}>
            <div className="seller-value-card-top"><Icon size={22} aria-hidden="true"/><span>0{index + 1}</span></div>
            <h3>{t(`home.sellerValue.items.${key}.title`)}</h3>
            <p>{t(`home.sellerValue.items.${key}.description`)}</p>
          </article>
        ))}
      </div>
      <Link to="/services" className="text-link seller-value-link">{t("home.sellerValue.cta")}<ArrowUpRight size={16}/></Link>
    </section>

    <LeadMagnet />
    <section className="app-promo section-wrap">
      <div className="app-promo-mark" aria-hidden="true"><span>MJL</span><small>APP</small></div>
      <div className="app-promo-copy">
        <span className="section-kicker">{t("appInstall.eyebrow")}</span>
        <h2>{t("appInstall.title")}</h2>
        <p>{t("appInstall.description")}</p>
      </div>
      <Link to="/app" className="button-primary">{t("appInstall.pageCta")}<ArrowUpRight size={17}/></Link>
    </section>
    <section className="services-preview section-wrap">
      <div className="section-heading"><div><span className="section-kicker">{t("home.sectionLabels.services")}</span><h2>{t("services.title")}</h2></div><Link to="/services" className="text-link">{t("common.learnMore")}<ArrowUpRight size={16}/></Link></div>
      <div className="service-grid">{services.map(({icon:Icon,title,detail},index)=><article className="service-tile service-tile-reveal" key={detail} style={{ animationDelay: `${index * 70}ms` }}><div className="tile-top"><Icon size={21}/><span>{detail}</span></div><h3>{title}</h3><span className="tile-arrow"><ArrowUpRight size={17}/></span></article>)}</div>
    </section>

    <section className="home-process-section">
      <div className="section-wrap">
        <div className="section-heading home-process-heading">
          <div><span className="section-kicker">{t("home.process.eyebrow")}</span><h2>{t("home.process.title")}</h2><p>{t("home.process.description")}</p></div>
          <Link to="/contacts" className="text-link">{t("home.process.cta")}<ArrowUpRight size={16}/></Link>
        </div>
        <div className="home-process-grid">
          {process.map(({icon:Icon,number,key})=><article className="home-process-card" key={key}>
            <div className="home-process-card-top"><span>{number} / 04</span><Icon size={22} aria-hidden="true"/></div>
            <h3>{t(`home.process.steps.${key}.title`)}</h3>
            <p>{t(`home.process.steps.${key}.description`)}</p>
          </article>)}
        </div>
      </div>
    </section>

    <section className="china-banner"><div className="section-wrap china-banner-inner"><div><span className="section-kicker">{t("home.sectionLabels.china")}</span><h2>{t("china.title")}</h2><p>{t("china.description")}</p></div><Link to="/china" className="button-light">{t("china.cta")}<ArrowUpRight size={17}/></Link></div></section>
    <SellerFaq />
    <section className="closing-cta section-wrap"><div><span className="section-kicker">{t("home.sectionLabels.contact")}</span><h2>{t("contacts.title")}</h2><p>{t("contacts.description")}</p></div><Link to="/contacts" className="button-primary">{t("common.contact")}<ArrowUpRight size={17}/></Link></section>
  </main>;
}
