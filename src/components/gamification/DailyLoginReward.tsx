"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Zap, X, Key } from "lucide-react";

export const DailyLoginReward = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [xpAwarded, setXpAwarded] = useState<number | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!user?.id) return;

    const storageKey = `daily-login-${user.id}`;
    const todayStr = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem(storageKey) === todayStr) return;

    fetch("/api/daily-login", { method: "POST" })
      .then((r) => r.json())
      .then((data) => {
        if (data.claimed) {
          localStorage.setItem(storageKey, todayStr);
          setXpAwarded(data.xpAwarded);
          setVisible(true);
          queryClient.invalidateQueries({ queryKey: ["user-xp"] });
          queryClient.invalidateQueries({ queryKey: ["xp-transactions"] });
          queryClient.invalidateQueries({ queryKey: ["profile"] });
        } else {
          localStorage.setItem(storageKey, todayStr);
        }
      })
      .catch(() => {});
  }, [user?.id, queryClient]);

  if (!visible || xpAwarded === null) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-background/60 backdrop-blur-sm">
      <div className="relative bg-card border border-border rounded-2xl shadow-2xl shadow-primary/20 p-8 max-w-sm w-full mx-4 text-center animate-in zoom-in-95 fade-in duration-300">
        <button
          onClick={() => setVisible(false)}
          className="absolute top-3 right-3 w-8 h-8 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Icon */}
        <div className="relative mx-auto mb-4 w-20 h-20">
          <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center">
            <Key className="w-10 h-10 text-primary" />
          </div>
          <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-yellow-500/20 border border-yellow-500/40 flex items-center justify-center">
            <Zap className="w-4 h-4 text-yellow-400" />
          </div>
        </div>

        <h2 className="text-2xl font-heading font-bold mb-1">
          {t("dailyLogin.title")}
        </h2>
        <p className="text-muted-foreground text-sm mb-6">
          {t("dailyLogin.subtitle")}
        </p>

        {/* XP Badge */}
        <div className="inline-flex items-center gap-2 bg-yellow-500/15 border border-yellow-500/30 rounded-full px-6 py-3 mb-6">
          <Zap className="w-5 h-5 text-yellow-400" />
          <span className="text-2xl font-bold text-yellow-400">+{xpAwarded} XP</span>
        </div>

        <p className="text-xs text-muted-foreground mb-6">
          {t("dailyLogin.comeback")}
        </p>

        <Button
          className="w-full bg-primary hover:bg-primary/90"
          onClick={() => setVisible(false)}
        >
          {t("dailyLogin.claim")}
        </Button>
      </div>
    </div>
  );
};
