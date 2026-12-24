import { createContext } from "react";
import type { AppLanguage } from "./messages";

export type LanguageContextValue = {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
};

export const LanguageContext = createContext<LanguageContextValue | null>(null);

