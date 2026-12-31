'use client';

import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck, Boxes, Check, CheckCircle2,
  ChevronDown, ChevronRight, Clock3, ClipboardCheck, FileCheck2, Headphones, MapPin,
  Menu, PackageCheck, PackageOpen, Phone, Plus, ScanLine, ShieldCheck, Snowflake,
  Truck, Warehouse, X, Zap
} from "lucide-react";
import { FormEvent, useMemo, useState } from "react";

type Scheme = "FBO" | "FBS";
type TariffCategory = "Приёмка и проверка" | "Упаковка и маркировка" | "Хранение" | "Отгрузка и логистика";

const phone = "+7 965-107-77-88";
const phoneHref = "tel:+79651077788";
const telegramShare = "https://t.me/share/url?text=" + encodeURIComponent("Здравствуйте! Хочу получить расчёт фулфилмента MJL Fulfillment.");

const marketplaces = [
  { id: "WB", label: "Wildberries", short: "WB", color: "#CB11AB" },
  { id: "Ozon", label: "Ozon", short: "OZ", color: "#005BFF" },
  { id: "Яндекс Маркет", label: "Яндекс Маркет", short: "Я", color: "#FFCC00" },
  { id: "Золотое Яблоко", label: "Золотое Яблоко", short: "ЗЯ", color: "#1C1C1C" },
  { id: "Uzum Market", label: "Uzum Market", short: "U", color: "#6A3EEA" },
  { id: "Lamoda", label: "Lamoda", short: "L", color: "#101010" }
];

const operations = [
  { id: "intake", label: "Приёмка и пересчёт", detail: "Штучный пересчёт и сверка по SKU", price: 5, unit: "шт." },
  { id: "inspection", label: "Проверка на брак", detail: "Детальная проверка + фотоотчёт", price: 8, unit: "шт." },
  { id: "label", label: "Маркировка", detail: "Термоэтикетка / DataMatrix / Честный Знак", price: 6, unit: "шт." },
  { id: "bopp", label: "BOPP-пакет", detail: "Упаковка в прозрачный пакет", price: 7, unit: "шт." },
  { id: "bubble", label: "Защита хрупкого", detail: "ВПП в 2–3 слоя", price: 15, unit: "шт." },
  { id: "bundle", label: "Комплектация наборов", detail: "Сборка комплектов и бандлов", price: 18, unit: "набор" },
  { id: "delivery", label: "Доставка на маркетплейс", detail: "Коледино, Подольск, Электросталь — от 1 500 ₽/палета", price: 1500, unit: "палета" }
];

const tariffs: Array<{ name: string; price: string; unit: string; category: TariffCategory; note?: string }> = [
  { name: "Приёмка и пересчёт", price: "от 5 ₽", unit: "шт.", category: "Приёмка и проверка" },
  { name: "Детальная проверка на брак", price: "от 8 ₽", unit: "шт.", category: "Приёмка и проверка" },
  { name: "Маркировка термоэтикеткой", price: "от 6 ₽", unit: "шт.", category: "Упаковка и маркировка" },
  { name: "Упаковка в BOPP-пакет", price: "от 7 ₽", unit: "шт.", category: "Упаковка и маркировка" },
  { name: "Упаковка хрупких товаров", price: "от 15 ₽", unit: "шт.", category: "Упаковка и маркировка" },
  { name: "Комплектация наборов", price: "от 18 ₽", unit: "набор", category: "Упаковка и маркировка" },
  { name: "Паллетное хранение", price: "от 35 ₽", unit: "паллетоместо / сутки", category: "Хранение" },
  { name: "Ячеистое хранение коробов", price: "от 25 ₽", unit: "короб / сутки", category: "Хранение" },
  { name: "Паллетирование поставки", price: "от 350 ₽", unit: "палета", category: "Отгрузка и логистика" },
  { name: "Доставка на склады WB и Ozon", price: "от 1 500 ₽", unit: "палета", category: "Отгрузка и логистика" },
  { name: "Срочная сборка заказов FBS", price: "от 75 ₽", unit: "заказ", category: "Отгрузка и логистика" },
  { name: "Обработка возвратов", price: "от 45 ₽", unit: "шт.", category: "Отгрузка и логистика" }
];

const tariffTabs = ["Все", "Приёмка и проверка", "Упаковка и маркировка", "Хранение", "Отгрузка и логистика"];

