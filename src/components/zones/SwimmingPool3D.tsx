import { useRef, useState, useEffect, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, useKeyboardControls, KeyboardControls, Sky, useGLTF, Text, Billboard } from "@react-three/drei";
import * as THREE from "three";
import AvatarGLBInner from "@/components/avatar/AvatarGLBInner";
import type { AvatarAnimation } from "@/components/avatar/AvatarGLBInner";
import OtherPlayers, { type OtherPlayer } from "@/components/zones/OtherPlayers";

useGLTF.preload("/models/Avatar.glb");

interface SwimmingPoolProps {
  userName?: string;
  skinTone?: string;
  hairColor?: string;
  shirtColor?: string;
  pantsColor?: string;
  shoesColor?: string;
  bodyType?: string;
  otherPlayers?: OtherPlayer[];
}

enum Controls {
  forward = "forward",
  backward = "backward",
  left = "left",
  right = "right",
  dive = "dive",
  sprint = "sprint",
}

// Pool water with animated effect
const PoolWater = () => {
  const waterRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (waterRef.current && waterRef.current.material instanceof THREE.MeshStandardMaterial) {
      // Subtle water movement
      const time = state.clock.getElapsedTime();
      waterRef.current.position.y = -0.5 + Math.sin(time * 0.5) * 0.02;
    }
  });
  
  return (
    <mesh ref={waterRef} position={[0, -0.5, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[25, 50]} />
      <meshStandardMaterial
        color="#0EA5E9"
        transparent
        opacity={0.85}
        metalness={0.1}
        roughness={0.1}
      />
    </mesh>
  );
};

