import { useMemo, useState } from "react";
import type { PropsWithChildren } from "react";
import { getLocales } from "expo-localization";
import { LanguageContext } from "./language-context";
import type { AppLanguage } from "./messages";

export function LanguageProvider({ children }: PropsWithChildren) {
  const deviceLanguage = getLocales()[0]?.languageCode;
  const [language, setLanguage] = useState<AppLanguage>(deviceLanguage === "en" ? "en" : "ru");
  const value = useMemo(() => ({ language, setLanguage }), [language]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
