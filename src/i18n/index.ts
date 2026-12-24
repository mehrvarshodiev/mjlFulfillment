import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ru from "./locales/ru.json";
import en from "./locales/en.json";
import zh from "./locales/zh.json";
import ky from "./locales/ky.json";
import kk from "./locales/kk.json";
import uz from "./locales/uz.json";
import tg from "./locales/tg.json";
import { authTranslations } from "./auth-translations";

export const supportedLanguages = ["ru", "en", "zh", "ky", "kk", "uz", "tg"] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

function resolveInitialLanguage(): SupportedLanguage {
  if (typeof window === "undefined") return "ru";
  const prefix = window.location.pathname.split("/").filter(Boolean)[0];
  if (supportedLanguages.includes(prefix as SupportedLanguage)) return prefix as SupportedLanguage;
  const legacyQuery = new URLSearchParams(window.location.search).get("lang");
  return supportedLanguages.includes(legacyQuery as SupportedLanguage)
    ? legacyQuery as SupportedLanguage
    : "ru";
}

const resources = {
  ru: { translation: { ...ru, auth: authTranslations.ru } },
  en: { translation: { ...en, auth: authTranslations.en } },
  zh: { translation: { ...zh, auth: authTranslations.zh } },
  ky: { translation: { ...ky, auth: authTranslations.ky } },
  kk: { translation: { ...kk, auth: authTranslations.kk } },
  uz: { translation: { ...uz, auth: authTranslations.uz } },
  tg: { translation: { ...tg, auth: authTranslations.tg } }
};

void i18n.use(initReactI18next).init({
  resources,
  lng: resolveInitialLanguage(),
  fallbackLng: "ru",
  supportedLngs: [...supportedLanguages],
  load: "languageOnly",
  interpolation: { escapeValue: false },
  react: { useSuspense: false }
});

export default i18n;

const initialLanguage = resolveInitialLanguage();
if (typeof window !== "undefined") {
  const loadedLocales = new Set<string>();
  const loadPublishedContent = async (language: string) => {
    if (!supportedLanguages.includes(language as SupportedLanguage) || loadedLocales.has(language)) return;
    try {
      const response = await fetch(`/api/content?locale=${language}`, { cache: "no-store" });
      if (!response.ok) return;
      const result = await response.json() as { ok?: boolean; pages?: Record<string, unknown> };
      if (!result.ok || !result.pages) return;
      for (const [pageKey, content] of Object.entries(result.pages)) {
        if (content && typeof content === "object" && !Array.isArray(content)) {
          i18n.addResourceBundle(language, "translation", { [pageKey]: content }, true, true);
        }
      }
      loadedLocales.add(language);
    } catch {
      // Keep bundled translations available when the CMS API is temporarily unavailable.
    }
  };
  void loadPublishedContent(initialLanguage);
  i18n.on("languageChanged", (language) => { void loadPublishedContent(language); });
}
