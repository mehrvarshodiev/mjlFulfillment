import { useContext } from "react";
import { LanguageContext } from "./language-context";
import { messages, type MessageKey } from "./messages";

export function useAppLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useAppLanguage must be used inside LanguageProvider");
  const { language, setLanguage } = context;
  const t = (key: MessageKey) => messages[language][key];
  return { language, setLanguage, t };
}
