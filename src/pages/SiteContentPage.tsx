import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowUpRight, CheckCircle2, Globe2, Save } from "lucide-react";
import { Link } from "react-router-dom";
import i18n, { supportedLanguages } from "../i18n";
import ru from "../i18n/locales/ru.json";
import en from "../i18n/locales/en.json";
import zh from "../i18n/locales/zh.json";
import ky from "../i18n/locales/ky.json";
import kk from "../i18n/locales/kk.json";
import uz from "../i18n/locales/uz.json";
import tg from "../i18n/locales/tg.json";
import "../styles/workspace.css";

type PageKey = "home" | "services" | "china" | "about" | "contacts" | "appInstall";
type Locale = (typeof supportedLanguages)[number];
type RecordData = {
  content: Record<string, unknown>;
  published: boolean;
  has_published?: boolean;
  has_draft_changes?: boolean;
  updated_at?: string;
};
type ApiResult = { ok?: boolean; code?: string; record?: RecordData | null };

const defaults: Record<Locale, Record<PageKey, unknown>> = {
  ru: { home: ru.home, services: ru.services, china: ru.china, about: ru.about, contacts: ru.contacts, appInstall: ru.appInstall },
  en: { home: en.home, services: en.services, china: en.china, about: en.about, contacts: en.contacts, appInstall: en.appInstall },
  zh: { home: zh.home, services: zh.services, china: zh.china, about: zh.about, contacts: zh.contacts, appInstall: zh.appInstall },
  ky: { home: ky.home, services: ky.services, china: ky.china, about: ky.about, contacts: ky.contacts, appInstall: ky.appInstall },
  kk: { home: kk.home, services: kk.services, china: kk.china, about: kk.about, contacts: kk.contacts, appInstall: kk.appInstall },
  uz: { home: uz.home, services: uz.services, china: uz.china, about: uz.about, contacts: uz.contacts, appInstall: uz.appInstall },
  tg: { home: tg.home, services: tg.services, china: tg.china, about: tg.about, contacts: tg.contacts, appInstall: tg.appInstall }
};
const pageOptions: { id: PageKey; label: string; href: string; hint: string }[] = [
  { id: "home", label: "Главная", href: "/", hint: "Первый экран, преимущества, этапы, FAQ и CTA" },
  { id: "services", label: "Услуги и тарифы", href: "/services", hint: "Услуги, модели FBO/FBS, калькулятор и тарифные пояснения" },
  { id: "china", label: "Для продавцов из Китая", href: "/china", hint: "Предложения, преимущества, этапы и информация для поставщиков" },
  { id: "about", label: "О компании", href: "/about", hint: "Информация о компании, складе и процессах" },
  { id: "contacts", label: "Контакты", href: "/contacts", hint: "Заголовки, пояснения и тексты контактного раздела" },
  { id: "appInstall", label: "Приложение", href: "/app", hint: "Описание PWA, преимущества и инструкции установки" }
];
const languageLabels: Record<Locale, string> = { ru: "Русский", en: "English", zh: "中文", ky: "Кыргызча", kk: "Қазақша", uz: "O‘zbekcha", tg: "Тоҷикӣ" };

