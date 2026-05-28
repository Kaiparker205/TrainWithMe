import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface GuildEvent {
  id: string;
  guildId: string;
  title: string;
  description: string | null;
  location: string | null;
  startTime: string;
  endTime: string | null;
  createdAt: string;
  guild: {
    name: string;
    logoUrl: string | null;
  };
  _count?: {
    participants: number;
  };
}

export const useGuildEvents = (guildId?: string) => {
  return useQuery({
    queryKey: ["guild-events", guildId],
    queryFn: async (): Promise<GuildEvent[]> => {
      const url = guildId ? `/api/guilds/events?guildId=${guildId}` : "/api/guilds/events";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch events");
      return response.json();
    },
  });
};

export const useEventParticipants = (eventId: string) => {
  return useQuery({
    queryKey: ["event-participants", eventId],
    queryFn: async () => {
      const response = await fetch(`/api/guilds/events/${eventId}/participants`);
      if (!response.ok) throw new Error("Failed to fetch participants");
      return response.json();
    },
    enabled: !!eventId,
  });
};

export const useCreateGuildEvent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (event: Partial<GuildEvent>) => {
      const response = await fetch("/api/guilds/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(event),
      });
      if (!response.ok) throw new Error("Failed to create event");
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["guild-events", variables.guildId] });
    },
  });
};

export const useJoinEvent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (eventId: string) => {
      const response = await fetch("/api/guilds/events/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      if (!response.ok) throw new Error("Failed to join event");
      return response.json();
    },
    onSuccess: (_, eventId) => {
      queryClient.invalidateQueries({ queryKey: ["event-participants", eventId] });
      queryClient.invalidateQueries({ queryKey: ["guild-events"] });
    },
  });
};

export const useLeaveEvent = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (eventId: string) => {
      const response = await fetch("/api/guilds/events/leave", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId }),
      });
      if (!response.ok) throw new Error("Failed to leave event");
    },
    onSuccess: (_, eventId) => {
      queryClient.invalidateQueries({ queryKey: ["event-participants", eventId] });
      queryClient.invalidateQueries({ queryKey: ["guild-events"] });
    },
  });
};

export const useUserEventParticipation = (eventId: string) => {
  return useQuery({
    queryKey: ["user-event-participation", eventId],
    queryFn: async () => {
      const response = await fetch(`/api/guilds/events/participation?eventId=${eventId}`);
      if (!response.ok) return null;
      return response.json();
    },
    enabled: !!eventId,
  });
};
