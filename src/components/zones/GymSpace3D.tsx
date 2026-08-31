"use client";

import { useRef, useEffect, useState, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls, Environment, ContactShadows,
  KeyboardControls, useKeyboardControls, useGLTF, Text, Billboard,
} from "@react-three/drei";
import * as THREE from "three";
import AvatarGLBInner from "@/components/avatar/AvatarGLBInner";
import type { AvatarAnimation } from "@/components/avatar/AvatarGLBInner";
import OtherPlayers, { type OtherPlayer } from "@/components/zones/OtherPlayers";

// ─── Controls ────────────────────────────────────────────────────────────────

enum Controls {
  forward  = "forward",
  backward = "backward",
  left     = "left",
  right    = "right",
  jump     = "jump",
  sprint   = "sprint",
  interact = "interact",
}

const keyboardMap = [
  { name: Controls.forward,  keys: ["ArrowUp",    "KeyW"] },
  { name: Controls.backward, keys: ["ArrowDown",  "KeyS"] },
  { name: Controls.left,     keys: ["ArrowLeft",  "KeyA"] },
  { name: Controls.right,    keys: ["ArrowRight", "KeyD"] },
  { name: Controls.jump,     keys: ["Space"] },
  { name: Controls.sprint,   keys: ["ShiftLeft", "ShiftRight"] },
  { name: Controls.interact, keys: ["KeyE"] },
];

// ─── Equipment zones ──────────────────────────────────────────────────────────

type EquipmentType = "treadmill" | "bike" | "dumbbell" | null;

const equipmentZones = [
  { x: -2.5, z: -2,  w: 1.0, d: 2.2, type: "treadmill" as EquipmentType, name: "Treadmill 1"    },
  { x: -2.5, z:  0.5,w: 1.0, d: 2.2, type: "treadmill" as EquipmentType, name: "Treadmill 2"    },
  { x:  2.5, z: -2,  w: 0.6, d: 1.0, type: "bike"      as EquipmentType, name: "Exercise Bike 1"},
  { x:  2.5, z:  0.5,w: 0.6, d: 1.0, type: "bike"      as EquipmentType, name: "Exercise Bike 2"},
  { x:  0,   z: -4,  w: 1.8, d: 0.6, type: "dumbbell"  as EquipmentType, name: "Dumbbell Rack"  },
];

useGLTF.preload("/models/Avatar.glb");

// ─── Movable avatar container ─────────────────────────────────────────────────

interface MovableAvatarProps {
  userName?: string;
  onNearEquipment?: (eq: { type: EquipmentType; name: string } | null) => void;
  onExercising?: (v: boolean) => void;
}