export function SiteContentPage() {
  const [locale, setLocale] = useState<Locale>(() => {
    const currentLanguage = i18n.resolvedLanguage || i18n.language || "ru";
    return supportedLanguages.includes(currentLanguage as Locale) ? currentLanguage as Locale : "ru";
  });
  const [pageKey, setPageKey] = useState<PageKey>("home");
  const [source, setSource] = useState("");
  const [hasPublished, setHasPublished] = useState(false);
  const [hasDraftChanges, setHasDraftChanges] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [jsonError, setJsonError] = useState("");
  const selectedPage = useMemo(() => pageOptions.find((page) => page.id === pageKey)!, [pageKey]);

  const load = useCallback(async () => {
    setLoading(true); setError(""); setSuccess(""); setJsonError("");
    try {
      const response = await fetch(`/api/admin-workspace?resource=site-content&locale=${locale}&pageKey=${pageKey}`, { credentials: "include", cache: "no-store" });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.ok) throw new Error(result.code || "load_failed");
      const content = result.record?.content ?? defaults[locale][pageKey];
      setSource(JSON.stringify(content, null, 2));
      setHasPublished(result.record?.has_published === true || result.record?.published === true);
      setHasDraftChanges(result.record?.has_draft_changes === true);
    } catch {
      setError("Не удалось загрузить содержимое. Проверьте авторизацию администратора и подключение к базе данных.");
      setSource(JSON.stringify(defaults[locale][pageKey] ?? {}, null, 2));
      setHasPublished(false);
      setHasDraftChanges(false);
    } finally { setLoading(false); }
  }, [locale, pageKey]);

  useEffect(() => { void load(); }, [load]);

  async function save(nextPublished: boolean) {
    setError(""); setSuccess(""); setJsonError("");
    let content: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(source);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("object_required");
      content = parsed as Record<string, unknown>;
    } catch {
      setJsonError("Проверьте JSON: нужен корректный объект { ... }, без ошибок в запятых и кавычках.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/admin-workspace", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "save_site_content", locale, pageKey, content, published: nextPublished })
      });
      const result = await response.json() as ApiResult;
      if (!response.ok || !result.ok) throw new Error(result.code || "save_failed");
      setHasPublished(result.record?.has_published === true || result.record?.published === true || nextPublished);
      setHasDraftChanges(result.record?.has_draft_changes === true);
      if (nextPublished) {
        i18n.addResourceBundle(locale, "translation", { [pageKey]: content }, true, true);
      }
      setSuccess(nextPublished ? "Изменения опубликованы и применены к сайту." : "Черновик сохранён. На сайте пока остаётся опубликованная версия.");
    } catch {
      setError("Не удалось сохранить изменения. Проверьте права администратора и повторите попытку.");
    } finally { setBusy(false); }
  }

  return <main className="ops-page">
    <header className="ops-header">
      <Link to="/admin" className="ops-back">← Назад в панель управления</Link>
      <div><span className="ops-kicker">MJL FULFILLMENT / WEBSITE CMS</span><h1>Управление содержимым сайта</h1><p>Редактируйте тексты существующих разделов на всех 7 языках, сохраняйте черновики и публикуйте проверенные изменения.</p></div>
      <Link className="ops-refresh" to={selectedPage.href}>Открыть страницу <ArrowUpRight size={16}/></Link>
    </header>
    <section className="ops-kpi-grid" aria-label="Возможности редактора">
      <article><span>Раздел</span><strong>{pageOptions.length}</strong><small>Существующих страниц</small></article>
      <article><span>Локализации</span><strong>{supportedLanguages.length}</strong><small>RU · EN · ZH · KY · KK · UZ · TG</small></article>
      <article><span>Состояние</span><strong>{hasDraftChanges || !hasPublished ? "DRAFT" : "LIVE"}</strong><small>{hasDraftChanges ? "Есть изменения, не опубликованные на сайте" : hasPublished ? "Актуальная опубликованная версия" : "Пока нет опубликованной версии"}</small></article>
      <article><span>Сохранение</span><strong>Neon DB</strong><small>Серверная база данных</small></article>
    </section>
    <section className="ops-panel">
      <div className="ops-panel-heading"><div><span className="ops-kicker">CONTENT WORKSPACE</span><h2>{selectedPage.label}</h2><p>{selectedPage.hint}. Структура и стили страницы сохраняются — меняется только контент.</p></div><Globe2 size={22}/></div>
      <div className="ops-form">
        <label>Страница<select value={pageKey} onChange={(event) => setPageKey(event.target.value as PageKey)}>{pageOptions.map((page) => <option key={page.id} value={page.id}>{page.label}</option>)}</select></label>
        <label>Язык<select value={locale} onChange={(event) => setLocale(event.target.value as Locale)}>{supportedLanguages.map((language) => <option key={language} value={language}>{languageLabels[language]}</option>)}</select></label>
        <label className="ops-wide">Текстовые данные раздела <small>Изменяйте значения существующих ключей. Не удаляйте ключи и не меняйте вложенную структуру — компоненты сайта используют эти поля.</small><textarea rows={22} spellCheck={false} value={source} onChange={(event) => { setSource(event.target.value); setJsonError(""); }} /></label>
        {jsonError && <div className="ops-alert ops-wide" role="alert">{jsonError}</div>}
        {error && <div className="ops-alert ops-wide" role="alert">{error}</div>}
        {success && <div className="ops-success ops-wide" role="status"><CheckCircle2 size={16}/>{success}</div>}
        <div className="ops-wide" style={{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"}}>
          <button className="ops-primary" type="button" disabled={busy || loading} onClick={() => void save(false)}><Save size={16}/>{busy ? "Сохранение…" : "Сохранить черновик"}</button>
          <button className="ops-primary" type="button" disabled={busy || loading} onClick={() => void save(true)}><CheckCircle2 size={16}/>Опубликовать на сайте</button>
          <button className="ops-edit" type="button" disabled={busy || loading} onClick={() => void load()}>Сбросить редактор</button>
          {loading && <span>Загрузка…</span>}
        </div>
      </div>
    </section>
    <p className="ops-footnote">Доступ защищён серверной проверкой сессии и роли администратора. Черновики не выдаются публичному API. Каждая публикация записывается в журнал действий. Изображения, порядок блоков, тарифные значения и меню будут отдельными этапами CMS.</p>
  </main>;
}
