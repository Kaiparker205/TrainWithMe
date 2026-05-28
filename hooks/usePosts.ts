import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export interface Post {
  id: string;
  content: string;
  created_at: string;
  zone_id?: string | null;
  author_id?: string | null;
  likes_count: number;
  comments_count: number;
  user_has_liked: boolean;
  image_urls?: string[];
  video_url?: string | null;
  profiles?: {
    full_name: string | null;
    avatar_url: string | null;
    level?: number;
    rank?: string | null;
  } | null;
}

export const usePosts = (zoneId?: string, guildId?: string) => {
  return useQuery({
    queryKey: ["posts", zoneId, guildId],
    queryFn: async (): Promise<Post[]> => {
      let url = "/api/posts?";
      if (zoneId) url += `zoneId=${zoneId}&`;
      if (guildId) url += `guildId=${guildId}`;
      const response = await fetch(url);
      if (!response.ok) return [];
      return response.json();
    },
  });
};

export const usePostComments = (postId: string) => {
  return useQuery({
    queryKey: ["post-comments", postId],
    queryFn: async () => {
      const response = await fetch(`/api/posts/${postId}/comments`);
      if (!response.ok) return [];
      return response.json();
    },
    enabled: !!postId,
  });
};

export const useCreatePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (post: any) => {
      const response = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(post),
      });
      if (!response.ok) throw new Error("Failed to create post");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });
};

export const useLikePost = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postId }: { postId: string }) => {
      const response = await fetch(`/api/posts/${postId}/like`, { method: "POST" });
      if (!response.ok) throw new Error("Failed to toggle like");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });
};

export const useAddComment = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ postId, content }: { postId: string; content: string }) => {
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      if (!response.ok) throw new Error("Failed to add comment");
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["post-comments", variables.postId] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });
};
