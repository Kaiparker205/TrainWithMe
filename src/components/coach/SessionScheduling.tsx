"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Calendar, Clock, Plus, Loader2, CheckCircle, XCircle, Users } from "lucide-react";
import { format, parseISO, isAfter, isBefore } from "date-fns";
import { useToast } from "@/hooks/use-toast";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Client {
  id: string;
  client_id: string;
  client: { full_name: string | null } | null;
}

interface Booking {
  id: string;
  athlete_id: string;
  scheduled_at: string;
  duration_minutes: number;
  status: string | null;
  notes: string | null;
}

// ─── API helpers ──────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

const useCoachClients = () =>
  useQuery<Client[]>({
    queryKey: ["coach-clients"],
    queryFn: () => apiFetch<Client[]>("/api/coach/clients"),
  });

const useCoachBookings = () =>
  useQuery<Booking[]>({
    queryKey: ["coach-bookings"],
    queryFn: () => apiFetch<Booking[]>("/api/coach/bookings"),
  });

function useCreateBooking() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: { athlete_id: string; scheduled_at: string; duration_minutes: number; notes: string }) =>
      apiFetch<Booking>("/api/coach/bookings", { method: "POST", body: JSON.stringify(data) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coach-bookings"] }),
  });
}

function useUpdateBookingStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiFetch<Booking>(`/api/coach/bookings/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["coach-bookings"] }),
  });
}

// ─── Styling ──────────────────────────────────────────────────────────────────

const statusColors: Record<string, string> = {
  pending:   "bg-yellow-500/20 text-yellow-400 border-yellow-500/50",
  confirmed: "bg-green-500/20 text-green-400 border-green-500/50",
  cancelled: "bg-destructive/20 text-destructive border-destructive/50",
  completed: "bg-primary/20 text-primary border-primary/50",
};

// ─── Component ────────────────────────────────────────────────────────────────

export const SessionScheduling = () => {
  const { data: bookings, isLoading } = useCoachBookings();
  const { data: clients } = useCoachClients();
  const createBooking  = useCreateBooking();
  const updateStatus   = useUpdateBookingStatus();
  const { toast } = useToast();
  const [createOpen, setCreateOpen] = useState(false);
  const [newBooking, setNewBooking] = useState({
    athlete_id:       "",
    date:             "",
    time:             "09:00",
    duration_minutes: 60,
    notes:            "",
  });

  const handleCreate = () => {
    if (!newBooking.athlete_id || !newBooking.date) {
      toast({ title: "Fill required fields", variant: "destructive" });
      return;
    }
    const scheduled_at = `${newBooking.date}T${newBooking.time}:00`;
    createBooking.mutate(
      { athlete_id: newBooking.athlete_id, scheduled_at, duration_minutes: newBooking.duration_minutes, notes: newBooking.notes },
      {
        onSuccess: () => {
          setCreateOpen(false);
          setNewBooking({ athlete_id: "", date: "", time: "09:00", duration_minutes: 60, notes: "" });
          toast({ title: "Session scheduled!" });
        },
      }
    );
  };

  const upcomingSessions = bookings?.filter(
    (b) => isAfter(parseISO(b.scheduled_at), new Date()) && b.status !== "cancelled"
  ) ?? [];
  const pastSessions = bookings?.filter(
    (b) => isBefore(parseISO(b.scheduled_at), new Date()) || b.status === "cancelled"
  ) ?? [];

  const getClientName = (athleteId: string) =>
    clients?.find((c) => c.client_id === athleteId)?.client?.full_name ?? "Unknown";

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-semibold">Session Calendar</h2>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" />Schedule Session</Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader><DialogTitle>Schedule New Session</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">Client *</label>
                <Select value={newBooking.athlete_id} onValueChange={(v) => setNewBooking((b) => ({ ...b, athlete_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select client..." /></SelectTrigger>
                  <SelectContent>
                    {clients?.map((c) => (
                      <SelectItem key={c.id} value={c.client_id}>
                        {c.client?.full_name ?? "Unknown"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Date *</label>
                  <Input type="date" value={newBooking.date} onChange={(e) => setNewBooking((b) => ({ ...b, date: e.target.value }))} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Time</label>
                  <Input type="time" value={newBooking.time} onChange={(e) => setNewBooking((b) => ({ ...b, time: e.target.value }))} />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Duration (min)</label>
                <Input type="number" min={15} step={15} value={newBooking.duration_minutes} onChange={(e) => setNewBooking((b) => ({ ...b, duration_minutes: parseInt(e.target.value) || 60 }))} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Notes</label>
                <Textarea value={newBooking.notes} onChange={(e) => setNewBooking((b) => ({ ...b, notes: e.target.value }))} placeholder="Session details..." />
              </div>
              <Button onClick={handleCreate} disabled={createBooking.isPending} className="w-full">
                {createBooking.isPending && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Schedule Session
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-8"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
      ) : (
        <>
          {/* Upcoming */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Calendar className="w-4 h-4 text-primary" />
                Upcoming Sessions ({upcomingSessions.length})
              </CardTitle>
            </CardHeader>
            <CardContent>
              {upcomingSessions.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">No upcoming sessions</p>
              ) : (
                <div className="space-y-3">
                  {upcomingSessions.map((session) => (
                    <div key={session.id} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                          <Users className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{getClientName(session.athlete_id)}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Calendar className="w-3 h-3" />
                            {format(parseISO(session.scheduled_at), "MMM d, yyyy")}
                            <Clock className="w-3 h-3 ml-1" />
                            {format(parseISO(session.scheduled_at), "HH:mm")}
                            <span>• {session.duration_minutes}min</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className={statusColors[session.status ?? "pending"]}>
                          {session.status ?? "pending"}
                        </Badge>
                        {session.status === "pending" && (
                          <>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-green-500" onClick={() => updateStatus.mutate({ id: session.id, status: "confirmed" })}>
                              <CheckCircle className="w-4 h-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 text-destructive" onClick={() => updateStatus.mutate({ id: session.id, status: "cancelled" })}>
                              <XCircle className="w-4 h-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Past */}
          {pastSessions.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-base text-muted-foreground">
                  Past Sessions ({pastSessions.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {pastSessions.slice(0, 10).map((session) => (
                    <div key={session.id} className="flex items-center justify-between p-2 rounded bg-muted/30 opacity-70">
                      <div>
                        <p className="text-sm font-medium">{getClientName(session.athlete_id)}</p>
                        <p className="text-xs text-muted-foreground">
                          {format(parseISO(session.scheduled_at), "MMM d, yyyy HH:mm")}
                        </p>
                      </div>
                      <Badge variant="outline" className={statusColors[session.status ?? "pending"]}>
                        {session.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};