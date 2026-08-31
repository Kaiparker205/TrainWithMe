"use client";
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Globe, Check } from 'lucide-react';
import * as SelectPrimitive from '@radix-ui/react-select';

import { useLanguage } from './providers/I18nProvider';

const languages = [
  { code: 'en', name: 'English', country: 'gb' },
  { code: 'fr', name: 'Français', country: 'fr' },
  { code: 'ar', name: 'العربية', country: 'sa' },
];

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();
  const { changeLanguage, isChanging } = useLanguage();

  const handleLanguageChange = async (langCode: string) => {
    await changeLanguage(langCode);
  };

  const currentLanguage = languages.find(l => l.code === i18n.language) || languages[0];

  return (
    <Select value={i18n.language} onValueChange={handleLanguageChange}>
      <SelectTrigger 
        className="h-10 w-[160px] bg-secondary/30 backdrop-blur-md border-border/40 hover:bg-secondary/50 hover:border-border/80 transition-all duration-300 focus:ring-primary/20"
        disabled={isChanging}
      >
        <div className="flex items-center gap-2.5 overflow-hidden">
          <Globe className="w-4 h-4 text-muted-foreground shrink-0" />
          <SelectValue />
        </div>
      </SelectTrigger>
      <SelectContent 
        className="bg-background/95 backdrop-blur-xl border-border/40 shadow-2xl animate-in fade-in-0 zoom-in-95 duration-200 min-w-[150px]"
        position="popper"
        sideOffset={8}
      >
        <style jsx global>{`
          [data-radix-select-item] > [data-radix-select-item-indicator] {
            display: none !important;
          }
        `}</style>
        {languages.map((lang) => (
          <SelectItem 
            key={lang.code} 
            value={lang.code}
            className="focus:bg-primary/10 focus:text-foreground cursor-pointer py-2.5 px-3 relative"
          >
            <div className="flex items-center gap-3 w-full">
              <img 
                src={`https://flagcdn.com/w20/${lang.country}.png`} 
                alt="" 
                className="w-5 h-3.5 shrink-0 rounded-[2px] object-cover shadow-sm border border-black/10"
              />
              <span className="font-medium text-sm flex-grow">{lang.name}</span>
              <SelectPrimitive.ItemIndicator className="absolute right-3 flex items-center justify-center">
                <Check className="h-4 w-4" />
              </SelectPrimitive.ItemIndicator>
            </div>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default LanguageSwitcher;
