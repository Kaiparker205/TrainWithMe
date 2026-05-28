import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Profile {
  id: string;
  userId: string;
  name: string | null;
  avatarUrl: string | null;
  bio: string | null;
  location: string | null;
  xp: number;
  level: number;
  isVip: boolean;
  vipExpiresAt: string | null;
  rankId: string | null;
  createdAt: string;
  updatedAt: string;
  rank?: {
    id: string;
    name: string;
    badge3DModelUrl: string | null;
  } | null;
}

export const useProfile = () => {
  return useQuery({
    queryKey: ["profile"],
    queryFn: async (): Promise<Profile | null> => {
      const response = await fetch("/api/profile");
      if (!response.ok) {
        if (response.status === 401) return null;
        throw new Error("Failed to fetch profile");
      }
      return response.json();
    },
  });
};

export const useUpdateProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (updates: Partial<Profile>) => {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      if (!response.ok) throw new Error("Failed to update profile");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
  });
};
