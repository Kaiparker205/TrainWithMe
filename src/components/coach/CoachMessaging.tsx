"use client";

import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageSquare, Send, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Client {
  id: string;
  client_id: string;
  client: { full_name: string | null; avatar_url: string | null; rank: string | null } | null;
}

interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  coach_client_id: string;
  content: string;
  created_at: string;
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

const useCoachMessages = (coachClientId: string | null) =>
  useQuery<ChatMessage[]>({
    queryKey: ["coach-messages", coachClientId],
    queryFn: () => apiFetch<ChatMessage[]>(`/api/coach/clients/${coachClientId}/messages`),
    enabled: !!coachClientId,
    refetchInterval: 5000, // poll every 5 s (replaces Supabase realtime)
  });

function useSendMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (msg: { coach_client_id: string; content: string }) =>
      apiFetch<ChatMessage>(`/api/coach/clients/${msg.coach_client_id}/messages`, {
        method: "POST",
        body: JSON.stringify({ content: msg.content }),
      }),
    onSuccess: (_, v) =>
      qc.invalidateQueries({ queryKey: ["coach-messages", v.coach_client_id] }),
  });
}

// ─── Component ────────────────────────────────────────────────────────────────

export const CoachMessaging = () => {
  const { data: clients } = useCoachClients();
  const [selectedClient, setSelectedClient] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const selectedRelation = clients?.find((c) => c.id === selectedClient);
  const { data: messages, isLoading } = useCoachMessages(selectedClient);
  const sendMessage = useSendMessage();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!message.trim() || !selectedClient) return;
    sendMessage.mutate({ coach_client_id: selectedClient, content: message.trim() });
    setMessage("");
  };

  if (!clients?.length) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
          <p>No clients yet. Add clients to start messaging.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[600px]">
      {/* Client list */}
      <Card className="md:col-span-1">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Conversations</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <ScrollArea className="h-[520px]">
            {clients.map((client) => {
              const cd = client.client;
              return (
                <button
                  key={client.id}
                  onClick={() => setSelectedClient(client.id)}
                  className={`w-full flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors text-left ${
                    selectedClient === client.id
                      ? "bg-primary/10 border-l-2 border-primary"
                      : ""
                  }`}
                >
                  <Avatar className="h-10 w-10">
                    <AvatarImage src={cd?.avatar_url ?? undefined} />
                    <AvatarFallback>{cd?.full_name?.[0] ?? "?"}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{cd?.full_name ?? "Unknown"}</p>
                    <p className="text-xs text-muted-foreground capitalize">{cd?.rank ?? "Bronze"}</p>
                  </div>
                </button>
              );
            })}
          </ScrollArea>
        </CardContent>
      </Card>

      {/* Chat area */}
      <Card className="md:col-span-2 flex flex-col">
        {selectedClient ? (
          <>
            <CardHeader className="pb-2 border-b">
              <CardTitle className="text-base flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Chat with {selectedRelation?.client?.full_name ?? "Client"}
              </CardTitle>
            </CardHeader>
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {isLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                </div>
              ) : messages?.length === 0 ? (
                <p className="text-center text-muted-foreground py-8">No messages yet. Say hello!</p>
              ) : (
                messages?.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.sender_id === "me" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[70%] rounded-lg px-3 py-2 ${
                        msg.sender_id === "me"
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted"
                      }`}
                    >
                      <p className="text-sm">{msg.content}</p>
                      <p className="text-[10px] opacity-70 mt-1">
                        {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="p-3 border-t flex gap-2">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type a message..."
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
              />
              <Button
                size="icon"
                onClick={handleSend}
                disabled={sendMessage.isPending || !message.trim()}
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </>
        ) : (
          <CardContent className="flex-1 flex items-center justify-center text-muted-foreground">
            <div className="text-center">
              <MessageSquare className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>Select a client to start chatting</p>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
};