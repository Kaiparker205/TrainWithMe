import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export const useGuilds = (zoneId?: string) => {
  return useQuery({
    queryKey: ["guilds", zoneId],
    queryFn: async () => {
      const url = zoneId ? `/api/guilds?zoneId=${zoneId}` : "/api/guilds";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch guilds");
      return response.json();
    },
  });
};

export const useGuildMembers = (guildId: string) => {
  return useQuery({
    queryKey: ["guild-members", guildId],
    queryFn: async () => {
      const response = await fetch(`/api/guilds/${guildId}/members`);
      if (!response.ok) throw new Error("Failed to fetch guild members");
      return response.json();
    },
    enabled: !!guildId,
  });
};

export const useUserGuild = () => {
  return useQuery({
    queryKey: ["user-guild"],
    queryFn: async () => {
      const response = await fetch("/api/guilds/user");
      if (!response.ok) return null;
      return response.json();
    },
  });
};

export const useCreateGuild = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (guild: { name: string; description?: string; logoUrl?: string }) => {
      const response = await fetch("/api/guilds", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(guild),
      });
      if (!response.ok) throw new Error("Failed to create guild");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guilds"] });
      queryClient.invalidateQueries({ queryKey: ["user-guild"] });
    },
  });
};

export const useJoinGuild = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (guildId: string) => {
      const response = await fetch("/api/guilds/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guildId }),
      });
      if (!response.ok) throw new Error("Failed to join guild");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guilds"] });
      queryClient.invalidateQueries({ queryKey: ["user-guild"] });
      queryClient.invalidateQueries({ queryKey: ["guild-members"] });
    },
  });
};

export const useLeaveGuild = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (guildId: string) => {
      const response = await fetch("/api/guilds/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ guildId }),
      });
      if (!response.ok) throw new Error("Failed to leave guild");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["guilds"] });
      queryClient.invalidateQueries({ queryKey: ["user-guild"] });
    },
  });
};
