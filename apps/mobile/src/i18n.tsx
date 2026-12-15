import { createContext, useContext, useMemo, useState } from "react";
import type { PropsWithChildren } from "react";
import { getLocales } from "expo-localization";

export type AppLanguage = "ru" | "en";

const messages = {
  ru: {
    home: "Главная",
    calculator: "Калькулятор",
    account: "Кабинет",
    badge: "ФУЛФИЛМЕНТ ДЛЯ WB И OZON",
    heroTitle: "Ваш склад и логистика для маркетплейсов",
    heroText: "Приёмка, проверка, упаковка, маркировка и отгрузка — в одном месте.",
    calculate: "Рассчитать стоимость",
    request: "Оставить заявку",
    services: "Что мы берём на себя",
    receiving: "Приёмка и проверка товара",
    receivingText: "Контроль количества и состояния товара при поступлении.",
    packaging: "Упаковка и маркировка",
    packagingText: "Подготовка товара по требованиям маркетплейсов.",
    dispatch: "Отгрузка на маркетплейсы",
    dispatchText: "Подготовка и передача поставок на маркетплейсы.",
    calculatorTitle: "Предварительный расчёт",
    units: "Количество единиц",
    storageDays: "Хранение, дней",
    model: "Модель работы",
    fbo: "FBO",
    fbs: "FBS",
    packageType: "Упаковка",
    standard: "Стандартная",
    protective: "Защитная",
    custom: "Индивидуальная",
    marking: "Маркировка",
    pickup: "Забор товара",
    total: "Ориентировочная стоимость",
    demo: "Тарифы демонстрационные. Итоговую стоимость подтвердит менеджер.",
    loading: "Рассчитываем…",
    quoteError: "Не удалось получить расчёт. Проверьте подключение к интернету.",
    requestQuote: "Получить точное предложение",
    accountTitle: "Личный кабинет",
    accountText: "Войдите, чтобы отправить запрос и продолжить работу с MJL Fulfillment.",
    openAccount: "Открыть вход",
    requestTitle: "Заявка на фулфилмент",
    requestText: "Форма защищённо загружается с сайта MJL Fulfillment.",
    back: "Назад",
    language: "Язык",
    close: "Закрыть",
    retry: "Повторить",
    minUnits: "Минимум 50 единиц, шаг 50",
  },
  en: {
    home: "Home",
    calculator: "Calculator",
    account: "Account",
    badge: "FULFILLMENT FOR WB & OZON",
    heroTitle: "Warehouse and logistics for marketplaces",
    heroText: "Receiving, inspection, packaging, labeling and dispatch — in one place.",
    calculate: "Calculate price",
    request: "Request a quote",
    services: "What we handle",
    receiving: "Receiving and inspection",
    receivingText: "Quantity and condition checks when goods arrive.",
    packaging: "Packaging and labeling",
    packagingText: "Product preparation according to marketplace requirements.",
    dispatch: "Marketplace dispatch",
    dispatchText: "Preparing and handing shipments over to marketplaces.",
    calculatorTitle: "Indicative estimate",
    units: "Number of units",
    storageDays: "Storage, days",
    model: "Fulfillment model",
    fbo: "FBO",
    fbs: "FBS",
    packageType: "Packaging",
    standard: "Standard",
    protective: "Protective",
    custom: "Custom",
    marking: "Labeling",
    pickup: "Pickup",
    total: "Estimated total",
    demo: "Demo rates only. A manager will confirm the final price.",
    loading: "Calculating…",
    quoteError: "Could not calculate. Check your internet connection.",
    requestQuote: "Get an exact quote",
    accountTitle: "Customer account",
    accountText: "Sign in to send a request and continue with MJL Fulfillment.",
    openAccount: "Open sign in",
    requestTitle: "Fulfillment request",
    requestText: "The secure request form is loaded from MJL Fulfillment.",
    back: "Back",
    language: "Language",
    close: "Close",
    retry: "Retry",
    minUnits: "Minimum 50 units, increments of 50",
  },
} as const;

type MessageKey = keyof typeof messages.ru;
type LanguageContextValue = {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: PropsWithChildren) {
  const deviceLanguage = getLocales()[0]?.languageCode;
  const [language, setLanguage] = useState<AppLanguage>(deviceLanguage === "en" ? "en" : "ru");
  const value = useMemo(() => ({ language, setLanguage }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useAppLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useAppLanguage must be used inside LanguageProvider");
  const { language, setLanguage } = context;
  const t = (key: MessageKey) => messages[language][key];
  return { language, setLanguage, t };
}