const stages = [
  { title: "Приёмка", duration: "до 24 часов", text: "Принимаем поставку, сверяем количество и SKU, фиксируем расхождения и состояние товара.", icon: ClipboardCheck },
  { title: "Хранение", duration: "+18 °C", text: "Размещаем товары на адресное хранение в сухом тёплом помещении под видеонаблюдением.", icon: Warehouse },
  { title: "Обработка", duration: "По заданию", text: "Проверяем карточки, комплектность, маркировку и требования выбранного маркетплейса.", icon: ScanLine },
  { title: "Упаковка", duration: "80 мкм", text: "Используем плёнку 80 мкм, защиту для хрупких товаров и пятислойные короба.", icon: PackageOpen },
  { title: "Отгрузка", duration: "До 48 часов", text: "Собираем поставку и доставляем в согласованный таймслот на нужный склад.", icon: Truck },
  { title: "Возвраты", duration: "Контроль качества", text: "Принимаем возвраты, осматриваем, фотографируем и возвращаем товар в доступный остаток.", icon: PackageCheck }
];

const cases = [
  {
    label: "WB · Одежда и текстиль",
    title: "Партия с карго — под контролем",
    quantity: "3 200",
    unit: "единиц",
    result: "45 единиц брака выявлено до упаковки",
    timing: "Сдача в Коледино за 36 часов",
    image: "https://images.unsplash.com/photo-1551232864-3f0890e580d9?w=1200&q=85",
    imageAlt: "Складская сортировка одежды на рейлах"
  },
  {
    label: "Ozon FBO · Посуда",
    title: "Бережная упаковка хрупкого",
    quantity: "920",
    unit: "наборов",
    result: "3 слоя ВПП и усиленные короба",
    timing: "Приёмка с первого раза · 0% боя",
    image: "https://images.unsplash.com/photo-1603199506016-b9a594b593c0?w=1200&q=85",
    imageAlt: "Упакованные коробки с товарами для дома"
  },
  {
    label: "FBS · Электроника",
    title: "Заказы в пиковые дни",
    quantity: "220",
    unit: "заказов / сутки",
    result: "Сборка день в день",
    timing: "0 штрафов за срыв сроков",
    image: "https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=1200&q=85",
    imageAlt: "Современный логистический склад с коробками"
  }
];

const reviews = [
  { name: "Артём Власов", niche: "Одежда", status: "На согласовании" },
  { name: "Марина Соколова", niche: "Детские товары", status: "На согласовании" },
  { name: "Елена Мартынова", niche: "Товары для дома", status: "На согласовании" },
  { name: "Дмитрий Орлов", niche: "Электроника", status: "На согласовании" },
  { name: "Сергей Ковалёв", niche: "Одежда", status: "На согласовании" },
  { name: "Наталья Ким", niche: "Товары для дома", status: "На согласовании" }
];

const niches = ["Все", "Одежда", "Детские товары", "Товары для дома", "Электроника"];

const formatRub = (value: number) =>
  new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: value % 1 ? 2 : 0 }).format(value);

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return <div className="eyebrow"><span className="eyebrow-dot" />{children}</div>;
}

