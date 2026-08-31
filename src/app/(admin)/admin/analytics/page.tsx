"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { AnalyticsDashboard } from "@/components/admin/AnalyticsDashboard";
import { useAnalytics, type AnalyticsData } from "@/hooks/useAnalytics";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { BarChart3, LineChart as LineChartIcon, PieChart as PieChartIcon, TrendingUp, Plus, Trash2 } from "lucide-react";

// ─── Dataset & chart-type config ──────────────────────────────────────────────

type DatasetKey =
  | "userGrowth"
  | "activityTrends"
  | "xpPerDay"
  | "zoneStats"
  | "topUsers"
  | "roleDistribution"
  | "guildStats";
type ChartTypeKey = "bar" | "line" | "area" | "pie";

const DATASET_CONFIG = {
  userGrowth: {
    label: "User Growth",
    xKey: "date",
    isTimeline: true,
    series: [
      { key: "count", label: "New Users", color: "#22c55e" },
    ],
  },
  activityTrends: {
    label: "Activity Trends",
    xKey: "date",
    isTimeline: true,
    series: [
      { key: "workouts", label: "Workouts", color: "#22c55e" },
      { key: "posts", label: "Posts", color: "#3b82f6" },
    ],
  },
  zoneStats: {
    label: "Zone Stats",
    xKey: "zone",
    isTimeline: false,
    series: [
      { key: "members", label: "Members", color: "#a855f7" },
      { key: "posts", label: "Posts", color: "#f97316" },
    ],
  },
  topUsers: {
    label: "Top Athletes",
    xKey: "name",
    isTimeline: false,
    series: [
      { key: "xp", label: "XP", color: "#eab308" },
      { key: "level", label: "Level", color: "#06b6d4" },
    ],
  },
  xpPerDay: {
    label: "XP Earned",
    xKey: "date",
    isTimeline: true,
    series: [
      { key: "xp", label: "XP", color: "#eab308" },
    ],
  },
  roleDistribution: {
    label: "Role Distribution",
    xKey: "role",
    isTimeline: false,
    series: [
      { key: "count", label: "Users", color: "#a855f7" },
    ],
  },
  guildStats: {
    label: "Top Guilds",
    xKey: "guild",
    isTimeline: false,
    series: [
      { key: "members", label: "Members", color: "#22c55e" },
      { key: "xp", label: "XP", color: "#eab308" },
      { key: "level", label: "Level", color: "#06b6d4" },
    ],
  },
} satisfies Record<DatasetKey, {
  label: string;
  xKey: string;
  isTimeline: boolean;
  series: { key: string; label: string; color: string }[];
}>;

const CHART_TYPES: { key: ChartTypeKey; label: string; icon: React.ReactNode }[] = [
  { key: "bar", label: "Bar", icon: <BarChart3 className="w-4 h-4" /> },
  { key: "line", label: "Line", icon: <LineChartIcon className="w-4 h-4" /> },
  { key: "area", label: "Area", icon: <TrendingUp className="w-4 h-4" /> },
  { key: "pie", label: "Pie", icon: <PieChartIcon className="w-4 h-4" /> },
];

const PIE_COLORS = ["#22c55e", "#3b82f6", "#f97316", "#a855f7", "#ec4899", "#eab308", "#06b6d4"];

// ─── Saved chart shape ────────────────────────────────────────────────────────

