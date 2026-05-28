"use client";

import { useState, useRef, useMemo, useEffect } from "react";
import { Play, Pause } from "lucide-react";

// ─── Helpers ─────────────────────────────────────────────────────────────────

function formatTime(s: number) {
  if (!isFinite(s) || isNaN(s)) return "0:00";
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${sec.toString().padStart(2, "0")}`;
}

/** Seeded pseudo-random waveform so the same message always shows the same bars */
function seedBars(seed: string, count: number): number[] {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = Math.imul(31, h) + seed.charCodeAt(i) | 0;
  return Array.from({ length: count }, (_, i) => {
    const x = Math.sin(h + i * 127.1) * 43758.5453;
    const r = Math.abs(x - Math.floor(x));
    // Bias toward mid-heights (more natural-looking)
    return 0.12 + r * 0.88;
  });
}

// ─── AudioMessage ─────────────────────────────────────────────────────────────

interface AudioMessageProps {
  url: string;
  isMe: boolean;
  messageId: string;
}

export function AudioMessage({ url, isMe, messageId }: AudioMessageProps) {
  const [playing, setPlaying]       = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration]     = useState(0);
  const audioRef = useRef<HTMLAudioElement>(null);

  const bars = useMemo(() => seedBars(messageId, 32), [messageId]);
  const progress = duration > 0 ? currentTime / duration : 0;

  const toggle = () => {
    const el = audioRef.current;
    if (!el) return;
    if (playing) {
      el.pause();
      setPlaying(false);
    } else {
      el.play().catch(() => {});
      setPlaying(true);
    }
  };

  const btnClass  = isMe ? "bg-primary-foreground/20 hover:bg-primary-foreground/30 text-primary-foreground" : "bg-primary/10 hover:bg-primary/20 text-primary";
  const activeCls = isMe ? "bg-primary-foreground" : "bg-primary";
  const idleCls   = isMe ? "bg-primary-foreground/25" : "bg-primary/25";
  const timeCls   = isMe ? "text-primary-foreground/60" : "text-muted-foreground";

  return (
    <div className="flex items-center gap-2.5 px-3 py-2.5 select-none" style={{ minWidth: 210, maxWidth: 280 }}>
      {/* Play / Pause */}
      <button
        onClick={toggle}
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${btnClass}`}
      >
        {playing
          ? <Pause className="w-4 h-4" />
          : <Play  className="w-4 h-4 translate-x-[1px]" />}
      </button>

      {/* Waveform + time */}
      <div className="flex-1 flex flex-col gap-1 min-w-0">
        {/* Bars */}
        <div
          className="flex items-center gap-[2px] cursor-pointer"
          style={{ height: 32 }}
          onClick={(e) => {
            const el = audioRef.current;
            if (!el || !duration) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const ratio = (e.clientX - rect.left) / rect.width;
            el.currentTime = ratio * duration;
          }}
        >
          {bars.map((h, i) => (
            <div
              key={i}
              className={`flex-1 rounded-full ${i / bars.length < progress ? activeCls : idleCls}`}
              style={{ height: `${Math.round(h * 28) + 4}px` }}
            />
          ))}
        </div>
        {/* Time */}
        <span className={`text-[10px] font-medium ${timeCls}`}>
          {currentTime > 0 ? formatTime(currentTime) : formatTime(duration)}
        </span>
      </div>

      <audio
        ref={audioRef}
        src={url}
        preload="metadata"
        className="hidden"
        onLoadedMetadata={() => setDuration(audioRef.current?.duration ?? 0)}
        onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime ?? 0)}
        onEnded={() => { setPlaying(false); setCurrentTime(0); }}
      />
    </div>
  );
}

// ─── RecordingWave ─────────────────────────────────────────────────────────────

interface RecordingWaveProps {
  analyserRef: React.RefObject<AnalyserNode | null>;
  seconds: number;
}

export function RecordingWave({ analyserRef, seconds }: RecordingWaveProps) {
  const [heights, setHeights] = useState<number[]>(Array(28).fill(0.1));
  const frameRef = useRef<number>(0);

  useEffect(() => {
    const tick = () => {
      frameRef.current = requestAnimationFrame(tick);
      const analyser = analyserRef.current;
      if (!analyser) return;
      const data = new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(data);
      const step = Math.max(1, Math.floor(data.length / 28));
      setHeights(
        Array.from({ length: 28 }, (_, i) => Math.max((data[i * step] ?? 0) / 255, 0.06))
      );
    };
    tick();
    return () => cancelAnimationFrame(frameRef.current);
  }, [analyserRef]);

  return (
    <div className="flex items-center gap-2 flex-1">
      {/* Animated bars */}
      <div className="flex items-center gap-[2px]" style={{ height: 32, flex: 1 }}>
        {heights.map((h, i) => (
          <div
            key={i}
            className="flex-1 rounded-full bg-red-500 transition-[height] duration-75"
            style={{ height: `${Math.round(h * 28) + 4}px` }}
          />
        ))}
      </div>
      {/* Timer */}
      <span className="text-xs font-mono text-red-500 shrink-0 min-w-[36px]">
        {formatTime(seconds)}
      </span>
    </div>
  );
}
