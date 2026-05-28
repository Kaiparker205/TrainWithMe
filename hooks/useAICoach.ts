import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useAddXP } from "./useGamification";

export interface TrainingVideo {
  id: string;
  userId: string;
  title: string;
  videoUrl: string;
  createdAt: string;
}

export interface AIAnalysis {
  id: string;
  videoId: string;
  feedback: string | null;
  overallScore: number | null;
  formScore: number | null;
  techniqueScore: number | null;
  improvements: string[] | null;
  processedAt: string;
}

export const useTrainingVideos = () => {
  return useQuery({
    queryKey: ["training-videos"],
    queryFn: async (): Promise<TrainingVideo[]> => {
      const response = await fetch("/api/ai/coach/videos");
      if (!response.ok) throw new Error("Failed to fetch videos");
      return response.json();
    },
  });
};

export const useAIAnalyses = (videoId?: string) => {
  return useQuery({
    queryKey: ["ai-analyses", videoId],
    queryFn: async (): Promise<AIAnalysis[]> => {
      const url = videoId ? `/api/ai/coach/analyses?videoId=${videoId}` : "/api/ai/coach/analyses";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch analyses");
      return response.json();
    },
  });
};

export const useUploadVideo = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ title, videoUrl }: { title: string; videoUrl: string }) => {
      const response = await fetch("/api/ai/coach/videos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, videoUrl }),
      });
      if (!response.ok) throw new Error("Upload record failed");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["training-videos"] });
      toast({ title: "Video ready!", description: "Video record created." });
    },
  });
};

export const useAnalyzeVideo = () => {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const addXP = useAddXP();

  return useMutation({
    mutationFn: async (params: { videoId: string; videoUrl: string; sportType?: string; exerciseName?: string }) => {
      const response = await fetch("/api/ai/coach/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });
      if (!response.ok) throw new Error("Analysis failed");
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["training-videos"] });
      queryClient.invalidateQueries({ queryKey: ["ai-analyses"] });
      addXP.mutate({ amount: 25, reason: "Completed AI training analysis" });
      toast({
        title: "Analysis complete!",
        description: `Your training scored ${data.overallScore}/100. +25 XP!`,
      });
    },
  });
};