const MovableAvatar = ({ userName = "Athlete", onNearEquipment, onExercising }: MovableAvatarProps) => {
  const groupRef = useRef<THREE.Group>(null);
  const [pos, setPos]               = useState<[number, number, number]>([0, 0, 1]);
  const [rotation, setRotation]     = useState(0);
  const [isWalking, setIsWalking]   = useState(false);
  const [isJumping, setIsJumping]   = useState(false);
  const [isExercising, setIsExercising] = useState(false);
  const [currentEquipment, setCurrentEquipment] = useState<EquipmentType>(null);
  const [animation, setAnimation]   = useState<AvatarAnimation>("Standing");

  const walkPhase     = useRef(0);
  const velocityY     = useRef(0);
  const positionY     = useRef(0);
  const jumpPressed   = useRef(false);
  const interactPressed = useRef(false);

  const forward  = useKeyboardControls<Controls>(s => s.forward);
  const backward = useKeyboardControls<Controls>(s => s.backward);
  const left     = useKeyboardControls<Controls>(s => s.left);
  const right    = useKeyboardControls<Controls>(s => s.right);
  const jump     = useKeyboardControls<Controls>(s => s.jump);
  const sprint   = useKeyboardControls<Controls>(s => s.sprint);
  const interact = useKeyboardControls<Controls>(s => s.interact);

  const baseSpeed       = 0.05;
  const sprintMult      = 2.0;
  const rotationSpeed   = 0.05;
  const jumpForce       = 0.18;
  const gravity         = 0.008;
  const avatarRadius    = 0.3;
  const interactRadius  = 1.2;
  const bounds = { minX: -4, maxX: 4, minZ: -3.5, maxZ: 4 };

  const checkCollision = (x: number, z: number) => {
    for (const eq of equipmentZones) {
      const hw = eq.w / 2 + avatarRadius, hd = eq.d / 2 + avatarRadius;
      if (x > eq.x - hw && x < eq.x + hw && z > eq.z - hd && z < eq.z + hd) return true;
    }
    return false;
  };

  const getNearby = (x: number, z: number) => {
    for (const eq of equipmentZones) {
      if (Math.hypot(x - eq.x, z - eq.z) < interactRadius) return { type: eq.type, name: eq.name };
    }
    return null;
  };

  // Sync animation to movement state
  useEffect(() => {
    if (isJumping)                                    setAnimation("Jump Push Up");
    else if (isExercising && currentEquipment !== "treadmill") setAnimation("Situps");
    else if (isWalking || isExercising)               setAnimation("Standard Walk");
    else                                              setAnimation("Standing");
  }, [isJumping, isExercising, isWalking, currentEquipment]);

  useFrame(() => {
    if (!groupRef.current) return;

    const nearby = getNearby(pos[0], pos[2]);
    onNearEquipment?.(nearby);

    // Toggle exercise on E
    if (interact && !interactPressed.current && nearby) {
      const next = !isExercising;
      setIsExercising(next);
      setCurrentEquipment(next ? nearby.type : null);
      interactPressed.current = true;
      onExercising?.(next);
    }
    if (!interact) interactPressed.current = false;

    if (isExercising) return;

    const speed = sprint ? baseSpeed * sprintMult : baseSpeed;
    let newX = pos[0], newZ = pos[2], moving = false;

    if (forward) {
      const nx = newX - Math.sin(rotation) * speed;
      const nz = newZ - Math.cos(rotation) * speed;
      if (!checkCollision(nx, nz)) { newX = nx; newZ = nz; }
      moving = true;
    }
    if (backward) {
      const nx = newX + Math.sin(rotation) * speed;
      const nz = newZ + Math.cos(rotation) * speed;
      if (!checkCollision(nx, nz)) { newX = nx; newZ = nz; }
      moving = true;
    }
    if (left)  setRotation(r => r + rotationSpeed);
    if (right) setRotation(r => r - rotationSpeed);

    if (jump && !jumpPressed.current && !isJumping) {
      velocityY.current = jumpForce;
      setIsJumping(true);
      jumpPressed.current = true;
    }
    if (!jump) jumpPressed.current = false;

    if (isJumping || positionY.current > 0) {
      velocityY.current -= gravity;
      positionY.current += velocityY.current;
      if (positionY.current <= 0) {
        positionY.current = 0;
        velocityY.current = 0;
        setIsJumping(false);
      }
    }

    newX = Math.max(bounds.minX, Math.min(bounds.maxX, newX));
    newZ = Math.max(bounds.minZ, Math.min(bounds.maxZ, newZ));
    if (newX !== pos[0] || newZ !== pos[2]) setPos([newX, 0, newZ]);

    setIsWalking(moving);
    if (moving && !isJumping) walkPhase.current += sprint ? 0.25 : 0.15;

    groupRef.current.position.x = newX;
    groupRef.current.position.z = newZ;
    groupRef.current.position.y = positionY.current;
    groupRef.current.rotation.y = rotation;
  });

  return (
    <group ref={groupRef} position={[pos[0], 0, pos[2]]}>
      {/* Name Tag */}
      <Billboard position={[0, 1.85, 0]}>
        <Text
          fontSize={0.2}
          color="white"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.015}
          outlineColor="#000000"
        >
          {userName}
        </Text>
      </Billboard>
      
      <Suspense fallback={null}>
        <AvatarGLBInner animation={animation} />
      </Suspense>
    </group>
  );
};

// ─── Equipment ────────────────────────────────────────────────────────────────

const Treadmill = ({ position }: { position: [number, number, number] }) => {
  const beltRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (beltRef.current)
      (beltRef.current.material as THREE.MeshStandardMaterial).map?.offset.set(0, state.clock.elapsedTime * 0.5);
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[0.8, 0.1, 2]} />
        <meshStandardMaterial color="#2a2a2a" metalness={0.3} roughness={0.7} />
      </mesh>
      <mesh ref={beltRef} position={[0, 0.21, 0]}>
        <boxGeometry args={[0.6, 0.02, 1.6]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.7, -0.8]}>
        <boxGeometry args={[0.8, 0.05, 0.05]} />
        <meshStandardMaterial color="#444" metalness={0.5} />
      </mesh>
      <mesh position={[0, 0.85, -0.85]}>
        <boxGeometry args={[0.4, 0.25, 0.05]} />
        <meshStandardMaterial color="#111" emissive="#00ff00" emissiveIntensity={0.2} />
      </mesh>
      <mesh position={[-0.35, 0.5, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.7, 8]} />
        <meshStandardMaterial color="#444" metalness={0.5} />
      </mesh>
      <mesh position={[0.35, 0.5, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 0.7, 8]} />
        <meshStandardMaterial color="#444" metalness={0.5} />
      </mesh>
    </group>
  );
};

