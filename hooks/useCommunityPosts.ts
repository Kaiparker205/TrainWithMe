import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export const useCommunityPosts = (zoneId?: string) => {
  return useQuery({
    queryKey: ["community-posts", zoneId],
    queryFn: async () => {
      let url = "/api/posts?";
      if (zoneId) url += `zoneId=${zoneId}`;
      const response = await fetch(url);
      if (!response.ok) return [];
      return response.json();
    },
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
      queryClient.invalidateQueries({ queryKey: ["community-posts"] });
      queryClient.invalidateQueries({ queryKey: ["posts"] });
    },
  });
};
