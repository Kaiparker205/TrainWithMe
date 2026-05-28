"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Loader2, Mic, Image as ImageIcon, X, MicOff } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import { AudioMessage, RecordingWave } from "@/components/chat/AudioMessage";
import { toast } from "sonner";
import { AITacticalBriefing } from "@/components/partners/AITacticalBriefing";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

type MsgPayload =
  | { type: "text"; text: string }
  | { type: "image"; url: string }
  | { type: "audio"; url: string }
  | { type: "video"; url: string };

function parseContent(content: string): MsgPayload {
  try {
    const p = JSON.parse(content);
    if (p?.type && p?.url) return p as MsgPayload;
  } catch {/* plain text */}
  return { type: "text", text: content };
}

// ─── API helpers ──────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...options });
  if (!res.ok) { const e = await res.json().catch(() => ({ error: res.statusText })); throw new Error(e.error ?? res.statusText); }
  return res.json();
}

async function uploadFile(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  if (!res.ok) throw new Error("Upload failed");
  const { url } = await res.json();
  return url as string;
}

// ─── Bubble renderer ─────────────────────────────────────────────────────────

function MessageBubble({ msg, isMe }: { msg: Message; isMe: boolean }) {
  const payload = parseContent(msg.content);

  const bubbleBase = `rounded-2xl overflow-hidden ${
    isMe
      ? "bg-primary text-primary-foreground rounded-br-sm"
      : "bg-secondary text-secondary-foreground rounded-bl-sm"
  }`;

  const time = (
    <div className={`text-[10px] mt-1 px-3 pb-1 opacity-60 text-right`}>
      {new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
    </div>
  );

  if (payload.type === "image") {
    return (
      <div className={bubbleBase} style={{ maxWidth: 260 }}>
        <a href={payload.url} target="_blank" rel="noreferrer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={payload.url} alt="img" className="w-full object-cover max-h-64 block" />
        </a>
        {time}
      </div>
    );
  }

  if (payload.type === "audio") {
    return (
      <div className={bubbleBase}>
        <AudioMessage url={payload.url} isMe={isMe} messageId={msg.id} />
        {time}
      </div>
    );
  }

  if (payload.type === "video") {
    return (
      <div className={bubbleBase} style={{ maxWidth: 280 }}>
        <video src={payload.url} controls className="w-full max-h-48 block" />
        {time}
      </div>
    );
  }

  // plain text
  return (
    <div className={`${bubbleBase} px-3 pt-2`} style={{ maxWidth: 320 }}>
      <p className="text-sm whitespace-pre-wrap break-words">{payload.text}</p>
      {time}
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface TrainingPartnerChatProps {
  partnershipId: string;
  partnerName: string | null;
  partnerImage: string | null;
}

// ─── Main component ──────────────────────────────────────────────────────────

export function TrainingPartnerChat({ partnershipId, partnerName, partnerImage }: TrainingPartnerChatProps) {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const qc = useQueryClient();
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Text input
  const [input, setInput] = useState("");

  // Image preview before send
  const [imagePreview, setImagePreview] = useState<{ file: File; url: string } | null>(null);

  // Recording state
  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ─── Queries ─────────────────────────────────────────────────────────────

  const { data: messages, isLoading } = useQuery<Message[]>({
    queryKey: ["partner-messages", partnershipId],
    queryFn: () => apiFetch(`/api/partners/${partnershipId}/messages`),
    refetchInterval: 4000,
  });

  const sendMsg = useMutation({
    mutationFn: (content: string) =>
      apiFetch(`/api/partners/${partnershipId}/messages`, {
        method: "POST",
        body: JSON.stringify({ content }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["partner-messages", partnershipId] }),
    onError: () => toast.error("Failed to send"),
  });

  // ─── Auto-scroll ─────────────────────────────────────────────────────────

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ─── Send text ───────────────────────────────────────────────────────────

  const handleSendText = (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || sendMsg.isPending) return;
    sendMsg.mutate(text);
    setInput("");
  };

  // ─── Send image / video ──────────────────────────────────────────────────

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    // video → send directly
    if (file.type.startsWith("video/")) {
      sendMediaFile(file, "video");
      e.target.value = "";
      return;
    }
    // image → preview first
    const url = URL.createObjectURL(file);
    setImagePreview({ file, url });
    e.target.value = "";
  };

  const sendMediaFile = useCallback(async (file: File, type: "image" | "video") => {
    try {
      const url = await uploadFile(file);
      await sendMsg.mutateAsync(JSON.stringify({ type, url }));
    } catch {
      toast.error("Upload failed");
    }
  }, [sendMsg]);

  const confirmImageSend = async () => {
    if (!imagePreview) return;
    await sendMediaFile(imagePreview.file, "image");
    URL.revokeObjectURL(imagePreview.url);
    setImagePreview(null);
  };

  // ─── Voice recording ─────────────────────────────────────────────────────

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });

      // Analyser for live waveform
      const ctx = new AudioContext();
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);
      analyserRef.current = analyser;

      const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => { if (e.data.size > 0) audioChunksRef.current.push(e.data); };
      recorder.start(100);
      mediaRecorderRef.current = recorder;

      setRecording(true);
      setRecSeconds(0);
      timerRef.current = setInterval(() => setRecSeconds((s) => s + 1), 1000);
    } catch {
      toast.error("Microphone access denied");
    }
  };

  const stopRecording = useCallback(async (send: boolean) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    recorder.stop();
    recorder.stream.getTracks().forEach((t) => t.stop());
    analyserRef.current = null;
    setRecording(false);
    setRecSeconds(0);

    if (!send) {
      audioChunksRef.current = [];
      return;
    }

    recorder.onstop = async () => {
      const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
      audioChunksRef.current = [];
      const file = new File([blob], `voice-${Date.now()}.webm`, { type: "audio/webm" });
      try {
        const url = await uploadFile(file);
        await sendMsg.mutateAsync(JSON.stringify({ type: "audio", url }));
      } catch {
        toast.error("Failed to send voice message");
      }
    };
  }, [sendMsg]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      mediaRecorderRef.current?.stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const formatSecs = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border bg-card shrink-0">
        <Avatar className="h-8 w-8">
          <AvatarImage src={partnerImage ?? ""} />
          <AvatarFallback className="bg-primary/10 text-primary text-xs">
            {partnerName?.charAt(0) ?? "?"}
          </AvatarFallback>
        </Avatar>
        <div>
          <p className="font-medium text-sm leading-tight">{partnerName ?? t("partners.partner", "Partner")}</p>
          <p className="text-[11px] text-muted-foreground">{t("partners.online", "Training Partner")}</p>
        </div>
      </div>

      <AITacticalBriefing messages={messages ?? []} />

      {/* Image preview overlay */}
      {imagePreview && (
        <div className="absolute inset-0 z-50 bg-black/80 flex flex-col items-center justify-center gap-4 p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imagePreview.url} alt="preview" className="max-h-[60vh] rounded-xl object-contain" />
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => { URL.revokeObjectURL(imagePreview.url); setImagePreview(null); }}>
              <X className="w-4 h-4 mr-2" />Cancel
            </Button>
            <Button onClick={confirmImageSend} disabled={sendMsg.isPending}>
              {sendMsg.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
              Send
            </Button>
          </div>
        </div>
      )}

      {/* Messages */}
      <ScrollArea className="flex-1 px-4 py-3">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
          </div>
        ) : !messages || messages.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-10">
            {t("partners.noMessages", "No messages yet. Say hi! 👋")}
          </p>
        ) : (
          <div className="space-y-2">
            {messages.map((msg) => {
              const isMe = msg.senderId === session?.user?.id;
              return (
                <div key={msg.id} className={`flex items-end gap-2 ${isMe ? "justify-end" : "justify-start"}`}>
                  {!isMe && (
                    <Avatar className="h-6 w-6 shrink-0 mb-1">
                      <AvatarImage src={partnerImage ?? ""} />
                      <AvatarFallback className="text-[10px] bg-primary/10">{partnerName?.charAt(0)}</AvatarFallback>
                    </Avatar>
                  )}
                  <MessageBubble msg={msg} isMe={isMe} />
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </ScrollArea>

      {/* Input bar */}
      <div className="px-3 py-2 border-t border-border bg-card shrink-0">
        {recording ? (
          /* Recording UI */
          <div className="flex items-center gap-2 h-11">
            {/* Cancel */}
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 text-muted-foreground"
              onClick={() => stopRecording(false)}
            >
              <X className="w-5 h-5" />
            </Button>
            {/* Live waveform + timer */}
            <div className="flex-1 flex items-center gap-2 px-2 py-1 rounded-full bg-red-500/10">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
              <RecordingWave analyserRef={analyserRef} seconds={recSeconds} />
            </div>
            {/* Send recording */}
            <Button
              type="button"
              size="icon"
              className="shrink-0 bg-primary rounded-full"
              onClick={() => stopRecording(true)}
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        ) : (
          /* Normal input */
          <form onSubmit={handleSendText} className="flex items-center gap-2">
            {/* Image / video picker */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 text-muted-foreground hover:text-primary"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageIcon className="w-5 h-5" />
            </Button>

            {/* Text input */}
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("partners.messagePlaceholder", "Message...")}
              className="flex-1 rounded-full bg-secondary border-none focus-visible:ring-0 focus-visible:ring-offset-0"
            />

            {/* Send text OR mic */}
            {input.trim() ? (
              <Button
                type="submit"
                size="icon"
                className="shrink-0 rounded-full"
                disabled={sendMsg.isPending}
              >
                {sendMsg.isPending
                  ? <Loader2 className="w-4 h-4 animate-spin" />
                  : <Send className="w-4 h-4" />}
              </Button>
            ) : (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="shrink-0 text-muted-foreground hover:text-primary"
                onMouseDown={startRecording}
                onTouchStart={startRecording}
                title="Hold to record"
              >
                <Mic className="w-5 h-5" />
              </Button>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
