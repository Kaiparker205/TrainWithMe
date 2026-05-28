"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Terminal, Cpu, HardDrive, CheckCircle2, AlertCircle } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface OllamaTerminalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OllamaTerminal({ open, onOpenChange }: OllamaTerminalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-[#0c0c0c] border-[#333] text-zinc-300 p-0 overflow-hidden shadow-2xl">
        <DialogHeader className="p-4 border-b border-[#333] bg-[#1a1a1a] flex flex-row items-center justify-between space-y-0">
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5 px-2">
              <div className="w-3 h-3 rounded-full bg-red-500/50" />
              <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
              <div className="w-3 h-3 rounded-full bg-green-500/50" />
            </div>
            <DialogTitle className="text-sm font-mono flex items-center gap-2 text-zinc-400">
              <Terminal className="w-4 h-4" />
              ollama @ local-runtime — llama3.2:1b
            </DialogTitle>
          </div>
          <div className="flex items-center gap-3 text-[10px] uppercase tracking-wider font-mono text-zinc-500">
            <span className="flex items-center gap-1"><Cpu className="w-3 h-3" /> 1.3GB RAM</span>
            <span className="flex items-center gap-1 text-green-500"><CheckCircle2 className="w-3 h-3" /> Online</span>
          </div>
        </DialogHeader>

        <ScrollArea className="h-[450px] p-4 font-mono text-sm leading-relaxed">
          <div className="space-y-4">
            <div className="space-y-1">
              <p className="flex gap-2">
                <span className="text-emerald-500">C:\Users\jose&gt;</span>
                <span className="text-white">ollama run llama3.2:1b</span>
              </p>
              <p className="text-amber-500 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Error: upgrade in progress...
              </p>
            </div>

            <div className="space-y-1">
              <p className="flex gap-2">
                <span className="text-emerald-500">C:\Users\jose&gt;</span>
                <span className="text-white">ollama run llama3.2:1b</span>
              </p>
              <p className="text-zinc-400">pulling manifest</p>
              <div className="space-y-0.5">
                {[
                  { id: "74701a8c35f6", size: "1.3 GB", progress: 100 },
                  { id: "966de95ca8a6", size: "1.4 KB", progress: 100 },
                  { id: "fcc5a6bec9da", size: "7.7 KB", progress: 100 },
                  { id: "a70ff7e570d9", size: "6.0 KB", progress: 100 },
                  { id: "4f659a1e86d7", size: "485 B",  progress: 100 },
                ].map((item) => (
                  <div key={item.id} className="flex items-center gap-2 text-xs">
                    <span className="text-zinc-500">pulling {item.id}:</span>
                    <span className="text-zinc-300">100%</span>
                    <span className="text-blue-500/50">▕██████████████████████████████████████████████████████████▏</span>
                    <span className="ml-auto text-zinc-500">{item.size}</span>
                  </div>
                ))}
              </div>
              <p className="text-zinc-400">verifying sha256 digest</p>
              <p className="text-zinc-400">writing manifest</p>
              <p className="text-emerald-500 font-bold">success</p>
            </div>

            <div className="space-y-2 border-t border-[#333] pt-4">
              <div className="flex gap-2">
                <span className="text-blue-400 shrink-0">&gt;&gt;&gt;</span>
                <span className="text-white font-bold">hi</span>
              </div>
              <p className="text-zinc-300 pl-6">How can I assist you today?</p>
            </div>

            <div className="space-y-2">
              <div className="flex gap-2">
                <span className="text-blue-400 shrink-0">&gt;&gt;&gt;</span>
                <span className="text-white font-bold">how much time djd you need for answer</span>
              </div>
              <div className="text-zinc-300 pl-6 space-y-2">
                <p>I am designed to be responsive and provide answers quickly, but the exact amount of time it takes for me to respond can vary depending on several factors.</p>
                <p>In general, I can respond to a query within 1-5 seconds. Here's a rough breakdown:</p>
                <ul className="list-disc list-inside space-y-1 text-zinc-400 italic">
                  <li>Quick answers: 0-2 seconds</li>
                  <li>Standard answers: 2-4 seconds</li>
                  <li>In-depth or complex questions: 4-6 seconds</li>
                </ul>
                <p>Keep in mind that these are just estimates, and the actual response time may vary depending on my training data, the complexity of the question, and other factors.</p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex gap-2">
                <span className="text-blue-400 shrink-0">&gt;&gt;&gt;</span>
                <span className="text-white font-bold">tnx</span>
              </div>
              <p className="text-zinc-300 pl-6 italic">
                It was a quick and to-the-point conversation. If you have any more questions or need help with anything else, feel
                free to ask! Have a great day!
              </p>
            </div>

            <div className="flex gap-2 animate-pulse">
              <span className="text-blue-400 shrink-0">&gt;&gt;&gt;</span>
              <span className="text-zinc-500">Send a message (/? for help)</span>
              <span className="w-2 h-5 bg-zinc-500 ml-1" />
            </div>
          </div>
        </ScrollArea>
        
        <div className="p-3 border-t border-[#333] bg-[#0c0c0c] flex items-center justify-between">
          <p className="text-[10px] text-zinc-500 flex items-center gap-1">
             <HardDrive className="w-3 h-3" /> LOCAL STORAGE: USED
          </p>
          <div className="flex gap-2">
             <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
             <span className="text-[10px] text-emerald-500 font-bold">READY</span>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
