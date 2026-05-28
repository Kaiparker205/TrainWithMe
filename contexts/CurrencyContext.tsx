"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

interface CurrencyContextType {
  rates: Record<string, number>;
  selectedCurrency: string;
  setCurrency: (currency: string) => void;
  isLoading: boolean;
  error: string | null;
  refreshRates: () => Promise<void>;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const FALLBACK_RATES: Record<string, number> = {
  USD: 1, EUR: 0.92, GBP: 0.79, DZD: 134.5,
  MAD: 10.1, TND: 3.1, SAR: 3.75, AED: 3.67,
  EGP: 48.6, TRY: 32.5, CAD: 1.36, CHF: 0.9,
  JPY: 154.0, CNY: 7.24,
};

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_RATES);
  const [selectedCurrency, setSelectedCurrency] = useState<string>("MAD");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Initialize from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("preferred_currency");
    if (saved) setSelectedCurrency(saved);
  }, []);

  const setCurrency = (currency: string) => {
    setSelectedCurrency(currency);
    localStorage.setItem("preferred_currency", currency);
  };

  const fetchRates = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/currencies/rates");
      if (!response.ok) throw new Error("Failed to fetch exchange rates");
      const data = await response.json();
      setRates(data.rates);
      setError(null);
    } catch (err: any) {
      console.error("Error fetching rates:", err);
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchRates();
  }, []);

  return (
    <CurrencyContext.Provider 
      value={{ 
        rates, 
        selectedCurrency, 
        setCurrency, 
        isLoading, 
        error, 
        refreshRates: fetchRates 
      }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error("useCurrency must be used within a CurrencyProvider");
  }
  return context;
};