interface SavedChart {
  id: string;
  title: string;
  dataset: DatasetKey;
  chartType: ChartTypeKey;
  enabledSeries: string[];
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getDataForDataset(analytics: AnalyticsData, dataset: DatasetKey): Record<string, unknown>[] {
  switch (dataset) {
    case "userGrowth":       return analytics.userGrowth;
    case "activityTrends":   return analytics.activityTrends;
    case "xpPerDay":         return analytics.xpPerDay;
    case "zoneStats":        return analytics.zoneStats;
    case "topUsers":         return analytics.topUsers;
    case "roleDistribution": return analytics.roleDistribution;
    case "guildStats":       return analytics.guildStats;
  }
}

interface ChartRenderProps {
  data: Record<string, unknown>[];
  xKey: string;
  series: { key: string; label: string; color: string }[];
  chartType: ChartTypeKey;
  enabledSeries: string[];
}

function ChartPreview({ data, xKey, series, chartType, enabledSeries }: ChartRenderProps) {
  const active = series.filter((s) => enabledSeries.includes(s.key));

  if (!active.length) {
    return (
      <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
        Select at least one series to preview
      </div>
    );
  }

  if (!data.length) {
    return (
      <div className="h-[300px] flex items-center justify-center text-muted-foreground text-sm">
        No data available for this dataset
      </div>
    );
  }

  const chartConfig = Object.fromEntries(
    active.map((s) => [s.key, { label: s.label, color: s.color }])
  );

  if (chartType === "pie") {
    const firstSeries = active[0];
    return (
      <ChartContainer config={chartConfig} className="h-[300px]">
        <PieChart>
          <Pie
            data={data}
            dataKey={firstSeries.key}
            nameKey={xKey}
            cx="50%"
            cy="50%"
            outerRadius={110}
            label={({ name }: { name?: string | number }) => {
              const text = String(name ?? "");
              return text.length > 12 ? text.slice(0, 12) + "…" : text;
            }}
          >
            {data.map((_, i) => (
              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
            ))}
          </Pie>
          <ChartTooltip content={<ChartTooltipContent />} />
        </PieChart>
      </ChartContainer>
    );
  }

  if (chartType === "line") {
    return (
      <ChartContainer config={chartConfig} className="h-[300px]">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey={xKey} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
          <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
          <ChartTooltip content={<ChartTooltipContent />} />
          {active.map((s) => (
            <Line key={s.key} type="monotone" dataKey={s.key} stroke={s.color} strokeWidth={2} dot={{ r: 3 }} />
          ))}
        </LineChart>
      </ChartContainer>
    );
  }

  if (chartType === "area") {
    return (
      <ChartContainer config={chartConfig} className="h-[300px]">
        <AreaChart data={data}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
          <XAxis dataKey={xKey} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
          <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
          <ChartTooltip content={<ChartTooltipContent />} />
          {active.map((s) => (
            <Area key={s.key} type="monotone" dataKey={s.key} fill={s.color} stroke={s.color} fillOpacity={0.25} />
          ))}
        </AreaChart>
      </ChartContainer>
    );
  }

  // bar (default)
  return (
    <ChartContainer config={chartConfig} className="h-[300px]">
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
        <XAxis dataKey={xKey} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
        <YAxis tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 11 }} />
        <ChartTooltip content={<ChartTooltipContent />} />
        {active.map((s) => (
          <Bar key={s.key} dataKey={s.key} fill={s.color} radius={[4, 4, 0, 0]} />
        ))}
      </BarChart>
    </ChartContainer>
  );
}

// ─── Dynamic chart builder ────────────────────────────────────────────────────

