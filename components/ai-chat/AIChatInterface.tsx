"use client";

import { useState, useRef, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Brain, Send, Loader2, User, Bot, Trash2, ChevronDown } from "lucide-react";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import ReactMarkdown from "react-markdown";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { OllamaTerminal } from "@/components/ai-coach/OllamaTerminal";
import { Terminal } from "lucide-react";

// ─── Types ────────────────────────────────────────────────────────────────────

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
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

// ─── Component ────────────────────────────────────────────────────────────────

interface AIChatInterfaceProps {
  onPlanSaved?: () => void;
}

const MODELS = {
  groq: [
    { id: "llama-3.3-70b-versatile", label: "Llama 3.3 70B", badge: "Best" },
    { id: "llama-3.1-8b-instant",    label: "Llama 3.1 8B",  badge: "Fast" },
    { id: "mixtral-8x7b-32768",      label: "Mixtral 8x7B",  badge: "" },
  ],
  gemini: [
    { id: "gemini-2.0-flash",  label: "Gemini 2.0 Flash", badge: "Fast" },
    { id: "gemini-1.5-pro",    label: "Gemini 1.5 Pro",   badge: "Best" },
    { id: "gemini-1.5-flash",  label: "Gemini 1.5 Flash", badge: "" },
  ],
  ollama: [
    { id: "llama3.2:1b", label: "Llama 3.2 1B", badge: "Local" },
  ],
};