export default function PlatformClient() {
  const [marketplace, setMarketplace] = useState("WB");
  const [scheme, setScheme] = useState<Scheme>("FBO");
  const [quantity, setQuantity] = useState(1200);
  const [selectedOps, setSelectedOps] = useState<string[]>(["intake", "label", "bopp"]);
  const [tariffTab, setTariffTab] = useState("Все");
  const [activeStage, setActiveStage] = useState(0);
  const [reviewNiche, setReviewNiche] = useState("Все");
  const [loginOpen, setLoginOpen] = useState(false);
  const [policyOpen, setPolicyOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [loginTab, setLoginTab] = useState<"phone" | "telegram">("phone");
  const [loginValue, setLoginValue] = useState("");
  const [loggedInLabel, setLoggedInLabel] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [leadName, setLeadName] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadTelegram, setLeadTelegram] = useState("");
  const [leadState, setLeadState] = useState<"idle" | "sending" | "sent" | "mock" | "error">("idle");
  const [leadError, setLeadError] = useState("");

  const calculation = useMemo(() => {
    const itemOps = operations.filter((op) => selectedOps.includes(op.id) && op.id !== "delivery");
    const perItem = itemOps.reduce((sum, op) => sum + op.price, 0);
    const palletCount = Math.max(1, Math.ceil(quantity / 500));
    const delivery = selectedOps.includes("delivery") ? palletCount * 1500 : 0;
    const total = perItem * quantity + delivery;
    return { perItem, palletCount, delivery, total, perUnit: total / quantity };
  }, [quantity, selectedOps]);

  const visibleTariffs = tariffTab === "Все" ? tariffs : tariffs.filter((item) => item.category === tariffTab);
  const visibleReviews = reviewNiche === "Все" ? reviews : reviews.filter((review) => review.niche === reviewNiche);
  const selectedMarket = marketplaces.find((item) => item.id === marketplace) ?? marketplaces[0];

  function toggleOperation(id: string) {
    setSelectedOps((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  function scrollTo(id: string) {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function enterDemo() {
    const label = loginValue.trim() || (loginTab === "phone" ? "+7 900 000-00-00" : "@demo_seller");
    setLoggedInLabel(label);
    setLoginOpen(false);
    setDemoOpen(true);
  }

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLeadState("sending");
    setLeadError("");
    try {
      const response = await fetch("/api/telegram", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: leadName,
          phone: leadPhone,
          telegram: leadTelegram,
          marketplace: selectedMarket.label,
          scheme,
          quantity,
          estimate: formatRub(calculation.total),
          estimatePerUnit: formatRub(calculation.perUnit)
        })
      });
      const result = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok || !result.ok) throw new Error(result.error || "Не удалось отправить заявку.");
      setLeadState(response.headers.get("x-telegram-mode") === "mock" ? "mock" : "sent");
      setLeadName("");
      setLeadPhone("");
      setLeadTelegram("");
    } catch (error) {
      setLeadState("error");
      setLeadError(error instanceof Error ? error.message : "Ошибка отправки. Попробуйте ещё раз.");
    }
  }

  return (
    <main>
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="#top" aria-label="MJL Fulfillment — главная">
            <span className="brand-mark">M<span>J</span>L</span>
            <span className="brand-copy"><strong>FULFILLMENT</strong><small>LOGISTICS PLATFORM</small></span>
          </a>
          <nav className={mobileMenuOpen ? "main-nav open" : "main-nav"} aria-label="Главная навигация">
            <button onClick={() => scrollTo("conditions")}>Условия</button>
            <button onClick={() => scrollTo("calculator")}>Калькулятор и тарифы</button>
            <button onClick={() => scrollTo("process")}>Этапы работы</button>
            <button onClick={() => scrollTo("cases")}>Кейсы</button>
            <button onClick={() => scrollTo("reviews")}>Отзывы</button>
          </nav>
          <div className="header-actions">
            <a className="header-phone" href={phoneHref}><Phone size={15} />{phone}</a>
            <button className="btn btn-ghost btn-small" onClick={() => setLoginOpen(true)}>
              {loggedInLabel ? "Кабинет" : "Кабинет селлера"}
            </button>
            <a className="btn btn-primary btn-small" href={telegramShare} target="_blank" rel="noreferrer">Telegram <ArrowUpRight size={15} /></a>
          </div>
          <button className="mobile-toggle" aria-label={mobileMenuOpen ? "Закрыть меню" : "Открыть меню"} onClick={() => setMobileMenuOpen((value) => !value)}>
            {mobileMenuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </header>

      <section className="hero" id="top">
        <div className="hero-grid-pattern" />
        <div className="hero-glow hero-glow-a" />
        <div className="hero-glow hero-glow-b" />
        <div className="container hero-layout">
          <div className="hero-copy">
            <motion.div className="hero-badge" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }}>
              <span className="status-pulse" /> СКЛАД 24/7
              <span className="badge-divider" />
              <MapPin size={13} /> МКАД 19-й км · Беседы
              <span className="badge-divider" />
              <span>10 мин от Южных Ворот</span>
            </motion.div>
            <motion.h1 initial={{ opacity: 0, y: 22 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.08 }}>
              Фулфилмент,<br /><span>который ускоряет</span><br />ваши продажи.
            </motion.h1>
            <motion.p className="hero-lead" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.16 }}>
              Полный цикл логистики для Wildberries, Ozon, Яндекс Маркета, Золотого Яблока, Uzum Market и Lamoda — от приёмки карго до поставки на склад маркетплейса.
            </motion.p>
            <motion.div className="marketplace-row" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.28 }}>
              {marketplaces.map((item) => <span className="marketplace-chip" key={item.id}><i style={{ background: item.color }}>{item.short}</i>{item.label}</span>)}
            </motion.div>
            <motion.div className="hero-actions" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.34 }}>
              <button className="btn btn-primary btn-large" onClick={() => scrollTo("calculator")}>Рассчитать партию онлайн <ArrowUpRight size={17} /></button>
              <a className="btn btn-outline-light btn-large" href={telegramShare} target="_blank" rel="noreferrer">Получить прайс в Telegram <ArrowRight size={16} /></a>
            </motion.div>
            <div className="hero-footnote"><ShieldCheck size={16} /> Материальная ответственность по договору <span /> <Clock3 size={15} /> Приёмка от 100 единиц</div>
          </div>

          <motion.div className="hero-dashboard" initial={{ opacity: 0, y: 34, rotate: 1.4 }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ duration: 0.8, delay: 0.16 }}>
            <div className="dashboard-top">
              <div><small>ОПЕРАЦИОННЫЙ ЦЕНТР</small><strong>Склад в реальном времени</strong></div>
              <span className="live-pill"><i /> LIVE DEMO</span>
            </div>
            <div className="dashboard-image">
              <Image src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=1400&q=85" alt="Складская логистика и обработка коробов" fill priority sizes="(max-width: 900px) 100vw, 48vw" />
              <div className="image-caption"><Warehouse size={14} /> МКАД 19-й км · Беседы, Москва</div>
            </div>
            <div className="dashboard-stats">
              <div className="stat-tile"><small>Партии в работе</small><strong>08</strong><span className="stat-positive">+2 сегодня</span></div>
              <div className="stat-tile"><small>Готово к отгрузке</small><strong>1 284</strong><span className="stat-muted">единиц товара</span></div>
              <div className="stat-tile"><small>Следующий таймслот</small><strong>14:30</strong><span className="stat-muted">Коледино · WB</span></div>
            </div>
            <div className="dashboard-progress">
              <div className="progress-title"><span>Партия #WB-2481</span><b>Подготовка поставки</b></div>
              <div className="progress-line"><span /></div>
              <div className="progress-foot"><span>Приёмка ✓</span><span>Маркировка ✓</span><span>Отгрузка 68%</span></div>
            </div>
            <div className="float-card float-card-top"><span className="float-icon"><Check size={15} /></span><span><b>Проверено</b><small>Фотоотчёт готов</small></span></div>
            <div className="float-card float-card-bottom"><span className="float-icon purple"><Zap size={15} /></span><span><b>FBO / FBS</b><small>Единый процесс</small></span></div>
          </motion.div>
        </div>
        <div className="hero-bottom container">
          <span>ЛОГИСТИКА БЕЗ ЛИШНИХ ЭТАПОВ</span>
          <div><b>01</b> Приёмка <i /> <b>02</b> Подготовка <i /> <b>03</b> Отгрузка</div>
          <a href="#conditions">Листайте ниже <ArrowDownRight size={15} /></a>
        </div>
      </section>

      <section className="trust-strip" id="conditions">
        <div className="container trust-grid">
          <div><span className="trust-icon"><Clock3 size={20} /></span><strong>24 часа</strong><small>на приёмку и пересчёт</small></div>
          <div><span className="trust-icon"><ShieldCheck size={20} /></span><strong>0 ₽</strong><small>штрафов по вине склада*</small></div>
          <div><span className="trust-icon"><Snowflake size={20} /></span><strong>+18 °C</strong><small>сухой тёплый склад</small></div>
          <div><span className="trust-icon"><Boxes size={20} /></span><strong>от 100 шт.</strong><small>комфортный старт партии</small></div>
        </div>
        <div className="container disclaimer">* При подтверждённой вине склада и в пределах условий договора. Сроки и тарифы уточняются после проверки состава поставки.</div>
      </section>

      <section className="section calculator-section" id="calculator">
        <div className="container">
          <div className="section-heading heading-split">
            <div><SectionEyebrow>КАЛЬКУЛЯТОР СТОИМОСТИ</SectionEyebrow><h2>Соберите свою<br /><em>партию под ключ.</em></h2></div>
            <p>Выберите операции и объём — калькулятор покажет ориентир по стоимости. Итоговая смета зависит от габаритов, SKU, требований маркировки и маршрута.</p>
          </div>

          <div className="calculator-shell">
            <div className="calculator-main">
              <div className="calc-head"><div><span className="step-count">01</span><div><h3>Параметры поставки</h3><p>Настройте расчёт под вашу задачу</p></div></div><span className="calc-tag">LIVE CALCULATOR</span></div>
              <div className="form-grid">
                <div className="field-group">
                  <label>Маркетплейс</label>
                  <div className="market-select-grid">
                    {marketplaces.map((item) => (
                      <button type="button" className={marketplace === item.id ? "market-select active" : "market-select"} key={item.id} onClick={() => setMarketplace(item.id)}>
                        <i style={{ background: item.color }}>{item.short}</i>{item.label}{marketplace === item.id && <Check size={14} />}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="field-group">
                  <label>Схема работы</label>
                  <div className="scheme-toggle">
                    <button className={scheme === "FBO" ? "active" : ""} onClick={() => setScheme("FBO")} type="button"><b>FBO</b><small>Хранение и отгрузка</small></button>
                    <button className={scheme === "FBS" ? "active" : ""} onClick={() => setScheme("FBS")} type="button"><b>FBS</b><small>Сборка заказов</small></button>
                  </div>
                </div>
                <div className="field-group quantity-group">
                  <div className="field-topline"><label htmlFor="quantity">Количество товаров</label><div className="quantity-input"><input id="quantity" type="number" min={100} max={10000} step={100} value={quantity} onChange={(event) => setQuantity(Math.min(10000, Math.max(100, Number(event.target.value) || 100)))} /><span>шт.</span></div></div>
                  <input className="quantity-slider" type="range" min="100" max="10000" step="100" value={quantity} onChange={(event) => setQuantity(Number(event.target.value))} aria-label="Количество товаров" />
                  <div className="range-labels"><span>100 шт.</span><span>10 000 шт.</span></div>
                </div>
              </div>

              <div className="calc-divider" />
              <div className="field-topline operations-title"><div><span className="step-count">02</span><div><h3>Выберите операции</h3><p>Можно включить несколько услуг</p></div></div><span className="optional-label">ОТ 5 ₽ / ЕД.</span></div>
              <div className="operation-list">
                {operations.map((operation) => (
                  <label className={selectedOps.includes(operation.id) ? "operation-option checked" : "operation-option"} key={operation.id}>
                    <input type="checkbox" checked={selectedOps.includes(operation.id)} onChange={() => toggleOperation(operation.id)} />
                    <span className="custom-check">{selectedOps.includes(operation.id) && <Check size={13} />}</span>
                    <span className="operation-copy"><b>{operation.label}</b><small>{operation.detail}</small></span>
                    <strong>{operation.id === "delivery" ? "от 1 500 ₽" : "от " + operation.price + " ₽"}<small>/{operation.unit}</small></strong>
                  </label>
                ))}
              </div>
            </div>
            <aside className="calc-result">
              <div className="result-label"><span className="result-dot" /> ВАША ОЦЕНКА</div>
              <div className="result-platform"><i style={{ background: selectedMarket.color }}>{selectedMarket.short}</i><span>{selectedMarket.label}</span><b>{scheme}</b></div>
              <div className="result-big">{formatRub(calculation.perUnit)}<small> / единица</small></div>
              <div className="result-sub">Ориентировочная стоимость обработки 1 товара</div>
              <div className="result-breakdown">
                <div><span>Количество</span><b>{quantity.toLocaleString("ru-RU")} шт.</b></div>
                <div><span>Операции на единицу</span><b>{formatRub(calculation.perItem)}</b></div>
                <div><span>Доставка</span><b>{calculation.delivery ? formatRub(calculation.delivery) : "Не выбрана"}</b></div>
                {calculation.delivery > 0 && <div><span>Расчётное число палет</span><b>{calculation.palletCount}</b></div>}
              </div>
              <div className="result-total"><span>Итого за партию</span><strong>{formatRub(calculation.total)}</strong></div>
              <button className="btn btn-light-full" onClick={() => scrollTo("contact")}>Получить точный расчёт <ArrowUpRight size={16} /></button>
              <a className="result-telegram" href={telegramShare} target="_blank" rel="noreferrer">Отправить смету в Telegram <ArrowRight size={15} /></a>
              <p className="result-note">Расчёт предварительный. Не является публичной офертой. Минимальный объём — от 100 единиц.</p>
            </aside>
          </div>
          <p className="calc-footnote"><ShieldCheck size={16} /> Никаких скрытых обязательных услуг: вы видите выбранные операции и их ориентировочную стоимость до отправки заявки.</p>
        </div>
      </section>

      <section className="section tariffs-section">
        <div className="container">
          <div className="section-heading heading-split">
            <div><SectionEyebrow>ПОНЯТНЫЕ ТАРИФЫ</SectionEyebrow><h2>Оплачивайте только<br /><em>нужные операции.</em></h2></div>
            <p>Базовые ставки для предварительного планирования. Объёмные партии и нестандартные требования рассчитываем индивидуально.</p>
          </div>
          <div className="tariff-panel">
            <div className="tariff-tabs" role="tablist" aria-label="Категории тарифов">
              {tariffTabs.map((tab) => <button key={tab} type="button" role="tab" aria-selected={tariffTab === tab} className={tariffTab === tab ? "active" : ""} onClick={() => setTariffTab(tab)}>{tab}</button>)}
            </div>
            <div className="tariff-list">
              {visibleTariffs.map((item, index) => (
                <motion.div className="tariff-row" key={item.name} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2, delay: index * 0.018 }}>
                  <span className="tariff-index">{String(tariffs.indexOf(item) + 1).padStart(2, "0")}</span>
                  <div><b>{item.name}</b><small>{item.category}</small></div>
                  <strong>{item.price}<small> / {item.unit}</small></strong>
                  <ArrowUpRight size={15} className="tariff-arrow" />
                </motion.div>
              ))}
            </div>
            <div className="tariff-bottom"><span>12 операций · 4 категории · прозрачная структура</span><a href={telegramShare} target="_blank" rel="noreferrer">Запросить полный прайс <ArrowRight size={15} /></a></div>
          </div>
        </div>
      </section>

      <section className="section process-section" id="process">
        <div className="container">
          <div className="section-heading"><SectionEyebrow>ПУТЬ ТОВАРА</SectionEyebrow><h2>От коробки до склада<br /><em>маркетплейса.</em></h2><p className="section-lead">Шесть понятных этапов. На каждом — контроль, статус и ответственность команды.</p></div>
          <div className="process-layout">
            <div className="timeline">
              {stages.map((stage, index) => {
                const Icon = stage.icon;
                return <button className={activeStage === index ? "timeline-item active" : "timeline-item"} key={stage.title} onClick={() => setActiveStage(index)}>
                  <span className="timeline-number">{String(index + 1).padStart(2, "0")}</span>
                  <span className="timeline-icon"><Icon size={20} /></span>
                  <span className="timeline-copy"><b>{stage.title}</b><small>{stage.duration}</small></span>
                  <ChevronRight className="timeline-chevron" size={17} />
                </button>;
              })}
            </div>
            <AnimatePresence mode="wait">
              <motion.div className="stage-detail" key={activeStage} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -12 }} transition={{ duration: 0.24 }}>
                <div className="stage-detail-top"><span>ЭТАП {String(activeStage + 1).padStart(2, "0")} / 06</span><b>{stages[activeStage].duration}</b></div>
                <div className="stage-detail-icon">{(() => { const Icon = stages[activeStage].icon; return <Icon size={32} />; })()}</div>
                <h3>{stages[activeStage].title}</h3>
                <p>{stages[activeStage].text}</p>
                <div className="stage-detail-footer"><BadgeCheck size={17} /> Статус этапа фиксируется в процессе обработки</div>
                <div className="stage-controls"><button onClick={() => setActiveStage((activeStage + 5) % 6)} aria-label="Предыдущий этап"><ArrowRight className="rotate-left" size={17} /></button><span>{activeStage + 1} из 6</span><button onClick={() => setActiveStage((activeStage + 1) % 6)} aria-label="Следующий этап"><ArrowRight size={17} /></button></div>
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      <section className="guarantee-section">
        <div className="container guarantee-layout">
          <div className="guarantee-copy"><SectionEyebrow>ОТВЕТСТВЕННОСТЬ И КОНТРОЛЬ</SectionEyebrow><h2>Товар под защитой.<br /><em>Репутация — тоже.</em></h2><p>Фиксируем правила приёмки и упаковки в договоре. Если ошибка произошла на нашей стороне и подтверждена документально, ответственность несёт склад.</p><a className="btn btn-dark" href={telegramShare} target="_blank" rel="noreferrer">Обсудить условия договора <ArrowUpRight size={16} /></a></div>
          <div className="guarantee-cards">
            <div className="guarantee-card large"><span className="guarantee-symbol"><ShieldCheck size={23} /></span><strong>100<span>%</span></strong><b>компенсация ущерба</b><small>При подтверждённой вине склада в рамках договора</small></div>
            <div className="guarantee-card"><span className="guarantee-symbol"><PackageCheck size={21} /></span><strong>80<span> мкм</span></strong><b>плотность плёнки</b><small>Защитная упаковка товара</small></div>
            <div className="guarantee-card"><span className="guarantee-symbol"><FileCheck2 size={21} /></span><strong>0<span> ₽</span></strong><b>расходов из-за ошибок склада</b><small>В рамках согласованной ответственности</small></div>
          </div>
        </div>
      </section>

      <section className="section cases-section" id="cases">
        <div className="container">
          <div className="section-heading heading-split"><div><SectionEyebrow>ОПЕРАЦИОННЫЙ ОПЫТ</SectionEyebrow><h2>Разные товары.<br /><em>Один стандарт контроля.</em></h2></div><p>Примеры поставок по данным, предоставленным для проекта. Фото карточек иллюстративные — замените их на подтверждённые фотографии склада и партий.</p></div>
          <div className="case-grid">
            {cases.map((item, index) => (
              <motion.article className="case-card" key={item.title} initial={{ opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.18 }} transition={{ duration: 0.45, delay: index * 0.08 }}>
                <div className="case-image"><Image src={item.image} alt={item.imageAlt} fill sizes="(max-width: 760px) 100vw, 33vw" /><span className="image-demo-tag">ФОТО-ИЛЛЮСТРАЦИЯ</span><span className="case-count">{item.quantity}<small>{item.unit}</small></span></div>
                <div className="case-content"><span className="case-label">{item.label}</span><h3>{item.title}</h3><div className="case-result"><CheckCircle2 size={16} /><span>{item.result}</span></div><div className="case-result"><Clock3 size={16} /><span>{item.timing}</span></div><a href={telegramShare} target="_blank" rel="noreferrer">Обсудить похожую партию <ArrowUpRight size={15} /></a></div>
              </motion.article>
            ))}
          </div>
        </div>
      </section>

      <section className="section reviews-section" id="reviews">
        <div className="container">
          <div className="section-heading heading-split"><div><SectionEyebrow>ОТЗЫВЫ СЕЛЛЕРОВ</SectionEyebrow><h2>Доверие строится<br /><em>на прозрачности.</em></h2></div><p>Имена указаны для подготовки раздела. Тексты отзывов будут опубликованы после получения и согласования оригинальных комментариев клиентов.</p></div>
          <div className="review-filters">{niches.map((niche) => <button key={niche} className={reviewNiche === niche ? "active" : ""} onClick={() => setReviewNiche(niche)}>{niche}</button>)}</div>
          <div className="review-grid">
            {visibleReviews.map((review) => <div className="review-card" key={review.name}><div className="review-top"><span className="review-avatar">{review.name.split(" ").map((word) => word[0]).join("")}</span><span className="review-status"><i /> {review.status}</span></div><h3>{review.name}</h3><small>{review.niche}</small><div className="review-placeholder">Здесь будет размещён оригинальный отзыв клиента после согласования публикации.</div></div>)}
          </div>
        </div>
      </section>

      <section className="contact-section" id="contact">
        <div className="container contact-layout">
          <div className="contact-copy"><SectionEyebrow>ОБСУДИМ ВАШУ ПАРТИЮ</SectionEyebrow><h2>Планируйте рост.<br /><em>Логистику возьмём на себя.</em></h2><p>Оставьте контакты и параметры поставки. Менеджер уточнит детали, подтвердит стоимость и свободные окна отгрузки.</p>
            <div className="contact-direct"><a href={phoneHref}><Phone size={18} /><span><small>ПОЗВОНИТЬ НАМ</small><b>{phone}</b></span><ArrowUpRight size={16} /></a><a href={telegramShare} target="_blank" rel="noreferrer"><Headphones size={18} /><span><small>СВЯЗАТЬСЯ В TELEGRAM</small><b>Написать менеджеру</b></span><ArrowUpRight size={16} /></a></div>
            <div className="contact-address"><MapPin size={17} /> Москва, 115612, МКАД, 19-й км, Беседы</div>
          </div>
          <form className="lead-form" onSubmit={submitLead}>
            <div className="lead-form-heading"><span>ЗАЯВКА НА РАСЧЁТ</span><b>Ответим по вашему запросу</b></div>
            <label>Ваше имя<input required value={leadName} onChange={(event) => setLeadName(event.target.value)} placeholder="Как к вам обращаться?" maxLength={100} /></label>
            <div className="form-two-col"><label>Телефон<input value={leadPhone} onChange={(event) => setLeadPhone(event.target.value)} placeholder="+7 ___ ___-__-__" maxLength={40} /></label><label>Telegram<input value={leadTelegram} onChange={(event) => setLeadTelegram(event.target.value)} placeholder="@username" maxLength={80} /></label></div>
            <div className="lead-selected"><span>В расчёте сейчас</span><b>{selectedMarket.label} · {scheme} · {quantity.toLocaleString("ru-RU")} шт.</b><strong>{formatRub(calculation.total)}</strong></div>
            <button className="btn btn-primary btn-submit" type="submit" disabled={leadState === "sending"}>{leadState === "sending" ? "Отправляем..." : "Отправить заявку"} <ArrowUpRight size={17} /></button>
            {leadState === "sent" && <p className="form-feedback success"><CheckCircle2 size={15} /> Заявка отправлена в Telegram. Спасибо!</p>}
            {leadState === "mock" && <p className="form-feedback"><CheckCircle2 size={15} /> Демо-отправка прошла успешно. Для реальных уведомлений добавьте TELEGRAM_BOT_TOKEN и TELEGRAM_CHAT_ID в Vercel.</p>}
            {leadState === "error" && <p className="form-feedback error">{leadError}</p>}
            <small className="form-privacy">Нажимая «Отправить заявку», вы соглашаетесь с <button type="button" onClick={() => setPolicyOpen(true)}>политикой обработки персональных данных</button>.</small>
          </form>
        </div>
      </section>

      <footer className="site-footer">
        <div className="container footer-main">
          <div className="footer-brand"><a className="brand brand-footer" href="#top"><span className="brand-mark">M<span>J</span>L</span><span className="brand-copy"><strong>FULFILLMENT</strong><small>LOGISTICS PLATFORM</small></span></a><p>Фулфилмент полного цикла для продавцов маркетплейсов.</p><span className="footer-location"><MapPin size={14} /> Москва · МКАД 19-й км · Беседы</span></div>
          <div className="footer-nav"><b>НАВИГАЦИЯ</b><button onClick={() => scrollTo("conditions")}>Условия</button><button onClick={() => scrollTo("calculator")}>Калькулятор и тарифы</button><button onClick={() => scrollTo("process")}>Этапы работы</button><button onClick={() => scrollTo("cases")}>Кейсы</button><button onClick={() => scrollTo("reviews")}>Отзывы</button></div>
          <div className="footer-contact"><b>СВЯЗАТЬСЯ</b><a href={phoneHref}>{phone}</a><a href={telegramShare} target="_blank" rel="noreferrer">Telegram <ArrowUpRight size={14} /></a><button onClick={() => setPolicyOpen(true)}>Политика обработки персональных данных</button></div>
        </div>
        <div className="container footer-bottom"><span>© {new Date().getFullYear()} MJL Fulfillment. Все права защищены.</span><span>Склад 24/7 · Москва, 115612</span></div>
      </footer>

      <AnimatePresence>
        {loginOpen && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setLoginOpen(false); }}>
          <motion.div className="modal-card login-modal" initial={{ opacity: 0, y: 22, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 12, scale: 0.98 }} transition={{ duration: 0.22 }}>
            <button className="modal-close" onClick={() => setLoginOpen(false)} aria-label="Закрыть"><X size={19} /></button>
            <div className="modal-kicker">MJL SELLER SPACE</div><h2>Кабинет селлера</h2><p>Войдите, чтобы просматривать остатки, статусы партий и историю операций.</p>
            <div className="login-tabs"><button className={loginTab === "phone" ? "active" : ""} onClick={() => setLoginTab("phone")}><Phone size={15} /> По телефону</button><button className={loginTab === "telegram" ? "active" : ""} onClick={() => setLoginTab("telegram")}>Telegram</button></div>
            <label className="login-input-label">{loginTab === "phone" ? "Номер телефона" : "Telegram username"}<input value={loginValue} onChange={(event) => setLoginValue(event.target.value)} placeholder={loginTab === "phone" ? "+7 900 000-00-00" : "@username"} /></label>
            <button className="btn btn-primary btn-submit" onClick={enterDemo}>Войти в демо-кабинет <ArrowUpRight size={16} /></button>
            <div className="demo-note"><Zap size={15} /> Сейчас доступен демо-режим: SMS-код и подтверждение Telegram не отправляются.</div>
            <button className="modal-secondary" onClick={() => { setLoginOpen(false); setDemoOpen(true); }}>Посмотреть пример кабинета без входа</button>
          </motion.div>
        </motion.div>}
      </AnimatePresence>

      <AnimatePresence>
        {demoOpen && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setDemoOpen(false); }}>
          <motion.div className="modal-card demo-modal" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }}>
            <button className="modal-close" onClick={() => setDemoOpen(false)} aria-label="Закрыть"><X size={19} /></button>
            <div className="demo-header"><div><span className="modal-kicker">SELLER DASHBOARD · DEMO</span><h2>Ваш складской кабинет</h2><p>{loggedInLabel ? "Демо-профиль: " + loggedInLabel : "Демонстрационные данные"}</p></div><span className="demo-avatar">M</span></div>
            <div className="demo-metrics"><div><small>Остатки на складе</small><b>2 486 <i>шт.</i></b><span>12 SKU</span></div><div><small>Партии в работе</small><b>03 <i>партии</i></b><span>Обновлено недавно</span></div><div><small>Готово к отгрузке</small><b>640 <i>шт.</i></b><span>Следующее окно: 14:30</span></div></div>
            <div className="demo-table-heading"><b>Последние партии</b><span>ПРИМЕР ДАННЫХ</span></div>
            <div className="demo-table"><div><span>WB-2481 · Одежда</span><b className="status-green">Готова к отгрузке</b><strong>320 шт.</strong></div><div><span>OZ-1930 · Посуда</span><b className="status-blue">Упаковка</b><strong>180 шт.</strong></div><div><span>FBS-0642 · Гаджеты</span><b className="status-amber">Приёмка</b><strong>140 шт.</strong></div></div>
            <div className="demo-footer"><span><CheckCircle2 size={15} /> Данные демонстрационные</span><button onClick={() => { setDemoOpen(false); setLoginOpen(true); }}>Настроить вход</button></div>
          </motion.div>
        </motion.div>}
      </AnimatePresence>

      <AnimatePresence>
        {policyOpen && <motion.div className="modal-backdrop" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setPolicyOpen(false); }}>
          <motion.div className="modal-card policy-modal" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}>
            <button className="modal-close" onClick={() => setPolicyOpen(false)} aria-label="Закрыть"><X size={19} /></button>
            <div className="modal-kicker">ПЕРСОНАЛЬНЫЕ ДАННЫЕ</div><h2>Политика обработки персональных данных</h2>
            <p>Форма собирает только сведения, необходимые для ответа на запрос: имя, телефон или Telegram, выбранный маркетплейс, схема работы и расчёт партии.</p>
            <p>Данные используются для связи с заявителем, подготовки коммерческого предложения и уточнения параметров логистики. Не вводите в форму пароли, коды подтверждения и платёжные данные.</p>
            <p>До публичного запуска владелец сайта должен дополнить этот текст юридическими реквизитами оператора, сроками хранения, порядком отзыва согласия и контактами для обращений, а также разместить отдельную форму согласия на обработку данных.</p>
            <button className="btn btn-dark btn-submit" onClick={() => setPolicyOpen(false)}>Понятно <Check size={16} /></button>
          </motion.div>
        </motion.div>}
      </AnimatePresence>
    </main>
  );
}