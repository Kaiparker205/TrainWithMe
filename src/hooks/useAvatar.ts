import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AvatarItem {
  id: string;
  name: string;
  category: string;
  model_url: string | null;
  thumbnail_url: string | null;
  color_options: string[];
  is_default: boolean;
  unlock_level: number;
  xp_cost: number;
  created_at: string;
}

export interface UserAvatar {
  id: string;
  user_id: string;
  body_type: string;
  skin_tone: string;
  hair_color: string;
  animation?: string | null;
  skin?: string | null;
  equipped_items: Record<string, string>;
  created_at: string;
  updated_at: string;
}

export interface UserAvatarItem {
  id: string;
  user_id: string;
  item_id: string;
  unlocked_at: string;
}

// ─── API helper ───────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? res.statusText);
  }
  return res.json() as Promise<T>;
}

// ─── Hooks ────────────────────────────────────────────────────────────────────

/** All available avatar items, optionally filtered by category */
export const useAvatarItems = (category?: string) => {
  const params = category ? `?category=${category}` : "";
  return useQuery<AvatarItem[]>({
    queryKey: ["avatar-items", category],
    queryFn: () => apiFetch<AvatarItem[]>(`/api/avatar/items${params}`),
  });
};

/** Current user's avatar */
export const useUserAvatar = () =>
  useQuery<UserAvatar | null>({
    queryKey: ["user-avatar"],
    queryFn: () => apiFetch<UserAvatar | null>("/api/profile/avatar"),
  });

/** Items the current user has unlocked */
export const useUserAvatarItems = () =>
  useQuery<UserAvatarItem[]>({
    queryKey: ["user-avatar-items"],
    queryFn: () => apiFetch<UserAvatarItem[]>("/api/avatar/user-items"),
  });

/** Create a new avatar for the current user */
export const useCreateAvatar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (avatar: Partial<UserAvatar>) =>
      apiFetch<UserAvatar>("/api/profile/avatar", {
        method: "POST",
        body: JSON.stringify(avatar),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["user-avatar"] }),
  });
};

/** Update the current user's avatar */
export const useUpdateAvatar = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (updates: Partial<UserAvatar>) =>
      apiFetch<UserAvatar>("/api/profile/avatar", {
        method: "PATCH",
        body: JSON.stringify(updates),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["user-avatar"] }),
  });
};

/** Unlock an avatar item for the current user */
export const useUnlockItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (itemId: string) =>
      apiFetch<UserAvatarItem>("/api/avatar/unlock", {
        method: "POST",
        body: JSON.stringify({ itemId }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["user-avatar-items"] }),
  });
};