function DynamicChartBuilder() {
  const { t } = useTranslation();
  const [timeRange, setTimeRange] = useState(30);
  const { data: analytics, isLoading } = useAnalytics(timeRange);

  const [dataset, setDataset] = useState<DatasetKey>("userGrowth");
  const [chartType, setChartType] = useState<ChartTypeKey>("bar");
  const [enabledSeries, setEnabledSeries] = useState<string[]>(["count"]);
  const [savedCharts, setSavedCharts] = useState<SavedChart[]>([]);

  const currentConfig = DATASET_CONFIG[dataset];
  const currentData = analytics ? getDataForDataset(analytics, dataset) : [];

  const handleDatasetChange = (ds: DatasetKey) => {
    setDataset(ds);
    setEnabledSeries(DATASET_CONFIG[ds].series.map((s) => s.key));
  };

  const toggleSeries = (key: string) => {
    setEnabledSeries((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const saveChart = () => {
    setSavedCharts((prev) => [
      ...prev,
      {
        id: Math.random().toString(36).slice(2),
        title: `${currentConfig.label} — ${CHART_TYPES.find((c) => c.key === chartType)?.label}`,
        dataset,
        chartType,
        enabledSeries: [...enabledSeries],
      },
    ]);
  };

  const removeChart = (id: string) => {
    setSavedCharts((prev) => prev.filter((c) => c.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Builder card */}
      <Card className="bg-card border-border">
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-primary" />
                {t("admin.chartBuilder.title", "Chart Builder")}
              </CardTitle>
              <CardDescription>
                {t("admin.chartBuilder.desc", "Choose a dataset and chart type, then save it to your dashboard.")}
              </CardDescription>
            </div>
            {/* Time range — only meaningful for timeline datasets */}
            {currentConfig.isTimeline && (
              <Select
                value={timeRange.toString()}
                onValueChange={(v) => setTimeRange(parseInt(v))}
              >
                <SelectTrigger className="w-36">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">{t("admin.range.last7", "Last 7 days")}</SelectItem>
                  <SelectItem value="14">{t("admin.range.last14", "Last 14 days")}</SelectItem>
                  <SelectItem value="30">{t("admin.range.last30", "Last 30 days")}</SelectItem>
                  <SelectItem value="90">{t("admin.range.last90", "Last 90 days")}</SelectItem>
                </SelectContent>
              </Select>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Controls row */}
          <div className="flex flex-wrap gap-4 items-end">
            {/* Dataset picker */}
            <div className="space-y-1.5 min-w-[180px]">
              <Label className="text-xs text-muted-foreground uppercase tracking-wider">
                {t("admin.chartBuilder.dataset", "Dataset")}
              </Label>
              <Select value={dataset} onValueChange={(v) => handleDatasetChange(v as DatasetKey)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(DATASET_CONFIG) as DatasetKey[]).map((key) => (
                    <SelectItem key={key} value={key}>
                      {DATASET_CONFIG[key].label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Chart type picker */}
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground uppercase tracking-wider">
                {t("admin.chartBuilder.chartType", "Chart Type")}
              </Label>
              <div className="flex gap-1">
                {CHART_TYPES.map((ct) => (
                  <Button
                    key={ct.key}
                    variant={chartType === ct.key ? "default" : "outline"}
                    size="sm"
                    onClick={() => setChartType(ct.key)}
                    className="flex items-center gap-1.5"
                  >
                    {ct.icon}
                    <span className="hidden sm:inline">{ct.label}</span>
                  </Button>
                ))}
              </div>
            </div>

            {/* Series toggles */}
            {currentConfig.series.length > 1 && (
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground uppercase tracking-wider">
                  {t("admin.chartBuilder.series", "Series")}
                </Label>
                <div className="flex gap-3">
                  {currentConfig.series.map((s) => (
                    <label
                      key={s.key}
                      className="flex items-center gap-1.5 cursor-pointer select-none"
                    >
                      <Checkbox
                        checked={enabledSeries.includes(s.key)}
                        onCheckedChange={() => toggleSeries(s.key)}
                      />
                      <span
                        className="text-sm font-medium"
                        style={{ color: s.color }}
                      >
                        {s.label}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <Button
              onClick={saveChart}
              className="ml-auto self-end"
              disabled={!enabledSeries.length || isLoading}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              {t("admin.chartBuilder.save", "Save to Dashboard")}
            </Button>
          </div>

          {/* Preview */}
          <div className="rounded-lg border border-border bg-secondary/20 p-4">
            <p className="text-xs text-muted-foreground mb-3 uppercase tracking-wider font-medium">
              {t("admin.chartBuilder.preview", "Preview")}
            </p>
            {isLoading || !analytics ? (
              <div className="h-[300px] flex items-center justify-center">
                <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : (
              <ChartPreview
                data={currentData}
                xKey={currentConfig.xKey}
                series={currentConfig.series}
                chartType={chartType}
                enabledSeries={enabledSeries}
              />
            )}
          </div>
        </CardContent>
      </Card>

      {/* Saved charts dashboard */}
      {savedCharts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
              {t("admin.chartBuilder.saved", "Saved Charts")} ({savedCharts.length})
            </h3>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            {savedCharts.map((chart) => {
              const cfg = DATASET_CONFIG[chart.dataset];
              const data = analytics ? getDataForDataset(analytics, chart.dataset) : [];
              return (
                <Card key={chart.id} className="bg-card border-border">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm font-semibold">{chart.title}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs">
                          {cfg.label}
                        </Badge>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => removeChart(chart.id)}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {isLoading || !analytics ? (
                      <div className="h-[300px] flex items-center justify-center">
                        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      </div>
                    ) : (
                      <ChartPreview
                        data={data}
                        xKey={cfg.xKey}
                        series={cfg.series}
                        chartType={chart.chartType}
                        enabledSeries={chart.enabledSeries}
                      />
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  return (
    <div className="space-y-10">
      <AnalyticsDashboard />
      <DynamicChartBuilder />
    </div>
  );
}