// Pool structure
const PoolStructure = () => {
  return (
    <group>
      {/* Pool floor */}
      <mesh position={[0, -2, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[25, 50]} />
        <meshStandardMaterial color="#0284C7" />
      </mesh>
      
      {/* Lane dividers */}
      {[-10, -6, -2, 2, 6, 10].map((x, i) => (
        <mesh key={i} position={[x, -1, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 48, 8]} />
          <meshStandardMaterial color={i % 2 === 0 ? "#EF4444" : "#3B82F6"} />
        </mesh>
      ))}
      
      {/* Pool walls */}
      <mesh position={[-12.6, -1, 0]}>
        <boxGeometry args={[0.2, 2, 50]} />
        <meshStandardMaterial color="#F1F5F9" />
      </mesh>
      <mesh position={[12.6, -1, 0]}>
        <boxGeometry args={[0.2, 2, 50]} />
        <meshStandardMaterial color="#F1F5F9" />
      </mesh>
      <mesh position={[0, -1, -25.1]}>
        <boxGeometry args={[25.4, 2, 0.2]} />
        <meshStandardMaterial color="#F1F5F9" />
      </mesh>
      <mesh position={[0, -1, 25.1]}>
        <boxGeometry args={[25.4, 2, 0.2]} />
        <meshStandardMaterial color="#F1F5F9" />
      </mesh>
      
      {/* Pool deck */}
      <mesh position={[-16, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 54]} />
        <meshStandardMaterial color="#E2E8F0" />
      </mesh>
      <mesh position={[16, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[6, 54]} />
        <meshStandardMaterial color="#E2E8F0" />
      </mesh>
    </group>
  );
};

// Diving board
const DivingBoard = ({ position }: { position: [number, number, number] }) => {
  return (
    <group position={position}>
      {/* Support structure */}
      <mesh position={[0, 1.5, 0]}>
        <boxGeometry args={[1, 3, 1]} />
        <meshStandardMaterial color="#64748B" />
      </mesh>
      {/* Board */}
      <mesh position={[0, 3, 2]} castShadow>
        <boxGeometry args={[0.8, 0.1, 4]} />
        <meshStandardMaterial color="#0EA5E9" />
      </mesh>
      {/* Non-slip surface */}
      <mesh position={[0, 3.06, 2]}>
        <boxGeometry args={[0.75, 0.02, 3.8]} />
        <meshStandardMaterial color="#38BDF8" />
      </mesh>
    </group>
  );
};

// Starting blocks
const StartingBlock = ({ position, laneNumber }: { position: [number, number, number]; laneNumber: number }) => {
  return (
    <group position={position}>
      {/* Block */}
      <mesh position={[0, 0.25, 0]} castShadow>
        <boxGeometry args={[0.6, 0.5, 0.8]} />
        <meshStandardMaterial color="#F1F5F9" />
      </mesh>
      {/* Anti-slip surface */}
      <mesh position={[0, 0.51, 0]}>
        <boxGeometry args={[0.55, 0.02, 0.75]} />
        <meshStandardMaterial color="#CBD5E1" />
      </mesh>
    </group>
  );
};

// Water area bounds — inside these the avatar swims, outside it walks on the deck
const POOL_X = 12.4;
const POOL_Z = 24.8;
const isOverWater = (x: number, z: number) => Math.abs(x) < POOL_X && Math.abs(z) < POOL_Z;

// Real GLB avatar that walks on the deck and swims in the pool
const MovableSwimmer = ({ userName = "Athlete" }: { userName?: string }) => {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const [pos, setPos] = useState<[number, number, number]>([16, 0, 20]);
  const [rotation, setRotation] = useState(0);
  const [swimming, setSwimming] = useState(false);
  const [isJumping, setIsJumping] = useState(false);
  const [animation, setAnimation] = useState<AvatarAnimation>("Standing");

  const currentY = useRef(0);
  const velocityY = useRef(0);
  const jumpPressed = useRef(false);

  const forward = useKeyboardControls<Controls>(s => s.forward);
  const backward = useKeyboardControls<Controls>(s => s.backward);
  const left = useKeyboardControls<Controls>(s => s.left);
  const right = useKeyboardControls<Controls>(s => s.right);
  const dive = useKeyboardControls<Controls>(s => s.dive);
  const sprint = useKeyboardControls<Controls>(s => s.sprint);

  const baseSpeed = 0.08;
  const gravity = 0.006;
  const jumpForce = 0.15;

  useEffect(() => {
    if (isJumping && !swimming) setAnimation("Jump Push Up");
    else if (forward || backward || left || right) setAnimation("Standard Walk");
    else setAnimation("Standing");
  }, [isJumping, swimming, forward, backward, left, right]);

  useFrame((state) => {
    if (!groupRef.current) return;

    const speed = sprint ? baseSpeed * 2 : baseSpeed;
    let dx = 0, dz = 0;
    if (forward) dz -= speed;
    if (backward) dz += speed;
    if (left) dx -= speed;
    if (right) dx += speed;

    if (dx !== 0 || dz !== 0) setRotation(Math.atan2(dx, dz));

    const newX = Math.max(-18, Math.min(18, pos[0] + dx));
    const newZ = Math.max(-26, Math.min(26, pos[2] + dz));
    const overWater = isOverWater(newX, newZ);
    setSwimming(overWater);
    setPos([newX, 0, newZ]);

    const time = state.clock.getElapsedTime();

    if (overWater) {
      // Float at the surface, bobbing gently; hold Space to dive under
      velocityY.current = 0;
      if (isJumping) setIsJumping(false);
      const floatY = dive ? -1.4 : -0.55 + Math.sin(time * 1.5) * 0.05;
      currentY.current = THREE.MathUtils.lerp(currentY.current, floatY, 0.08);
    } else {
      // Deck: normal walking with Space to jump
      if (dive && !jumpPressed.current && !isJumping && currentY.current <= 0.01) {
        velocityY.current = jumpForce;
        setIsJumping(true);
        jumpPressed.current = true;
      }
      if (!dive) jumpPressed.current = false;

      velocityY.current -= gravity;
      let y = Math.max(currentY.current, 0) + velocityY.current;
      if (y <= 0) {
        y = 0;
        velocityY.current = 0;
        if (isJumping) setIsJumping(false);
      }
      currentY.current = currentY.current < 0 ? THREE.MathUtils.lerp(currentY.current, 0, 0.15) : y;
    }

    groupRef.current.position.set(newX, currentY.current, newZ);
    groupRef.current.rotation.y = rotation;

    // Pitch the body horizontal (face down, head forward) while swimming
    if (bodyRef.current) {
      const targetPitch = overWater ? Math.PI / 2.4 : 0;
      const targetZOffset = overWater ? -0.9 : 0;
      bodyRef.current.rotation.x = THREE.MathUtils.lerp(bodyRef.current.rotation.x, targetPitch, 0.1);
      bodyRef.current.position.z = THREE.MathUtils.lerp(bodyRef.current.position.z, targetZOffset, 0.1);
    }
  });

  return (
    <group ref={groupRef} position={[pos[0], 0, pos[2]]}>
      <Billboard position={[0, swimming ? 1.1 : 1.85, 0]}>
        <Text
          fontSize={0.2}
          color="white"
          anchorX="center"
          anchorY="middle"
          outlineWidth={0.02}
          outlineColor="#000000"
        >
          {userName}
        </Text>
      </Billboard>
      <group ref={bodyRef}>
        <Suspense fallback={null}>
          <AvatarGLBInner animation={animation} />
        </Suspense>
      </group>
    </group>
  );
};

// Water ripple effect
const WaterRipples = () => {
  const ripplesRef = useRef<THREE.Group>(null);
  
  useFrame((state) => {
    if (ripplesRef.current) {
      ripplesRef.current.children.forEach((child, i) => {
        const time = state.clock.getElapsedTime();
        const scale = 1 + Math.sin(time * 2 + i) * 0.1;
        child.scale.set(scale, scale, 1);
        if (child instanceof THREE.Mesh && child.material instanceof THREE.MeshStandardMaterial) {
          child.material.opacity = 0.1 + Math.sin(time * 2 + i) * 0.05;
        }
      });
    }
  });
  
  return (
    <group ref={ripplesRef}>
      {[...Array(5)].map((_, i) => (
        <mesh
          key={i}
          position={[Math.random() * 20 - 10, -0.45, Math.random() * 40 - 20]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.5 + i * 0.3, 0.6 + i * 0.3, 32]} />
          <meshStandardMaterial color="#FFFFFF" transparent opacity={0.15} />
        </mesh>
      ))}
    </group>
  );
};

const SwimmingPoolScene = (props: SwimmingPoolProps) => {
  return (
    <>
      <Sky sunPosition={[50, 30, 50]} />
      <ambientLight intensity={0.7} />
      <directionalLight position={[10, 20, 10]} intensity={1} castShadow />
      
      <PoolStructure />
      <PoolWater />
      <WaterRipples />
      
      {/* Starting blocks */}
      {[-8, -4, 0, 4, 8].map((x, i) => (
        <StartingBlock key={i} position={[x, 0, -24]} laneNumber={i + 1} />
      ))}
      
      {/* Diving boards */}
      <DivingBoard position={[-15, 0, -20]} />
      <DivingBoard position={[-15, 0, 0]} />
      
      <MovableSwimmer userName={props.userName} />
      <OtherPlayers players={props.otherPlayers} />

      <OrbitControls
        enableZoom={true}
        maxPolarAngle={Math.PI / 2.2}
        minDistance={5}
        maxDistance={30}
        target={[0, 0, 0]}
      />
    </>
  );
};

const SwimmingPool3D = (props: SwimmingPoolProps) => {
  const keyboardMap = [
    { name: Controls.forward, keys: ["KeyW", "ArrowUp"] },
    { name: Controls.backward, keys: ["KeyS", "ArrowDown"] },
    { name: Controls.left, keys: ["KeyA", "ArrowLeft"] },
    { name: Controls.right, keys: ["KeyD", "ArrowRight"] },
    { name: Controls.dive, keys: ["Space"] },
    { name: Controls.sprint, keys: ["ShiftLeft", "ShiftRight"] },
  ];

  return (
    <div className="w-full h-full relative">
      <KeyboardControls map={keyboardMap}>
        <Canvas shadows camera={{ position: [20, 15, 25], fov: 50 }}>
          <SwimmingPoolScene {...props} />
        </Canvas>
      </KeyboardControls>
      
      {/* Controls overlay */}
      <div className="absolute bottom-4 left-4 bg-black/70 text-white text-xs p-3 rounded-lg">
        <p className="font-bold mb-1">Controls:</p>
        <p>WASD / Arrows - Move / Swim</p>
        <p>Shift - Sprint</p>
        <p>Space - Jump / Dive underwater</p>
      </div>
    </div>
  );
};

export default SwimmingPool3D;