const DumbbellRack = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    <mesh position={[0, 0.6, 0]}>
      <boxGeometry args={[1.5, 0.05, 0.4]} />
      <meshStandardMaterial color="#333" metalness={0.4} />
    </mesh>
    <mesh position={[0, 0.3, 0]}>
      <boxGeometry args={[1.5, 0.05, 0.4]} />
      <meshStandardMaterial color="#333" metalness={0.4} />
    </mesh>
    <mesh position={[-0.7, 0.45, 0]}>
      <boxGeometry args={[0.05, 0.9, 0.4]} />
      <meshStandardMaterial color="#333" metalness={0.4} />
    </mesh>
    <mesh position={[0.7, 0.45, 0]}>
      <boxGeometry args={[0.05, 0.9, 0.4]} />
      <meshStandardMaterial color="#333" metalness={0.4} />
    </mesh>
    {[-0.4, 0, 0.4].map((x, i) => (
      <group key={i} position={[x, 0.4, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 0.25, 16]} />
          <meshStandardMaterial color="#222" metalness={0.6} />
        </mesh>
        <mesh position={[-0.15, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 0.1, 16]} />
          <meshStandardMaterial color="#666" metalness={0.7} />
        </mesh>
        <mesh position={[0.15, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.05, 0.05, 0.1, 16]} />
          <meshStandardMaterial color="#666" metalness={0.7} />
        </mesh>
      </group>
    ))}
  </group>
);

const ExerciseBike = ({ position }: { position: [number, number, number] }) => {
  const wheelRef = useRef<THREE.Mesh>(null);
  useFrame((state) => { if (wheelRef.current) wheelRef.current.rotation.x = state.clock.elapsedTime * 2; });
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[0.15, 0.6, 0.8]} />
        <meshStandardMaterial color="#1a1a1a" />
      </mesh>
      <mesh position={[0, 0.9, 0.2]}>
        <boxGeometry args={[0.25, 0.08, 0.35]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      <mesh position={[0, 0.85, -0.35]}>
        <boxGeometry args={[0.4, 0.05, 0.05]} />
        <meshStandardMaterial color="#444" metalness={0.5} />
      </mesh>
      <mesh ref={wheelRef} position={[0, 0.35, -0.3]} rotation={[0, Math.PI / 2, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.08, 24]} />
        <meshStandardMaterial color="#222" metalness={0.6} />
      </mesh>
      <mesh position={[0, 1.0, -0.4]}>
        <boxGeometry args={[0.2, 0.15, 0.03]} />
        <meshStandardMaterial color="#111" emissive="#0088ff" emissiveIntensity={0.3} />
      </mesh>
    </group>
  );
};

const GymFloor = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
      <planeGeometry args={[30, 30]} />
      <meshStandardMaterial 
        color="#0a0a0a" 
        roughness={0.1} 
        metalness={0.8}
        emissive="#001122"
        emissiveIntensity={0.2}
      />
    </mesh>
    <gridHelper args={[30, 30, "#333", "#111"]} position={[0, 0.01, 0]} />
  </group>
);

const GymWalls = () => (
  <group>
    <mesh position={[0, 2.5, -5]}>
      <boxGeometry args={[16, 5, 0.2]} />
      <meshStandardMaterial color="#050505" roughness={0.1} metalness={0.9} />
    </mesh>
    <mesh position={[0, 2.5, -4.85]}>
      <planeGeometry args={[12, 4]} />
      <meshStandardMaterial color="#000" emissive="#0088ff" emissiveIntensity={0.05} roughness={0} />
    </mesh>
    {/* Neon strips */}
    <mesh position={[0, 4.8, -4.8]}>
      <boxGeometry args={[16, 0.05, 0.05]} />
      <meshStandardMaterial color="#00f2ff" emissive="#00f2ff" emissiveIntensity={2} />
    </mesh>
    <mesh position={[0, 0.2, -4.8]}>
      <boxGeometry args={[16, 0.05, 0.05]} />
      <meshStandardMaterial color="#00f2ff" emissive="#00f2ff" emissiveIntensity={2} />
    </mesh>
    <mesh position={[-8, 2.5, 0]} rotation={[0, Math.PI / 2, 0]}>
      <boxGeometry args={[10, 5, 0.2]} />
      <meshStandardMaterial color="#080808" />
    </mesh>
    <mesh position={[8, 2.5, 0]} rotation={[0, Math.PI / 2, 0]}>
      <boxGeometry args={[10, 5, 0.2]} />
      <meshStandardMaterial color="#080808" />
    </mesh>
    <pointLight position={[-7.5, 4, -4.5]} intensity={0.8} color="#00f2ff" distance={10} />
    <pointLight position={[7.5, 4, -4.5]} intensity={0.8} color="#ff0080" distance={10} />
  </group>
);

