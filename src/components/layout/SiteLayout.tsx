import { useEffect, useId, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { ArrowRight, ArrowUpRight, Check, ChevronDown, Instagram, Languages, Menu, MessageCircle, Moon, Phone, Send, ShieldCheck, Sun, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { MjlLogo } from "../brand/MjlLogo";
import { SEOHead } from "../seo/SEOHead";
import { ScrollExperience } from "./ScrollExperience";
import { AccountMenu } from "../../auth/AccountMenu";
import { authClient } from "../../auth/auth-client";

const links = [
  { to: "/", key: "navigation.home", end: true },
  { to: "/services", key: "navigation.services" },
  { to: "/app", key: "navigation.app" },
  { to: "/china", key: "navigation.china" },
  { to: "/about", key: "navigation.about" },
  { to: "/contacts", key: "navigation.contacts" }
];

const adminNavigationLabels: Record<string, string> = {
  ru: "Админ-панель", en: "Admin", zh: "管理面板", ky: "Админ-панель",
  kk: "Әкімші панелі", uz: "Admin paneli", tg: "Панели идоракунӣ"
};

type Theme = "dark" | "light";

function getInitialTheme(): Theme {
  // A stable server/client default keeps the initial render hydration-safe.
  return "dark";
}

const languageOptions = [
  { code: "ru", nativeName: "Русский", englishName: "Russian" },
  { code: "en", nativeName: "English", englishName: "English" },
  { code: "zh", nativeName: "中文", englishName: "Chinese" },
  { code: "ky", nativeName: "Кыргызча", englishName: "Kyrgyz" },
  { code: "kk", nativeName: "Қазақша", englishName: "Kazakh" },
  { code: "uz", nativeName: "O‘zbekcha", englishName: "Uzbek" },
  { code: "tg", nativeName: "Тоҷикӣ", englishName: "Tajik" }
] as const;

type LanguageCode = (typeof languageOptions)[number]["code"];

const languageSwitcherCopy: Record<LanguageCode, {
  button: string;
  title: string;
  count: string;
  hint: string;
}> = {
  ru: {
    button: "Выбрать язык сайта",
    title: "Язык сайта",
    count: "7 языков",
    hint: "Выберите язык для всех страниц"
  },
  en: {
    button: "Choose website language",
    title: "Website language",
    count: "7 languages",
    hint: "Choose a language for every page"
  },
  zh: {
    button: "选择网站语言",
    title: "网站语言",
    count: "7 种语言",
    hint: "为所有页面选择语言"
  },
  ky: {
    button: "Сайттын тилин тандоо",
    title: "Сайттын тили",
    count: "7 тил",
    hint: "Бардык барактар үчүн тилди тандаңыз"
  },
  kk: {
    button: "Сайт тілін таңдау",
    title: "Сайт тілі",
    count: "7 тіл",
    hint: "Барлық беттерге арналған тілді таңдаңыз"
  },
  uz: {
    button: "Sayt tilini tanlash",
    title: "Sayt tili",
    count: "7 ta til",
    hint: "Barcha sahifalar uchun tilni tanlang"
  },
  tg: {
    button: "Интихоби забони сомона",
    title: "Забони сомона",
    count: "7 забон",
    hint: "Забонро барои ҳамаи саҳифаҳо интихоб кунед"
  }
};

function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const { pathname, search, hash } = useLocation();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const current = (i18n.resolvedLanguage || "ru").split("-")[0] as LanguageCode;
  const activeLanguage = languageOptions.find((language) => language.code === current) ?? languageOptions[0];
  const copy = languageSwitcherCopy[current] ?? languageSwitcherCopy.ru;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const getLanguageHref = (language: LanguageCode) => {
    const prefix = language === "ru" ? "" : `/${language}`;
    const path = pathname === "/" ? "/" : pathname;
    return `${prefix}${path}${search}${hash}`;
  };

  return (
    <div className="language-dropdown" ref={rootRef}>
      <button
        ref={triggerRef}
        className={open ? "language-dropdown-trigger is-open" : "language-dropdown-trigger"}
        type="button"
        aria-label={copy.button}
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <Languages className="language-dropdown-trigger-icon" size={16} aria-hidden="true" />
        <span className="language-dropdown-code">{activeLanguage.code.toUpperCase()}</span>
        <ChevronDown className="language-dropdown-chevron" size={15} aria-hidden="true" />
      </button>

      {open && (
        <nav className="language-dropdown-menu" id={menuId} aria-label={copy.title}>
          <div className="language-dropdown-heading">
            <span>{copy.title}</span>
            <small>{copy.count}</small>
          </div>

          <div className="language-dropdown-options">
            {languageOptions.map((language) => {
              const selected = current === language.code;

              return (
                <a
                  key={language.code}
                  href={getLanguageHref(language.code)}
                  aria-current={selected ? "page" : undefined}
                  className={selected ? "language-dropdown-option is-active" : "language-dropdown-option"}
                  onClick={() => setOpen(false)}
                >
                  <span className="language-dropdown-option-code">{language.code.toUpperCase()}</span>
                  <span className="language-dropdown-option-name">
                    <strong>{language.nativeName}</strong>
                    <small>{language.englishName}</small>
                  </span>
                  {selected && <Check className="language-dropdown-check" size={17} aria-hidden="true" />}
                </a>
              );
            })}
          </div>

          <p className="language-dropdown-hint">{copy.hint}</p>
        </nav>
      )}
    </div>
  );
}

function ThemeSwitcher({ theme, onToggle }: { theme: Theme; onToggle: () => void }) {
  const { i18n } = useTranslation();
  const label =
    i18n.resolvedLanguage === "zh"
      ? "切换主题"
      : i18n.resolvedLanguage === "en"
        ? "Switch color theme"
        : i18n.resolvedLanguage === "uz"
          ? "Rang mavzusini almashtirish"
          : i18n.resolvedLanguage === "kk"
            ? "Түс тақырыбын ауыстыру"
            : i18n.resolvedLanguage === "ky"
              ? "Түс темасын өзгөртүү"
              : i18n.resolvedLanguage === "tg"
                ? "Тағйири намуди ранг"
                : "Переключить тему";

  return (
    <button
      className="theme-switcher"
      type="button"
      onClick={onToggle}
      aria-label={label}
      title={label}
    >
      {theme === "dark" ? <Sun size={17} aria-hidden="true" /> : <Moon size={17} aria-hidden="true" />}
    </button>
  );
}

function SocialLinks() {
  const { i18n } = useTranslation();
  const telegramUrl = import.meta.env.VITE_TELEGRAM_URL as string | undefined;
  const instagramUrl = import.meta.env.VITE_INSTAGRAM_URL as string | undefined;
  const soon =
    i18n.resolvedLanguage === "zh"
      ? "即将推出"
      : i18n.resolvedLanguage === "en"
        ? "Link coming soon"
        : i18n.resolvedLanguage === "uz"
          ? "Havola tez orada qoʻshiladi"
          : i18n.resolvedLanguage === "kk"
            ? "Сілтеме жақында қосылады"
            : i18n.resolvedLanguage === "ky"
              ? "Шилтеме жакында кошулат"
              : i18n.resolvedLanguage === "tg"
                ? "Пайванд ба зудӣ илова мешавад"
                : "Ссылка появится позже";

  return (
    <div className="social-links" aria-label="Social media">
      {telegramUrl ? (
        <a href={telegramUrl} target="_blank" rel="noopener noreferrer" aria-label="Telegram">
          <Send size={17} />
        </a>
      ) : (
        <span className="social-placeholder" title={soon} aria-label={`Telegram: ${soon}`}>
          <Send size={17} />
        </span>
      )}
      {instagramUrl ? (
        <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
          <Instagram size={17} />
        </a>
      ) : (
        <span className="social-placeholder" title={soon} aria-label={`Instagram: ${soon}`}>
          <Instagram size={17} />
        </span>
      )}
    </div>
  );
}

export function SiteLayout() {
  const { t, i18n } = useTranslation();
  const { pathname } = useLocation();
  const { data: session } = authClient.useSession();
  const [adminAccess, setAdminAccess] = useState(false);
  const sessionUserId = session?.user?.id;
  const [menuOpen, setMenuOpen] = useState(false);
  const telegramContact = import.meta.env.VITE_TELEGRAM_URL as string | undefined;
  const whatsappContact = import.meta.env.VITE_WHATSAPP_URL as string | undefined;
  const publicPhone = import.meta.env.VITE_PUBLIC_PHONE as string | undefined;
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [headerVisible, setHeaderVisible] = useState(true);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const closeMenuRef = useRef<HTMLButtonElement>(null);
  const wasMenuOpenRef = useRef(false);

  const language = (i18n.resolvedLanguage || "ru").split("-")[0] || "ru";
  const menuCopy: Record<string, { open: string; close: string; eyebrow: string; footnote: string }> = {
    ru: { open: "Открыть меню навигации", close: "Закрыть меню навигации", eyebrow: "НАВИГАЦИЯ ПО САЙТУ", footnote: "Логистика и складской фулфилмент" },
    en: { open: "Open navigation menu", close: "Close navigation menu", eyebrow: "EXPLORE MJL", footnote: "Marketplace logistics & fulfillment" },
    zh: { open: "打开导航菜单", close: "关闭导航菜单", eyebrow: "快速导航", footnote: "物流与仓储履约服务" },
    ky: { open: "Багыттоо менюсун ачуу", close: "Багыттоо менюсун жабуу", eyebrow: "MJL МЕНЕН ТААНЫШУУ", footnote: "Маркетплейстер үчүн логистика жана фулфилмент" },
    kk: { open: "Навигация мәзірін ашу", close: "Навигация мәзірін жабу", eyebrow: "MJL САЙТЫМЕН ТАНЫСУ", footnote: "Маркетплейстерге арналған логистика және фулфилмент" },
    uz: { open: "Navigatsiya menyusini ochish", close: "Navigatsiya menyusini yopish", eyebrow: "MJL BILAN TANISHING", footnote: "Marketpleyslar uchun logistika va fulfilment" },
    tg: { open: "Кушодани менюи навигатсия", close: "Бастани менюи навигатсия", eyebrow: "ШИНОСОӢ БО MJL", footnote: "Логистика ва фулфилмент барои маркетплейсҳо" }
  };
  const copy = menuCopy[language] ?? menuCopy.ru!;
  const adminLabel = adminNavigationLabels[language] ?? adminNavigationLabels.ru!;
  const openMenuLabel = copy.open;
  const closeMenuLabel = copy.close;
  const menuEyebrow = copy.eyebrow;
  const menuFootnote = copy.footnote;

  useEffect(() => {
    let active = true;
    setAdminAccess(false);
    if (!sessionUserId) return () => { active = false; };

    fetch("/api/admin-workspace?resource=admin-access", {
      credentials: "same-origin",
      cache: "no-store"
    })
      .then((response) => {
        if (active) setAdminAccess(response.ok);
      })
      .catch(() => {
        if (active) setAdminAccess(false);
      });

    return () => { active = false; };
  }, [sessionUserId]);

  useEffect(() => {
    let nextTheme: Theme = "dark";
    try {
      const saved = window.localStorage.getItem("mjl-theme");
      if (saved === "dark" || saved === "light") nextTheme = saved;
      else if (window.matchMedia("(prefers-color-scheme: light)").matches) nextTheme = "light";
    } catch {
      // Storage can be disabled; keep the accessible dark default.
    }
    setTheme(nextTheme);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) themeMeta.setAttribute("content", theme === "light" ? "#f4f7fb" : "#0b1220");
    try {
      window.localStorage.setItem("mjl-theme", theme);
    } catch {
      // Theme still works for the current page when storage is unavailable.
    }
  }, [theme]);

  useEffect(() => {
    let previousScrollY = window.scrollY;
    let animationFrame = 0;

    const handleScroll = () => {
      if (animationFrame) return;

      animationFrame = window.requestAnimationFrame(() => {
        const currentScrollY = window.scrollY;
        const scrollDelta = currentScrollY - previousScrollY;

        if (menuOpen) {
          setHeaderVisible(true);
        } else if (currentScrollY <= 72) {
          setHeaderVisible(true);
        } else if (Math.abs(scrollDelta) > 6) {
          setHeaderVisible(scrollDelta < 0);
        }

        previousScrollY = currentScrollY;
        animationFrame = 0;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });

    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (animationFrame) window.cancelAnimationFrame(animationFrame);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) {
      if (wasMenuOpenRef.current) {
        menuToggleRef.current?.focus({ preventScroll: true });
        wasMenuOpenRef.current = false;
      }
      return;
    }

    wasMenuOpenRef.current = true;
    setHeaderVisible(true);
    const previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusFrame = window.requestAnimationFrame(() => closeMenuRef.current?.focus());

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.cancelAnimationFrame(focusFrame);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
    };
  }, [menuOpen]);

  const toggleTheme = () => setTheme((current) => (current === "dark" ? "light" : "dark"));
  const closeMenu = () => setMenuOpen(false);

  return (
    <div className="site-shell">
      <SEOHead />
      <ScrollExperience />
      <header
        className={[
          "site-header",
          headerVisible ? "site-header--visible" : "site-header--hidden",
          menuOpen ? "site-header--menu-open" : ""
        ].filter(Boolean).join(" ")}
      >
        <div className="header-inner">
          <Link
            to="/"
            aria-label="mjlFulfillment — home"
            onClick={closeMenu}
            className="brand-link"
          >
            <MjlLogo />
          </Link>

          <nav className="desktop-nav" aria-label="Main navigation">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
              >
                {t(link.key)}
              </NavLink>
            ))}
            {adminAccess && (
              <NavLink to="/admin" className={({ isActive }) => (isActive ? "nav-link active nav-link-admin" : "nav-link nav-link-admin")}>
                <ShieldCheck size={14} aria-hidden="true" />
                {adminLabel}
              </NavLink>
            )}
          </nav>

          <div className="header-quick-contacts">{telegramContact && <a href={telegramContact} target="_blank" rel="noopener noreferrer" aria-label="Telegram"><Send size={16}/><span>Ответим за 5 минут</span></a>}{whatsappContact && <a href={whatsappContact} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><MessageCircle size={16}/><span>WhatsApp</span></a>}{publicPhone && <a href={`tel:${publicPhone.replace(/[^+\d]/g, "")}`}><Phone size={15}/><span>{publicPhone}</span></a>}</div>
          <div className="header-actions">
            <LanguageSwitcher />
            <ThemeSwitcher theme={theme} onToggle={toggleTheme} />
            <AccountMenu onNavigate={closeMenu} />
            <Link to="/contacts" className="header-cta">
              {t("common.contact")}
              <ArrowUpRight size={15} />
            </Link>
          </div>

          <button
            ref={menuToggleRef}
            className="mobile-menu-toggle"
            type="button"
            aria-label={menuOpen ? closeMenuLabel : openMenuLabel}
            aria-expanded={menuOpen}
            aria-controls="mobile-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? <X size={21} aria-hidden="true" /> : <Menu size={21} aria-hidden="true" />}
          </button>
        </div>
      </header>

      {menuOpen && (
        <div className="mobile-menu-layer">
          <button
            className="mobile-menu-backdrop"
            type="button"
            aria-label={closeMenuLabel}
            onClick={closeMenu}
          />
          <aside
            id="mobile-navigation"
            className="mobile-menu-panel"
            role="dialog"
            aria-modal="true"
            aria-label={closeMenuLabel}
          >
            <div className="mobile-menu-top">
              <Link to="/" className="mobile-menu-brand" aria-label="mjlFulfillment — home" onClick={closeMenu}>
                <MjlLogo />
              </Link>
              <button
                ref={closeMenuRef}
                className="mobile-menu-close"
                type="button"
                aria-label={closeMenuLabel}
                onClick={closeMenu}
              >
                <X size={19} aria-hidden="true" />
              </button>
            </div>

            <div className="mobile-menu-caption">
              <span>{menuEyebrow}</span>
              <span className="mobile-menu-caption-line" />
              <span className="mobile-menu-caption-dot" aria-hidden="true" />
            </div>

            <nav className="mobile-menu-links" aria-label="Mobile navigation">
              {links.map((link, index) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  end={link.end}
                  onClick={closeMenu}
                  className={({ isActive }) =>
                    isActive ? "mobile-menu-link mobile-menu-link--active" : "mobile-menu-link"
                  }
                >
                  <span className="mobile-menu-link-index">{String(index + 1).padStart(2, "0")}</span>
                  <span className="mobile-menu-link-title">{t(link.key)}</span>
                  <ArrowRight className="mobile-menu-link-arrow" size={18} aria-hidden="true" />
                </NavLink>
              ))}
              {adminAccess && (
                <NavLink to="/admin" onClick={closeMenu} className={({ isActive }) => isActive ? "mobile-menu-link mobile-menu-link--active" : "mobile-menu-link"}>
                  <span className="mobile-menu-link-index">{String(links.length + 1).padStart(2, "0")}</span>
                  <span className="mobile-menu-link-title">{adminLabel}</span>
                  <ShieldCheck size={17} aria-hidden="true" />
                </NavLink>
              )}
            </nav>

            <div className="mobile-menu-footer">
              <div className="mobile-menu-controls">
                <LanguageSwitcher />
                <ThemeSwitcher theme={theme} onToggle={toggleTheme} />
              </div>
              <div className="mobile-account-entry"><AccountMenu onNavigate={closeMenu} /></div>
              <Link to="/contacts" className="mobile-menu-cta" onClick={closeMenu}>
                <span>{t("common.contact")}</span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </Link>
              <span className="mobile-menu-footnote">{menuFootnote}</span>
            </div>
          </aside>
        </div>
      )}

      <div className="page-content page-content--enter" key={pathname}><Outlet /></div>

      <footer className="site-footer">
        <div className="footer-inner">
          <div className="footer-brand">
            <Link to="/" aria-label="mjlFulfillment — home"><MjlLogo /></Link>
            <p>{t("footer.tagline")}</p>
            <SocialLinks />
          </div>
          <div className="footer-links">
            {links.slice(1).map((link) => (
              <Link key={link.to} to={link.to}>{t(link.key)}</Link>
            ))}
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} mjlFulfillment. {t("footer.rights")}</span>
            <span>Wildberries · Ozon · Cross-border logistics</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
