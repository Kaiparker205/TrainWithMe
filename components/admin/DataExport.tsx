"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Download, FileSpreadsheet, Users, Dumbbell, MessageSquare, Trophy, Shield } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";

// ─── Constants ────────────────────────────────────────────────────────────────

const exportTables = [
  { key: "profiles",          label: "admin.export.table.profiles",  icon: <Users         className="w-4 h-4" /> },
  { key: "community_posts",   label: "admin.export.table.posts",     icon: <MessageSquare className="w-4 h-4" /> },
  { key: "sport_zones",       label: "admin.export.table.zones",     icon: <Dumbbell      className="w-4 h-4" /> },
  { key: "guilds",            label: "admin.export.table.guilds",    icon: <Shield        className="w-4 h-4" /> },
  { key: "weekly_challenges", label: "admin.export.table.challenges",icon: <Trophy        className="w-4 h-4" /> },
  { key: "user_progress",     label: "admin.export.table.progress",  icon: <FileSpreadsheet className="w-4 h-4" /> },
  { key: "workout_streaks",   label: "admin.export.table.streaks",   icon: <Dumbbell      className="w-4 h-4" /> },
] as const;

type TableKey = (typeof exportTables)[number]["key"];

// ─── CSV helpers ──────────────────────────────────────────────────────────────

const toCsv = (data: Record<string, unknown>[]): string => {
  if (!data || data.length === 0) return "";
  const headers = Object.keys(data[0]);
  const rows = data.map((row) =>
    headers.map((h) => {
      const val = row[h];
      if (val === null || val === undefined) return "";
      const str = typeof val === "object" ? JSON.stringify(val) : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    }).join(",")
  );
  return [headers.join(","), ...rows].join("\n");
};

const downloadCsv = (csv: string, filename: string) => {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url  = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href     = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

// ─── Component ────────────────────────────────────────────────────────────────

export const DataExport = () => {
  const { t } = useTranslation();
  const [exporting, setExporting] = useState<string | null>(null);

  const handleExport = async (tableKey: TableKey) => {
    setExporting(tableKey);
    try {
      const res = await fetch(`/api/admin/export?table=${tableKey}`, {
        headers: { "Content-Type": "application/json" },
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(err.error ?? res.statusText);
      }
      const data: Record<string, unknown>[] = await res.json();
      if (!data || data.length === 0) {
        toast.error(t("admin.export.noData", "No data to export"));
        return;
      }
      const csv = toCsv(data);
      downloadCsv(csv, `${tableKey}_export_${new Date().toISOString().split("T")[0]}.csv`);
      toast.success(t("admin.export.success", { count: data.length, table: tableKey, defaultValue: "Exported {{count}} rows from {{table}}" }));
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : t("admin.export.failed", "Export failed"));
    } finally {
      setExporting(null);
    }
  };

  return (
    <Card className="bg-card border-border">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="w-5 h-5 text-primary" />
          {t("admin.export.title", "Export Data")}
        </CardTitle>
        <CardDescription>{t("admin.export.desc", "Download platform data as CSV files")}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2">
          {exportTables.map((table) => (
            <div
              key={table.key}
              className="flex items-center justify-between p-3 rounded-lg border border-border bg-secondary/30"
            >
              <div className="flex items-center gap-3">
                {table.icon}
                <span className="font-medium text-sm">{t(table.label)}</span>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleExport(table.key)}
                disabled={exporting === table.key}
              >
                {exporting === table.key ? (
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                ) : (
                  <><FileSpreadsheet className="w-4 h-4 mr-1" />CSV</>
                )}
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};