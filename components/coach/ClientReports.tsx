import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FileText, Download, Loader2, TrendingUp, Flame, Dumbbell, Target } from "lucide-react";
import { useCoachClients } from "@/hooks/useCoachDashboard";
import { useClientProgress } from "@/hooks/useClientProgress";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const ClientReportContent = ({ clientId, clientName, onExport }: { clientId: string; clientName: string; onExport: (content: string) => void }) => {
  const { data: progress, isLoading } = useClientProgress(clientId);

  if (isLoading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>;
  if (!progress) return <p className="text-muted-foreground text-center py-4">No data available</p>;

  const reportContent = `
# Performance Report: ${clientName}
Generated: ${format(new Date(), "MMMM d, yyyy")}

## Overview
- Current Streak: ${progress.currentStreak} days
- Longest Streak: ${progress.longestStreak} days
- Total Workouts: ${progress.totalWorkouts}
- XP Multiplier: ${progress.multiplier.toFixed(2)}x

## Recent Progress
${progress.recentProgress.map(p => `- ${p.metric_name}: ${p.metric_value} ${p.metric_unit || ""} (${format(new Date(p.recorded_at), "MMM d, yyyy")})`).join("\n") || "No recent logs"}
  `.trim();

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="bg-orange-500/10 border-orange-500/20">
          <CardContent className="pt-3 pb-2 text-center">
            <Flame className="w-5 h-5 text-orange-500 mx-auto mb-1" />
            <div className="text-xl font-bold">{progress.currentStreak}</div>
            <div className="text-xs text-muted-foreground">Current Streak</div>
          </CardContent>
        </Card>
        <Card className="bg-purple-500/10 border-purple-500/20">
          <CardContent className="pt-3 pb-2 text-center">
            <TrendingUp className="w-5 h-5 text-purple-500 mx-auto mb-1" />
            <div className="text-xl font-bold">{progress.longestStreak}</div>
            <div className="text-xs text-muted-foreground">Best Streak</div>
          </CardContent>
        </Card>
        <Card className="bg-primary/10 border-primary/20">
          <CardContent className="pt-3 pb-2 text-center">
            <Dumbbell className="w-5 h-5 text-primary mx-auto mb-1" />
            <div className="text-xl font-bold">{progress.totalWorkouts}</div>
            <div className="text-xs text-muted-foreground">Total Workouts</div>
          </CardContent>
        </Card>
        <Card className="bg-yellow-500/10 border-yellow-500/20">
          <CardContent className="pt-3 pb-2 text-center">
            <Target className="w-5 h-5 text-yellow-500 mx-auto mb-1" />
            <div className="text-xl font-bold">{progress.multiplier.toFixed(2)}x</div>
            <div className="text-xs text-muted-foreground">Multiplier</div>
          </CardContent>
        </Card>
      </div>

      {progress.recentProgress.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Recent Metrics</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {progress.recentProgress.slice(0, 10).map(log => (
                <div key={log.id} className="flex justify-between items-center p-2 rounded bg-muted/50">
                  <div>
                    <span className="font-medium text-sm">{log.metric_name}</span>
                    <span className="text-muted-foreground text-sm ml-2">
                      {log.metric_value} {log.metric_unit || ""}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">{format(new Date(log.recorded_at), "MMM d")}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Button className="w-full" onClick={() => onExport(reportContent)}>
        <Download className="w-4 h-4 mr-2" />
        Download Report
      </Button>
    </div>
  );
};

export const ClientReports = () => {
  const { data: clients } = useCoachClients();
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const { toast } = useToast();

  const selectedClient = clients?.find(c => (c as any).client_id === selectedClientId);

  const handleExport = (content: string) => {
    const blob = new Blob([content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `report_${(selectedClient?.client as any)?.full_name?.replace(/\s+/g, "_") || "client"}_${format(new Date(), "yyyy-MM-dd")}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Report downloaded!" });
  };

  if (!clients?.length) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No clients yet. Add clients to generate reports.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Select value={selectedClientId || ""} onValueChange={setSelectedClientId}>
          <SelectTrigger className="w-[300px]">
            <SelectValue placeholder="Select a client for report..." />
          </SelectTrigger>
          <SelectContent>
            {clients.map(c => (
              <SelectItem key={c.id} value={(c as any).client_id}>
                {(c.client as any)?.full_name || "Unknown"}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {selectedClientId && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-3">
              <Avatar className="h-8 w-8">
                <AvatarImage src={(selectedClient?.client as any)?.avatar_url || undefined} />
                <AvatarFallback>{(selectedClient?.client as any)?.full_name?.[0] || "?"}</AvatarFallback>
              </Avatar>
              {(selectedClient?.client as any)?.full_name || "Client"}'s Performance Report
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ClientReportContent
              clientId={selectedClientId}
              clientName={(selectedClient?.client as any)?.full_name || "Client"}
              onExport={handleExport}
            />
          </CardContent>
        </Card>
      )}
    </div>
  );
};