// ─── Public component ─────────────────────────────────────────────────────────

interface GymSpace3DProps {
  className?: string;
  userName?: string;
  // kept for API compatibility with page.tsx spread
  animation?: string;
  headFollow?: boolean;
  skinTone?: string;
  hairColor?: string;
  shirtColor?: string;
  pantsColor?: string;
  shoesColor?: string;
  bodyType?: string;
  otherPlayers?: OtherPlayer[];
}

const GymSpace3D = ({ className = "", userName, otherPlayers }: GymSpace3DProps) => {
  const [nearbyEquipment, setNearbyEquipment] = useState<{ type: EquipmentType; name: string } | null>(null);
  const [isExercising, setIsExercising] = useState(false);

  return (
    <div className={`w-full h-full min-h-[500px] relative rounded-xl overflow-hidden border border-white/5 shadow-2xl ${className}`}>
      <KeyboardControls map={keyboardMap}>
        <Canvas
          camera={{ position: [6, 4, 8], fov: 45 }}
          shadows
          gl={{ antialias: true, alpha: true }}
          style={{ background: "#050505" }}
        >
          <color attach="background" args={["#050505"]} />
          <fog attach="fog" args={["#050505", 5, 25]} />
          
          <ambientLight intensity={0.2} />
          <spotLight position={[10, 15, 10]} angle={0.3} penumbra={1} intensity={1.5} castShadow />
          <pointLight position={[0, 4, 0]} intensity={0.5} color="#00f2ff" />

          <GymFloor />
          <GymWalls />

          <Treadmill position={[-3, 0, -1.5]} />
          <Treadmill position={[-3, 0,  1.5]} />
          <ExerciseBike position={[3, 0, -1.5]} />
          <ExerciseBike position={[3, 0,  1.5]} />
          <DumbbellRack position={[0, 0, -4]} />

          <MovableAvatar
            userName={userName}
            onNearEquipment={setNearbyEquipment}
            onExercising={setIsExercising}
          />
          <OtherPlayers players={otherPlayers} />

          <ContactShadows position={[0, 0.01, 0]} opacity={0.6} scale={20} blur={2.5} far={10} />

          <OrbitControls
            enablePan={false}
            minDistance={4}
            maxDistance={15}
            minPolarAngle={Math.PI / 6}
            maxPolarAngle={Math.PI / 2.1}
            makeDefault
          />

          <Environment preset="night" />
        </Canvas>
      </KeyboardControls>

      {nearbyEquipment && !isExercising && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-primary/90 backdrop-blur-sm px-4 py-2 rounded-lg text-sm text-primary-foreground">
          <p className="font-medium">Press <span className="bg-background/20 px-2 py-0.5 rounded">E</span> to use {nearbyEquipment.name}</p>
        </div>
      )}

      {isExercising && nearbyEquipment && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-accent/90 backdrop-blur-sm px-4 py-2 rounded-lg text-sm text-accent-foreground border border-primary">
          <p className="font-medium">
            Exercising on {nearbyEquipment.name} • Press <span className="bg-background/20 px-2 py-0.5 rounded">E</span> to stop
          </p>
        </div>
      )}

      <div className="absolute bottom-4 left-4 bg-background/80 backdrop-blur-sm px-3 py-2 rounded-lg text-xs text-muted-foreground">
        <p className="font-medium text-foreground mb-1">Controls</p>
        <p>W/↑ Forward • S/↓ Backward</p>
        <p>A/← Turn Left • D/→ Turn Right</p>
        <p>Space Jump • Shift Sprint</p>
        <p>E Interact with equipment</p>
      </div>
    </div>
  );
};

export default GymSpace3D;
