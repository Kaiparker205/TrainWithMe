// System avatars unlocked by user level. The same catalog is used by the
// profile UI (gallery) and the API (server-side unlock validation).

export interface SystemAvatar {
  id: string;
  name: string;
  url: string;
  requiredLevel: number;
}

const dicebear = (seed: string) =>
  `https://api.dicebear.com/9.x/adventurer/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9,ffd5dc,ffdfbf`;

// 3D avatar moves unlocked by level, same gift system as system avatars.
// The selected move is what the avatar performs in the zone 3D scenes.
export interface AvatarMove {
  animation: string;
  label: string;
  emoji: string;
  requiredLevel: number;
}

export const AVATAR_MOVES: AvatarMove[] = [
  { animation: "Standing",            label: "Idle Stand",    emoji: "🧍", requiredLevel: 1 },
  { animation: "Standard Walk",       label: "Walk",          emoji: "🚶", requiredLevel: 1 },
  { animation: "Typing",              label: "Typing",        emoji: "⌨️", requiredLevel: 1 },
  { animation: "Situps",              label: "Sit-Ups",       emoji: "🏋️", requiredLevel: 5 },
  { animation: "Jump Push Up",        label: "Jump Push-Up",  emoji: "💪", requiredLevel: 10 },
  { animation: "Lead Jab",            label: "Lead Jab",      emoji: "👊", requiredLevel: 15 },
  { animation: "Jab Cross",           label: "Jab Cross",     emoji: "🥊", requiredLevel: 20 },
  { animation: "Mma Kick",            label: "MMA Kick",      emoji: "🦵", requiredLevel: 30 },
  { animation: "Illegal Elbow Punch", label: "Elbow Strike",  emoji: "⚡", requiredLevel: 40 },
  { animation: "Falling",             label: "Falling",       emoji: "😵", requiredLevel: 50 },
];

export const ANIMATION_UNLOCKS: Record<string, number> = Object.fromEntries(
  AVATAR_MOVES.map((m) => [m.animation, m.requiredLevel])
);

export const BODY_TYPE_UNLOCKS: Record<string, number> = {
  slim: 1,
  athletic: 5,
  muscular: 15,
};

// 3D character skins (material variants of the base model), unlocked by level.
export interface AvatarSkinTint {
  color?: string;
  metalness?: number;
  roughness?: number;
  emissive?: string;
  emissiveIntensity?: number;
}

export interface AvatarSkin {
  id: string;
  name: string;
  swatch: string;          // color shown in the gallery card
  requiredLevel: number;
  tint: AvatarSkinTint | null; // null = original look
}

export const AVATAR_SKINS: AvatarSkin[] = [
  { id: "classic", name: "Classic",  swatch: "#9c9c9c", requiredLevel: 1,  tint: null },
  { id: "bronze",  name: "Bronze",   swatch: "#cd7f32", requiredLevel: 10, tint: { color: "#cd7f32", metalness: 0.6, roughness: 0.5 } },
  { id: "silver",  name: "Silver",   swatch: "#c0c0c0", requiredLevel: 20, tint: { color: "#c0c0c0", metalness: 0.8, roughness: 0.35 } },
  { id: "golden",  name: "Golden",   swatch: "#ffd700", requiredLevel: 35, tint: { color: "#ffd700", metalness: 0.9, roughness: 0.3, emissive: "#8a6d00", emissiveIntensity: 0.15 } },
  { id: "shadow",  name: "Shadow",   swatch: "#26262e", requiredLevel: 50, tint: { color: "#26262e", emissive: "#4b0082", emissiveIntensity: 0.25 } },
  { id: "neon",    name: "Neon",     swatch: "#00ff88", requiredLevel: 70, tint: { color: "#19d98a", emissive: "#00ff88", emissiveIntensity: 0.5 } },
  { id: "diamond", name: "Diamond",  swatch: "#bfe8ff", requiredLevel: 90, tint: { color: "#bfe8ff", metalness: 1.0, roughness: 0.1, emissive: "#4aa8ff", emissiveIntensity: 0.2 } },
];

export const SKIN_UNLOCKS: Record<string, number> = Object.fromEntries(
  AVATAR_SKINS.map((s) => [s.id, s.requiredLevel])
);

export const SYSTEM_AVATARS: SystemAvatar[] = [
  { id: "rookie",    name: "Rookie",    url: dicebear("Rookie"),    requiredLevel: 1 },
  { id: "athlete",   name: "Athlete",   url: dicebear("Athlete"),   requiredLevel: 1 },
  { id: "runner",    name: "Runner",    url: dicebear("Runner"),    requiredLevel: 1 },
  { id: "boxer",     name: "Boxer",     url: dicebear("Boxer"),     requiredLevel: 5 },
  { id: "ninja",     name: "Ninja",     url: dicebear("Ninja"),     requiredLevel: 10 },
  { id: "gladiator", name: "Gladiator", url: dicebear("Gladiator"), requiredLevel: 15 },
  { id: "samurai",   name: "Samurai",   url: dicebear("Samurai"),   requiredLevel: 20 },
  { id: "spartan",   name: "Spartan",   url: dicebear("Spartan"),   requiredLevel: 30 },
  { id: "titan",     name: "Titan",     url: dicebear("Titan"),     requiredLevel: 40 },
  { id: "champion",  name: "Champion",  url: dicebear("Champion"),  requiredLevel: 50 },
  { id: "immortal",  name: "Immortal",  url: dicebear("Immortal"),  requiredLevel: 75 },
  { id: "legend",    name: "Legend",    url: dicebear("Legend"),    requiredLevel: 100 },
];
