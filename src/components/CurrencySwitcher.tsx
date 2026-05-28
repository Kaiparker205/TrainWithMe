"use client";

import React from "react";
import { useCurrency } from "@/contexts/CurrencyContext";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Coins } from "lucide-react";
import { cn } from "@/lib/utils";

interface CurrencySwitcherProps {
  className?: string;
  showIcon?: boolean;
}

const CurrencySwitcher: React.FC<CurrencySwitcherProps> = ({ className, showIcon = true }) => {
  const { rates, selectedCurrency, setCurrency, isLoading } = useCurrency();

  // Get available currencies from the rates keys
  const currencies = Object.keys(rates).sort();

  if (isLoading && Object.keys(rates).length <= 1) {
    return (
      <div className={cn("h-10 w-[100px] bg-secondary/30 animate-pulse rounded-lg", className)} />
    );
  }

  return (
    <Select value={selectedCurrency} onValueChange={setCurrency}>
      <SelectTrigger 
        className={cn(
          "h-10 w-[100px] bg-secondary/30 backdrop-blur-md border-border/40 hover:bg-secondary/50 hover:border-border/80 transition-all duration-300 focus:ring-primary/20",
          className
        )}
      >
        <div className="flex items-center gap-2 overflow-hidden">
          {showIcon && <Coins className="w-4 h-4 text-muted-foreground shrink-0" />}
          <SelectValue />
        </div>
      </SelectTrigger>
      <SelectContent 
        className="bg-background/95 backdrop-blur-xl border-border/40 shadow-2xl animate-in fade-in-0 zoom-in-95 duration-200 min-w-[100px]"
        position="popper"
        sideOffset={8}
      >
        {currencies.map((curr) => (
          <SelectItem 
            key={curr} 
            value={curr}
            className="focus:bg-primary/10 focus:text-foreground cursor-pointer py-2 px-3"
          >
            <span className="font-medium text-sm">{curr}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
};

export default CurrencySwitcher;
