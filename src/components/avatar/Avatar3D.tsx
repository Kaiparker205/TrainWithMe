"use client";

import { Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, ContactShadows, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import AvatarGLBInner from "./AvatarGLBInner";
export type { AvatarAnimation } from "./AvatarGLBInner";
import type { AvatarAnimation } from "./AvatarGLBInner";

useGLTF.preload("/models/Avatar.glb");

const AvatarFallback = () => (
  <mesh>
    <boxGeometry args={[0.4, 1.8, 0.25]} />
    <meshStandardMaterial color="#888" wireframe />
  </mesh>
);

interface HeadFollowRigProps { enabled: boolean }
const HeadFollowRig = ({ enabled }: HeadFollowRigProps) => {
  useFrame((state) => {
    if (!enabled) return;
    const scene = state.scene;
    const head = scene.getObjectByName("Head") || scene.getObjectByName("Head_3");
    if (head) head.lookAt(state.camera.position);
  });
  return null;
};

interface Avatar3DProps {
  animation?: AvatarAnimation;
  skin?: string;
  headFollow?: boolean;
  enableControls?: boolean;
  className?: string;
  // API-compatibility props (unused with GLB model)
  skinTone?: string;
  hairColor?: string;
  shirtColor?: string;
  pantsColor?: string;
  shoesColor?: string;
  bodyType?: string;
}

const Avatar3D = ({
  animation = "Standing",
  skin,
  headFollow = false,
  enableControls = true,
  className = "",
}: Avatar3DProps) => (
  <div className={`w-full h-full ${className}`}>
    <Canvas
      shadows={{ type: THREE.PCFShadowMap }}
      camera={{ position: [0, 2, 5], fov: 30 }}
      style={{ background: "transparent" }}
      gl={{ 
        antialias: true, 
        powerPreference: "high-performance",
        preserveDrawingBuffer: true // Helps with some context loss scenarios
      }}
    >
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 5, 5]} intensity={1} castShadow shadow-mapSize={[1024, 1024]} />

      <Suspense fallback={<AvatarFallback />}>
        <group position-y={-2}>
          <ContactShadows opacity={0.4} scale={5} blur={1} far={10} resolution={256} color="#000000" />
          <AvatarGLBInner animation={animation} skin={skin} />
        </group>
        <Environment preset="sunset" />
      </Suspense>

      <HeadFollowRig enabled={headFollow} />

      {enableControls && (
        <OrbitControls
          enablePan={false}
          enableZoom={false}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 2}
        />
      )}
    </Canvas>
  </div>
);

export default Avatar3D;
export type { Avatar3DProps };
