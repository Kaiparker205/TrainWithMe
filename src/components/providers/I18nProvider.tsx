"use client";

import { ReactNode, useEffect, useState, createContext, useContext } from "react";
import i18n from "@/lib/i18n/config";
import { I18nextProvider } from "react-i18next";
import { DirectionProvider } from "@radix-ui/react-direction";
import { Loader2 } from "lucide-react";

interface I18nContextType {
  changeLanguage: (lng: string) => Promise<void>;
  isChanging: boolean;
}

const I18nContext = createContext<I18nContextType | undefined>(undefined);

type Dir = "ltr" | "rtl";

export const useLanguage = () => {
  const context = useContext(I18nContext);
  if (!context) throw new Error("useLanguage must be used within I18nProvider");
  return context;
};

export const I18nProvider = ({ children }: { children: ReactNode }) => {
  const [isChanging, setIsChanging] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [dir, setDir] = useState<Dir>("ltr");

  const loadTranslations = async (lang: string) => {
    // Check if we already have the translations for this language
    if (i18n.hasResourceBundle(lang, 'translation')) {
      return;
    }

    try {
      const response = await fetch(`/api/translations/${lang}`);
      if (response.ok) {
        const res = await response.json();
        // Add to "translation" namespace (standard for i18next)
        i18n.addResourceBundle(lang, 'translation', res, true, true);
      }
    } catch (error) {
      console.error(`Failed to load translations for ${lang}:`, error);
    }
  };

  const applyDir = (lng: string) => {
    const newDir: Dir = lng === "ar" ? "rtl" : "ltr";
    setDir(newDir);
    document.documentElement.setAttribute("dir", newDir);
    document.documentElement.lang = lng;
  };

  const changeLanguage = async (lng: string) => {
    if (i18n.language === lng) return;
    setIsChanging(true);
    try {
      await loadTranslations(lng);
      await i18n.changeLanguage(lng);
      localStorage.setItem("language", lng);
      applyDir(lng);
    } catch (error) {
      console.error("Failed to change language:", error);
    } finally {
      setIsChanging(false);
    }
  };

  useEffect(() => {
    const init = async () => {
      const savedLang = localStorage.getItem("language") || "en";
      await loadTranslations(savedLang);
      await i18n.changeLanguage(savedLang);
      applyDir(savedLang);
      setInitialLoading(false);
    };
    init();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (initialLoading) {
    return (
      <div 
        className="min-h-screen bg-background flex items-center justify-center"
        suppressHydrationWarning
      >
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <I18nContext.Provider value={{ changeLanguage, isChanging }}>
      <DirectionProvider dir={dir}>
        <I18nextProvider i18n={i18n}>
          {isChanging && (
            <div className="fixed inset-0 z-[9999] bg-background/50 backdrop-blur-[2px] flex items-center justify-center pointer-events-none transition-opacity duration-300">
              <Loader2 className="w-8 h-8 animate-spin text-primary" />
            </div>
          )}
          {children}
        </I18nextProvider>
      </DirectionProvider>
    </I18nContext.Provider>
  );
};
