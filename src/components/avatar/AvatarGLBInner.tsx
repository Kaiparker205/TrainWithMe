"use client";

import { useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useAnimations, useFBX, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { AVATAR_SKINS, type AvatarSkinTint } from "@/constants/avatars";
import { getAvatarSkin, subscribeAvatarSkin } from "@/lib/avatarSkinStore";

// Fix for broken absolute texture paths in FBX/GLB files
if (typeof window !== "undefined") {
  THREE.DefaultLoadingManager.setURLModifier((url) => {
    // Only intercept if it looks like a local Windows absolute path
    if (url.includes("C:/Users/") || url.includes("C:\\Users\\") || url.includes("%3A/Users/")) {
      try {
        const decodedUrl = decodeURIComponent(url);
        const filename = decodedUrl.split(/[/\\]/).pop()?.split("?")[0];
        
        if (filename) {
          const key = filename.toLowerCase().replace(/\.(png|jpg|jpeg|tga|bmp)$/, "");
          
          const textureMap: Record<string, string> = {
            "composite_eye": "Composite_eye.png",
            "composite_skin": "Composite_skin.png",
            "streamoji_body_basecolor": "Streamoji_Body_BaseColor.png",
            "streamoji_body_normal": "Streamoji_Body_Normal.png",
            "streamoji_body_orm": "Streamoji_Body_ORM.png",
            "streamoji_male_athletic_nm": "Streamoji_Male_Athletic_nm.jpg",
            "streamoji_teeth": "Streamoji_Teeth.jpg",
            "headwear-buckethat-01-d": "headwear-buckethat-01-D.jpg",
            "headwear-buckethat-01-n": "headwear-buckethat-01-N.jpg",
            "headwear-buckethat-01-r": "headwear-buckethat-01-R.png",
            "basecolor": "baseColor.jpg",
            "basecolor_4": "baseColor_4.jpg",
            "basecolor_5": "baseColor_5.jpg",
          };

          const mappedName = textureMap[key] || (filename.includes(".") ? filename : `${filename}.png`);
          return `/models/${mappedName}`;
        }
      } catch (e) {
        console.error("URL redirection error:", e);
      }
    }
    return url;
  });
}

export type AvatarAnimation =
  | "Standing"
  | "Falling"
  | "Jump Push Up"
  | "Mma Kick"
  | "Jab Cross"
  | "Illegal Elbow Punch"
  | "Lead Jab"
  | "Situps"
  | "Standard Walk"
  | "Typing";

interface Props {
  animation?: AvatarAnimation;
  /** Skin id from AVATAR_SKINS; falls back to the globally saved skin */
  skin?: string;
}

function tintMaterial(m: THREE.Material, tint: AvatarSkinTint): THREE.Material {
  const mat = m.clone() as THREE.MeshStandardMaterial;
  if (tint.color && "color" in mat) mat.color = new THREE.Color(tint.color);
  if (tint.emissive && "emissive" in mat) {
    mat.emissive = new THREE.Color(tint.emissive);
    mat.emissiveIntensity = tint.emissiveIntensity ?? 0.3;
  }
  if (tint.metalness !== undefined && "metalness" in mat) mat.metalness = tint.metalness;
  if (tint.roughness !== undefined && "roughness" in mat) mat.roughness = tint.roughness;
  return mat;
}

const AvatarGLBInner = ({ animation = "Standing", skin }: Props) => {
  const group = useRef<THREE.Group>(null);
  const { scene } = useGLTF("/models/Avatar.glb");

  const globalSkin = useSyncExternalStore(subscribeAvatarSkin, getAvatarSkin, getAvatarSkin);
  const activeSkin = skin ?? globalSkin;

  // Clone so this instance owns its own skeleton — required when the same
  // GLB is mounted in multiple Canvases simultaneously.
  // IMPORTANT: the clone must stay stable across skin changes — replacing it
  // would orphan the animation mixer's bone bindings and freeze the avatar.
  const clone = useMemo(() => SkeletonUtils.clone(scene), [scene]);

  // Remember the model's original materials so "classic" can restore them.
  const originalMaterials = useRef(new Map<THREE.Mesh, THREE.Material | THREE.Material[]>());

  // Apply the skin by swapping materials only — never the skeleton.
  useEffect(() => {
    const tint = AVATAR_SKINS.find((s) => s.id === activeSkin)?.tint ?? null;
    clone.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;

      if (!originalMaterials.current.has(mesh)) {
        originalMaterials.current.set(mesh, mesh.material);
      }
      const original = originalMaterials.current.get(mesh)!;

      if (!tint) {
        mesh.material = original;
        return;
      }
      mesh.material = Array.isArray(original)
        ? original.map((m) => tintMaterial(m, tint))
        : tintMaterial(original, tint);
    });
  }, [clone, activeSkin]);

  const { animations: typingAnim }   = useFBX("/animations/Typing.fbx");
  const { animations: standingAnim } = useFBX("/animations/Standing Idle.fbx");
  const { animations: fallingAnim }  = useFBX("/animations/Falling Idle.fbx");
  const { animations: jumpAnim }     = useFBX("/animations/Jump Push Up.fbx");
  const { animations: mmaKickAnim }  = useFBX("/animations/Mma Kick.fbx");
  const { animations: jabCrossAnim } = useFBX("/animations/Jab Cross.fbx");
  const { animations: illegalAnim }  = useFBX("/animations/Illegal Elbow Punch.fbx");
  const { animations: leadJabAnim }  = useFBX("/animations/Lead Jab.fbx");
  const { animations: situpsAnim }   = useFBX("/animations/Situps.fbx");
  const { animations: walkAnim }     = useFBX("/animations/Standard Walk.fbx");

  const allAnims = useMemo(() => {
    const clips: THREE.AnimationClip[] = [];
    const processClip = (anim: THREE.AnimationClip[] | undefined, name: string) => {
      if (anim?.[0]) {
        const clip = anim[0].clone();
        clip.name = name;
        
        // Remove root motion (X and Z translation) from Hips to keep the character in place
        // This ensures the character "returns to initial position" visually after each loop
        clip.tracks = clip.tracks.filter(track => {
          // If the track is animating the position of the Hips/Root bone, 
          // we might want to strip the X and Z movement.
          // Mixamo usually uses 'mixamorigHips.position' or similar.
          if (track.name.toLowerCase().includes("hips.position") || track.name.toLowerCase().includes("root.position")) {
            // We keep the Y (up/down) for jumping/pushups, but zero out X and Z
            // Actually, it's easier to just let it play but reset the model's group position if needed.
            // But stripping the track is cleaner for "In-Place" movement.
            return false; // For now, let's see if removing it helps with "sliding" away.
          }
          return true;
        });
        
        clips.push(clip);
      }
    };

    processClip(typingAnim, "Typing");
    processClip(standingAnim, "Standing");
    processClip(fallingAnim, "Falling");
    processClip(jumpAnim, "Jump Push Up");
    processClip(mmaKickAnim, "Mma Kick");
    processClip(jabCrossAnim, "Jab Cross");
    processClip(illegalAnim, "Illegal Elbow Punch");
    processClip(leadJabAnim, "Lead Jab");
    processClip(situpsAnim, "Situps");
    processClip(walkAnim, "Standard Walk");
    return clips;
  }, [
    typingAnim, standingAnim, fallingAnim, jumpAnim, mmaKickAnim, 
    jabCrossAnim, illegalAnim, leadJabAnim, situpsAnim, walkAnim
  ]);

  const { actions } = useAnimations(allAnims, group);

  useEffect(() => {
    const action = actions?.[animation];
    if (!action) return;

    // Fade out all other active animations
    Object.values(actions).forEach((a) => {
      if (a && a !== action) a.fadeOut(0.3);
    });

    action
      .reset()
      .setLoop(THREE.LoopRepeat, Infinity)
      .fadeIn(0.3)
      .play();
      
    return () => {
      action.fadeOut(0.3);
    };
  }, [actions, animation]);

  return (
    <group ref={group}>
      {/* Full scene (includes Armature) so the FBX coordinate-system
          rotation in Armature.quaternion is correctly applied.
          We offset the Y by 1 to bring the feet to the origin (0,0,0)
          since the original model is waist-centered. */}
      <primitive object={clone} dispose={null} position={[0, 1, 0]} />
    </group>
  );
};

export default AvatarGLBInner;
