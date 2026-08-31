// Tiny external store for the current user's 3D avatar skin.
// The zone/profile pages set it from the saved avatar; AvatarGLBInner
// subscribes to it (React context does not cross the react-three-fiber
// Canvas boundary, so props or context can't reach the model directly).

let currentSkin = "classic";
const listeners = new Set<() => void>();

export function setAvatarSkin(skin: string) {
  if (skin === currentSkin) return;
  currentSkin = skin;
  listeners.forEach((l) => l());
}

export function getAvatarSkin() {
  return currentSkin;
}

export function subscribeAvatarSkin(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
