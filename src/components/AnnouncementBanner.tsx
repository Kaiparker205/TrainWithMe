"use client";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { X, Info, AlertCircle, CheckCircle, Megaphone } from "lucide-react";

interface Announcement {
  id: string;
  title: string;
  content: string;
  announcement_type: string;
  start_time: string | null;
  end_time: string | null;
}

const typeStyles: Record<string, { bar: string; icon: React.ReactNode }> = {
  info: {
    bar: "bg-blue-500/15 border-blue-500/30 text-blue-200",
    icon: <Info className="w-4 h-4 text-blue-400 shrink-0" />,
  },
  warning: {
    bar: "bg-yellow-500/15 border-yellow-500/30 text-yellow-200",
    icon: <AlertCircle className="w-4 h-4 text-yellow-400 shrink-0" />,
  },
  success: {
    bar: "bg-green-500/15 border-green-500/30 text-green-200",
    icon: <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />,
  },
  announcement: {
    bar: "bg-purple-500/15 border-purple-500/30 text-purple-200",
    icon: <Megaphone className="w-4 h-4 text-purple-400 shrink-0" />,
  },
};

export const AnnouncementBanner = () => {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const { data: announcements } = useQuery<Announcement[]>({
    queryKey: ["announcements"],
    queryFn: async () => {
      const res = await fetch("/api/announcements");
      if (!res.ok) return [];
      return res.json();
    },
    staleTime: 60_000,
  });

  const visible = (announcements ?? []).filter((a) => !dismissed.has(a.id));

  if (visible.length === 0) return null;

  return (
    <div className="space-y-1">
      {visible.map((a) => {
        const style = typeStyles[a.announcement_type] ?? typeStyles.info;
        return (
          <div
            key={a.id}
            className={`flex items-start gap-3 px-4 py-2.5 border-b text-sm ${style.bar}`}
          >
            {style.icon}
            <div className="flex-1 min-w-0">
              <span className="font-semibold mr-2">{a.title}</span>
              <span className="opacity-80">{a.content}</span>
            </div>
            <button
              onClick={() => setDismissed((prev) => new Set([...prev, a.id]))}
              className="opacity-60 hover:opacity-100 transition-opacity shrink-0"
              aria-label="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