const AIChatInterface = ({ onPlanSaved }: AIChatInterfaceProps) => {
  const { t } = useTranslation();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [model, setModel] = useState("llama-3.3-70b-versatile");
  const [terminalOpen, setTerminalOpen] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Load chat history on mount
  useEffect(() => {
    apiFetch<Message[]>("/api/ai/coach/chat/history")
      .then((data) => setMessages(data))
      .catch(() => {}); // silently ignore — empty state is fine
  }, []);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      content: input.trim(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    let assistantContent = "";

    try {
      // POST to our Next.js streaming route which calls the AI and persists both messages
      const response = await fetch("/api/ai/coach/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model,
          messages: messages.concat(userMessage).map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to get response");
      }

      if (!response.body) throw new Error("No response body");

      const reader  = response.body.getReader();
      const decoder = new TextDecoder();
      let textBuffer = "";
      let streamDone = false;

      // Placeholder for streaming assistant reply
      const assistantId = crypto.randomUUID();
      setMessages((prev) => [
        ...prev,
        { id: assistantId, role: "assistant", content: "" },
      ]);

      while (!streamDone) {
        const { done, value } = await reader.read();
        if (done) break;

        textBuffer += decoder.decode(value, { stream: true });

        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") { streamDone = true; break; }

          try {
            const parsed  = JSON.parse(jsonStr);
            // Handle plan-saved signal from server
            if (parsed._meta?.planSaved) {
              onPlanSaved?.();
              continue;
            }
            const content = parsed.choices?.[0]?.delta?.content as string | undefined;
            if (content) {
              assistantContent += content;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId ? { ...m, content: assistantContent } : m
                )
              );
            }
          } catch {
            textBuffer = line + "\n" + textBuffer;
            break;
          }
        }
      }
    } catch (error: unknown) {
      toast({
        title: t("common.error"),
        description: error instanceof Error ? error.message : t("aiCoach.chatError"),
        variant: "destructive",
      });
      setMessages((prev) => prev.filter((m) => m.content !== ""));
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = async () => {
    try {
      await apiFetch("/api/ai/coach/chat/history", { method: "DELETE" });
      setMessages([]);
      toast({ title: t("aiCoach.chatClearedTitle"), description: t("aiCoach.chatClearedDesc") });
    } catch (e: unknown) {
      toast({ title: t("common.error"), description: e instanceof Error ? e.message : t("aiCoach.chatClearFailed"), variant: "destructive" });
    }
  };

  return (
    <Card className="bg-card border-border flex flex-col h-[600px]">
      <CardHeader className="pb-3 border-b border-border">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <CardTitle className="flex items-center gap-2 text-base">
            <Brain className="w-5 h-5 text-primary" />
            {t("aiCoach.chatTitle")}
          </CardTitle>
          <div className="flex items-center gap-2">
            <Select value={model} onValueChange={setModel} disabled={isLoading}>
              <SelectTrigger className="h-8 text-xs w-44 bg-secondary border-border gap-1">
                <SelectValue />
                <ChevronDown className="w-3 h-3 opacity-50" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectLabel className="text-xs text-muted-foreground px-2 py-1">Groq</SelectLabel>
                  {MODELS.groq.map((m) => (
                    <SelectItem key={m.id} value={m.id} className="text-xs">
                      <span>{m.label}</span>
                      {m.badge && <span className="ml-2 text-[10px] text-primary opacity-70">{m.badge}</span>}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel className="text-xs text-muted-foreground px-2 py-1">Gemini</SelectLabel>
                  {MODELS.gemini.map((m) => (
                    <SelectItem key={m.id} value={m.id} className="text-xs">
                      <span>{m.label}</span>
                      {m.badge && <span className="ml-2 text-[10px] text-blue-400 opacity-70">{m.badge}</span>}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel className="text-xs text-muted-foreground px-2 py-1">Ollama (Local)</SelectLabel>
                  {MODELS.ollama.map((m) => (
                    <SelectItem key={m.id} value={m.id} className="text-xs">
                      <span>{m.label}</span>
                      {m.badge && <span className="ml-2 text-[10px] text-emerald-500 opacity-70">{m.badge}</span>}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setTerminalOpen(true)}
              className="h-8 px-2 bg-zinc-950 border-emerald-900/50 text-emerald-500 hover:text-emerald-400 hover:bg-emerald-950/30"
            >
              <Terminal className="w-3.5 h-3.5 mr-1.5" />
              <span className="text-[10px] font-mono tracking-tighter uppercase">Local Runtime</span>
            </Button>

            {messages.length > 0 && (
              <Button variant="ghost" size="sm" onClick={clearHistory} className="h-8 px-2">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            )}
          </div>
        </div>
        <OllamaTerminal open={terminalOpen} onOpenChange={setTerminalOpen} />
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0 overflow-hidden">
        <ScrollArea className="flex-1 p-4">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground space-y-4 py-12">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                <Bot className="w-8 h-8 text-primary" />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">{t("aiCoach.botReady")}</h3>
                <p className="text-sm max-w-sm">
                  {t("aiCoach.botGreeting")}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 justify-center max-w-md">
                {[
                  t("aiCoach.suggestion1"),
                  t("aiCoach.suggestion2"),
                  t("aiCoach.suggestion3"),
                ].map((suggestion) => (
                  <Button
                    key={suggestion}
                    variant="outline"
                    size="sm"
                    onClick={() => setInput(suggestion)}
                    className="text-xs"
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  {message.role === "assistant" && (
                    <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Bot className="w-4 h-4 text-primary" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] rounded-lg px-4 py-2 ${
                      message.role === "user"
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted"
                    }`}
                  >
                    {message.role === "assistant" ? (
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <ReactMarkdown>{message.content || "..."}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="text-sm">{message.content}</p>
                    )}
                  </div>
                  {message.role === "user" && (
                    <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              ))}
              {isLoading && messages[messages.length - 1]?.content === "" && (
                <div className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                    <Loader2 className="w-4 h-4 text-primary animate-spin" />
                  </div>
                </div>
              )}
              <div ref={scrollRef} />
            </div>
          )}
        </ScrollArea>

        <form onSubmit={handleSubmit} className="p-4 border-t border-border">
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t("aiCoach.chatPlaceholder")}
              disabled={isLoading}
              className="flex-1"
            />
            <Button type="submit" disabled={isLoading || !input.trim()}>
              {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default AIChatInterface;