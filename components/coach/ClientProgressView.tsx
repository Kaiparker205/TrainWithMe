import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Flame, TrendingUp, Dumbbell, Calendar, ChevronRight, Loader2, Eye } from "lucide-react";
import { useAllClientsProgress, useClientProgress } from "@/hooks/useClientProgress";
import { formatDistanceToNow, format } from "date-fns";
import { TablePagination } from "@/components/ui/table-pagination";

const LOG_PAGE_SIZE = 10;

const ClientDetailModal = ({ clientId, clientName }: { clientId: string; clientName: string }) => {
  const { data: clientProgress, isLoading } = useClientProgress(clientId);
  const [logPage, setLogPage] = useState(1);

  if (isLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!clientProgress) {
    return <p className="text-muted-foreground">No data available</p>;
  }

  return (
    <div className="space-y-6">
      {/* Client Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="bg-orange-500/10 border-orange-500/20">
          <CardContent className="pt-3 pb-2 text-center">
            <Flame className="w-5 h-5 text-orange-500 mx-auto mb-1" />
            <div className="text-xl font-bold">{clientProgress.currentStreak}</div>
            <div className="text-xs text-muted-foreground">Current Streak</div>
          </CardContent>
        </Card>
        <Card className="bg-purple-500/10 border-purple-500/20">
          <CardContent className="pt-3 pb-2 text-center">
            <TrendingUp className="w-5 h-5 text-purple-500 mx-auto mb-1" />
            <div className="text-xl font-bold">{clientProgress.longestStreak}</div>
            <div className="text-xs text-muted-foreground">Best Streak</div>
          </CardContent>
        </Card>
        <Card className="bg-primary/10 border-primary/20">
          <CardContent className="pt-3 pb-2 text-center">
            <Dumbbell className="w-5 h-5 text-primary mx-auto mb-1" />
            <div className="text-xl font-bold">{clientProgress.totalWorkouts}</div>
            <div className="text-xs text-muted-foreground">Total Workouts</div>
          </CardContent>
        </Card>
        <Card className="bg-yellow-500/10 border-yellow-500/20">
          <CardContent className="pt-3 pb-2 text-center">
            <span className="text-lg mb-1 block">⚡</span>
            <div className="text-xl font-bold">{clientProgress.multiplier.toFixed(2)}x</div>
            <div className="text-xs text-muted-foreground">XP Multiplier</div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Progress */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Recent Workout Logs
          </CardTitle>
        </CardHeader>
        <CardContent>
          {clientProgress.recentProgress.length === 0 ? (
            <p className="text-muted-foreground text-sm py-4 text-center">
              No workout logs yet
            </p>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Metric</TableHead>
                    <TableHead>Value</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clientProgress.recentProgress
                    .slice((logPage - 1) * LOG_PAGE_SIZE, logPage * LOG_PAGE_SIZE)
                    .map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">{log.metric_name}</TableCell>
                        <TableCell>
                          {log.metric_value} {log.metric_unit || ""}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm">
                          {format(new Date(log.recorded_at), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">
                          {log.notes || "-"}
                        </TableCell>
                      </TableRow>
                    ))}
                </TableBody>
              </Table>
              <TablePagination
                total={clientProgress.recentProgress.length}
                page={logPage}
                pageSize={LOG_PAGE_SIZE}
                onPageChange={setLogPage}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export const ClientProgressView = () => {
  const { data: clientsProgress, isLoading } = useAllClientsProgress();
  const [selectedClient, setSelectedClient] = useState<{ id: string; name: string } | null>(null);

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-12 flex items-center justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </CardContent>
      </Card>
    );
  }

  if (!clientsProgress?.length) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No client progress data yet.</p>
          <p className="text-sm">Add clients to track their workouts and streaks.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {clientsProgress.map((client) => (
          <Card key={client.clientId} className="hover:border-primary/50 transition-colors">
            <CardContent className="pt-4">
              <div className="flex items-center gap-3 mb-3">
                <Avatar className="h-12 w-12">
                  <AvatarImage src={client.avatar || undefined} />
                  <AvatarFallback>{client.clientName[0]}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <h3 className="font-medium">{client.clientName}</h3>
                  <p className="text-sm text-muted-foreground">
                    {client.rank} • Level {client.level}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 mb-3">
                <div className="text-center p-2 rounded bg-orange-500/10">
                  <Flame className="w-4 h-4 text-orange-500 mx-auto mb-1" />
                  <div className="text-sm font-bold">{client.currentStreak}</div>
                  <div className="text-[10px] text-muted-foreground">Streak</div>
                </div>
                <div className="text-center p-2 rounded bg-primary/10">
                  <Dumbbell className="w-4 h-4 text-primary mx-auto mb-1" />
                  <div className="text-sm font-bold">{client.workoutsThisWeek}</div>
                  <div className="text-[10px] text-muted-foreground">This Week</div>
                </div>
                <div className="text-center p-2 rounded bg-yellow-500/10">
                  <span className="text-sm">⚡</span>
                  <div className="text-sm font-bold">{client.multiplier.toFixed(1)}x</div>
                  <div className="text-[10px] text-muted-foreground">Multiplier</div>
                </div>
              </div>

              {client.lastWorkout && (
                <p className="text-xs text-muted-foreground mb-3">
                  Last workout: {formatDistanceToNow(new Date(client.lastWorkout), { addSuffix: true })}
                </p>
              )}

              <Dialog>
                <DialogTrigger asChild>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full"
                    onClick={() => setSelectedClient({ id: client.clientId, name: client.clientName })}
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    View Details
                    <ChevronRight className="w-4 h-4 ml-auto" />
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="flex items-center gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={client.avatar || undefined} />
                        <AvatarFallback>{client.clientName[0]}</AvatarFallback>
                      </Avatar>
                      {client.clientName}'s Progress
                    </DialogTitle>
                  </DialogHeader>
                  <ClientDetailModal clientId={client.clientId} clientName={client.clientName} />
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
