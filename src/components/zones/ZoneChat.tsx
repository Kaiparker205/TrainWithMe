"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Loader2, Mic, Paperclip, X, FileText, Download } from "lucide-react";
import { useSession } from "next-auth/react";
import { useTranslation } from "react-i18next";
import { AudioMessage, RecordingWave } from "@/components/chat/AudioMessage";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

interface ZoneMessage {
  id: string;
  senderId: string;
  content: string;
  createdAt: string;
  sender: {
    name: string | null;
    profile: { name: string | null; avatarUrl: string | null } | null;
  };
}

type MsgPayload =
  | { type: "text"; text: string }
  | { type: "image"; url: string }
  | { type: "audio"; url: string }
  | { type: "video"; url: string }
  | { type: "file"; url: string; name: string; size: number };

function parseContent(content: string): MsgPayload {
  try {
    const p = JSON.parse(content);
    if (p?.type && (p?.url || p?.text)) return p as MsgPayload;
  } catch {/* plain text */}
  return { type: "text", text: content };
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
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

function MessageBubble({ msg, isMe }: { msg: ZoneMessage; isMe: boolean }) {
  const payload = parseContent(msg.content);

  const bubbleBase = `rounded-2xl overflow-hidden ${
    isMe
      ? "bg-primary text-primary-foreground rounded-br-sm"
      : "bg-secondary text-secondary-foreground rounded-bl-sm"
  }`;

  const time = (
    <div className="text-[10px] mt-1 px-3 pb-1 opacity-60 text-right">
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

  if (payload.type === "file") {
    return (
      <div className={bubbleBase}>
        <a
          href={payload.url}
          target="_blank"
          rel="noreferrer"
          download={payload.name}
          className="flex items-center gap-2.5 px-3 py-2.5 min-w-[200px] max-w-[280px]"
        >
          <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isMe ? "bg-primary-foreground/20" : "bg-primary/10"}`}>
            <FileText className="w-4 h-4" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{payload.name}</p>
            <p className="text-[10px] opacity-70">{formatFileSize(payload.size)}</p>
          </div>
          <Download className="w-3.5 h-3.5 shrink-0 opacity-70" />
        </a>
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

interface ZoneChatProps {
  zoneId: string;
}

// ─── Main component ──────────────────────────────────────────────────────────

export function ZoneChat({ zoneId }: ZoneChatProps) {
  const { t } = useTranslation();
  const { data: session } = useSession();
  const qc = useQueryClient();
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [input, setInput] = useState("");
  const [imagePreview, setImagePreview] = useState<{ file: File; url: string } | null>(null);
  const [uploadingFile, setUploadingFile] = useState(false);

  const [recording, setRecording] = useState(false);
  const [recSeconds, setRecSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // ─── Queries ─────────────────────────────────────────────────────────────

  const { data: messages, isLoading } = useQuery<ZoneMessage[]>({
    queryKey: ["zone-messages", zoneId],
    queryFn: () => apiFetch(`/api/zones/${zoneId}/messages`),
    refetchInterval: 3000,
    enabled: !!zoneId,
  });

  const sendMsg = useMutation({
    mutationFn: (content: string) =>
      apiFetch(`/api/zones/${zoneId}/messages`, { method: "POST", body: JSON.stringify({ content }) }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["zone-messages", zoneId] }),
    onError: () => toast.error(t("zones.chatSendFailed", "Failed to send")),
  });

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

  // ─── Send image / video / file ────────────────────────────────────────────

  const sendMediaFile = useCallback(async (file: File, type: "image" | "video" | "audio") => {
    try {
      const url = await uploadFile(file);
      await sendMsg.mutateAsync(JSON.stringify({ type, url }));
    } catch {
      toast.error(t("zones.chatUploadFailed", "Upload failed"));
    }
  }, [sendMsg, t]);

  const sendGenericFile = useCallback(async (file: File) => {
    setUploadingFile(true);
    try {
      const url = await uploadFile(file);
      await sendMsg.mutateAsync(JSON.stringify({ type: "file", url, name: file.name, size: file.size }));
    } catch {
      toast.error(t("zones.chatUploadFailed", "Upload failed"));
    } finally {
      setUploadingFile(false);
    }
  }, [sendMsg, t]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith("video/")) {
      sendMediaFile(file, "video");
    } else if (file.type.startsWith("audio/")) {
      sendMediaFile(file, "audio");
    } else if (file.type.startsWith("image/")) {
      const url = URL.createObjectURL(file);
      setImagePreview({ file, url });
    } else {
      sendGenericFile(file);
    }
    e.target.value = "";
  };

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
      toast.error(t("zones.micDenied", "Microphone access denied"));
    }
  };

  const stopRecording = useCallback(async (send: boolean) => {
    if (timerRef.current) clearInterval(timerRef.current);
    const recorder = mediaRecorderRef.current;
    if (!recorder) return;

    recorder.stop();
    recorder.stream.getTracks().forEach((tr) => tr.stop());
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
        toast.error(t("zones.chatVoiceFailed", "Failed to send voice message"));
      }
    };
  }, [sendMsg, t]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      mediaRecorderRef.current?.stream?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <div className="flex flex-col h-[520px] bg-background relative rounded-lg border border-border overflow-hidden">
      {/* Image preview overlay */}
      {imagePreview && (
        <div className="absolute inset-0 z-50 bg-black/80 flex flex-col items-center justify-center gap-4 p-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={imagePreview.url} alt="preview" className="max-h-[60vh] rounded-xl object-contain" />
          <div className="flex gap-3">
            <Button variant="outline" onClick={() => { URL.revokeObjectURL(imagePreview.url); setImagePreview(null); }}>
              <X className="w-4 h-4 mr-2" />{t("common.cancel", "Cancel")}
            </Button>
            <Button onClick={confirmImageSend} disabled={sendMsg.isPending}>
              {sendMsg.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
              {t("zones.chatSend", "Send")}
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
            {t("zones.chatNoMessages", "No messages yet. Say hi to the zone! 👋")}
          </p>
        ) : (
          <div className="space-y-3">
            {messages.map((msg) => {
              const isMe = msg.senderId === session?.user?.id;
              const senderName = msg.sender?.profile?.name ?? msg.sender?.name ?? t("zones.athlete", "Athlete");
              return (
                <div key={msg.id} className={`flex items-end gap-2 ${isMe ? "justify-end" : "justify-start"}`}>
                  {!isMe && (
                    <Avatar className="h-6 w-6 shrink-0 mb-1">
                      <AvatarImage src={msg.sender?.profile?.avatarUrl ?? ""} />
                      <AvatarFallback className="text-[10px] bg-primary/10">{senderName.charAt(0)}</AvatarFallback>
                    </Avatar>
                  )}
                  <div className="flex flex-col" style={{ maxWidth: "80%" }}>
                    {!isMe && (
                      <span className="text-[11px] text-muted-foreground mb-0.5 ml-1">{senderName}</span>
                    )}
                    <MessageBubble msg={msg} isMe={isMe} />
                  </div>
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
          <div className="flex items-center gap-2 h-11">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 text-muted-foreground"
              onClick={() => stopRecording(false)}
            >
              <X className="w-5 h-5" />
            </Button>
            <div className="flex-1 flex items-center gap-2 px-2 py-1 rounded-full bg-red-500/10">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
              <RecordingWave analyserRef={analyserRef} seconds={recSeconds} />
            </div>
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
          <form onSubmit={handleSendText} className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*,audio/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv,.zip"
              className="hidden"
              onChange={handleFileChange}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 text-muted-foreground hover:text-primary"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingFile}
            >
              {uploadingFile ? <Loader2 className="w-5 h-5 animate-spin" /> : <Paperclip className="w-5 h-5" />}
            </Button>

            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("zones.chatPlaceholder", "Message the zone...")}
              className="flex-1 rounded-full bg-secondary border-none focus-visible:ring-0 focus-visible:ring-offset-0"
            />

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
                title={t("zones.chatHoldToRecord", "Hold to record")}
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

export default ZoneChat;
