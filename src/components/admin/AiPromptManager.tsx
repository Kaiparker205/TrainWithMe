"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Settings, Sparkles, Loader2, Save, Search, AlertCircle } from "lucide-react";
import { toast } from "sonner";

interface AiPrompt {
  id: string;
  action: string;
  systemPrompt: string | null;
  userTemplate: string;
  description: string | null;
}

export function AiPromptManager() {
  const [prompts, setPrompts] = useState<AiPrompt[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedPrompt, setSelectedPrompt] = useState<AiPrompt | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchPrompts();
  }, []);

  const fetchPrompts = async () => {
    try {
      const res = await fetch("/api/admin/ai-prompts");
      const data = await res.json();
      if (Array.isArray(data)) {
        setPrompts(data);
      } else {
        console.error("Received non-array data from API:", data);
        setPrompts([]);
      }
    } catch (e) {
      console.error("Failed to fetch prompts");
      setPrompts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!selectedPrompt) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/ai-prompts/${selectedPrompt.id}`, {
        method: "PATCH",
        body: JSON.stringify(selectedPrompt),
      });
      if (!res.ok) throw new Error("Failed to save");
      toast.success(`Prompt "${selectedPrompt.action}" updated!`);
      fetchPrompts();
    } catch (e) {
      toast.error("Save failed");
    } finally {
      setSaving(false);
    }
  };

  const filtered = prompts.filter(p => p.action.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 border-primary/20 hover:border-primary/50">
          <Settings className="w-4 h-4" />
          AI Prompt Governance
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-4xl h-[85vh] flex flex-col p-6 bg-slate-950 border-white/10 text-white">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary" />
            <DialogTitle className="text-xl font-heading font-black uppercase tracking-tighter">Neural Command Center</DialogTitle>
          </div>
          <p className="text-xs text-muted-foreground italic">Modify AI behavioral matrices and linguistic constraints in real-time.</p>
        </DialogHeader>

        <div className="flex-1 min-h-0 flex gap-6 mt-4">
          {/* List */}
          <div className="w-1/3 flex flex-col gap-4">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search actions..."
                className="pl-9 bg-white/5 border-white/10 h-9 text-xs"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <ScrollArea className="flex-1 border border-white/5 rounded-lg bg-black/20">
              <div className="p-1 space-y-1">
                {loading ? (
                  <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                ) : filtered.map(p => (
                  <button
                    key={p.id}
                    onClick={() => setSelectedPrompt(p)}
                    className={`w-full text-left px-3 py-2 rounded-md text-[11px] font-bold uppercase transition-all ${
                      selectedPrompt?.id === p.id ? "bg-primary text-primary-foreground scale-[1.02]" : "hover:bg-white/5 text-muted-foreground"
                    }`}
                  >
                    {p.action.replace(/_/g, " ")}
                  </button>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* Editor */}
          <div className="flex-1 flex flex-col bg-white/5 border border-white/10 rounded-lg p-4 overflow-hidden">
            {selectedPrompt ? (
               <div className="flex-1 flex flex-col gap-4 min-h-0">
                  <div>
                    <h3 className="text-xs font-black uppercase tracking-widest text-primary mb-1">Matrix: {selectedPrompt.action}</h3>
                    <p className="text-[10px] text-muted-foreground leading-tight italic">
                        {selectedPrompt.description || "No tactical description provided."}
                    </p>
                  </div>

                  <div className="flex-1 flex flex-col gap-3 min-h-0">
                    <div className="flex-1 flex flex-col">
                      <label className="text-[10px] font-bold uppercase mb-1 flex items-center gap-1 text-slate-400">
                        System Instructions (Context)
                      </label>
                      <Textarea 
                        className="flex-1 bg-black/40 border-white/10 text-xs font-mono leading-relaxed"
                        value={selectedPrompt.systemPrompt || ""}
                        onChange={(e) => setSelectedPrompt({ ...selectedPrompt, systemPrompt: e.target.value })}
                        placeholder="Define the AI's core persona and constraints..."
                      />
                    </div>

                    <div className="flex-1 flex flex-col">
                      <label className="text-[10px] font-bold uppercase mb-1 text-slate-400">
                        User Template (Task)
                      </label>
                      <Textarea 
                        className="flex-1 bg-black/40 border-white/10 text-xs font-mono leading-relaxed text-emerald-400"
                        value={selectedPrompt.userTemplate}
                        onChange={(e) => setSelectedPrompt({ ...selectedPrompt, userTemplate: e.target.value })}
                        placeholder="Define the specific task template using ${prompt} markers..."
                      />
                    </div>
                  </div>

                  <div className="pt-4 border-t border-white/5 flex items-center justify-between">
                     <div className="flex items-center gap-2 text-[9px] text-orange-400/80">
                        <AlertCircle className="w-3 h-3" />
                        Live Update: Changes take effect within 1 API cycle.
                     </div>
                     <Button 
                        size="sm" 
                        onClick={handleSave} 
                        disabled={saving}
                        className="gap-2 bg-primary hover:bg-primary/90 text-[10px] font-black uppercase"
                      >
                        {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Save className="w-3 h-3" />}
                        Deploy New Logic
                      </Button>
                  </div>
               </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-center opacity-30">
                <Settings className="w-12 h-12 mb-4" />
                <p className="text-sm font-bold uppercase tracking-widest leading-none">Awaiting Command</p>
                <p className="text-[10px] mt-2 italic">Select a neural node to begin reconfiguration.</p>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
