import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface ZoneMember {
  id: string;
  zoneId: string;
  userId: string;
  joinedAt: string;
  user?: {
    profile?: {
      id: string;
      name: string;
      avatarUrl: string | null;
      level: number | null;
      rank?: { name: string } | null;
    } | null;
  };
}

export const useZoneMembers = (zoneId: string) => {
  return useQuery({
    queryKey: ["zone-members", zoneId],
    queryFn: async (): Promise<ZoneMember[]> => {
      const response = await fetch(`/api/zones/members?zoneId=${zoneId}`);
      if (!response.ok) throw new Error("Failed to fetch zone members");
      return response.json();
    },
    enabled: !!zoneId,
  });
};

export const useIsZoneMember = (zoneId: string) => {
  return useQuery({
    queryKey: ["zone-membership", zoneId],
    queryFn: async (): Promise<boolean> => {
      const response = await fetch(`/api/zones/membership?zoneId=${zoneId}`);
      if (!response.ok) return false;
      return response.json();
    },
    enabled: !!zoneId,
  });
};

export const useJoinZone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (zoneId: string) => {
      const response = await fetch("/api/zones/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zoneId }),
      });
      if (!response.ok) throw new Error("Failed to join zone");
      return response.json();
    },
    onSuccess: (_, zoneId) => {
      queryClient.invalidateQueries({ queryKey: ["zone-members", zoneId] });
      queryClient.invalidateQueries({ queryKey: ["zone-membership", zoneId] });
      queryClient.invalidateQueries({ queryKey: ["sport-zones"] });
    },
  });
};

export const useLeaveZone = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (zoneId: string) => {
      const response = await fetch("/api/zones/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ zoneId }),
      });
      if (!response.ok) throw new Error("Failed to leave zone");
    },
    onSuccess: (_, zoneId) => {
      queryClient.invalidateQueries({ queryKey: ["zone-members", zoneId] });
      queryClient.invalidateQueries({ queryKey: ["zone-membership", zoneId] });
      queryClient.invalidateQueries({ queryKey: ["sport-zones"] });
    },
  });
};
