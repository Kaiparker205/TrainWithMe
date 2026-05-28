import { useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, useKeyboardControls, KeyboardControls, Sky, Float } from "@react-three/drei";
import * as THREE from "three";

interface SwimmingPoolProps {
  skinTone?: string;
  hairColor?: string;
  shirtColor?: string;
  pantsColor?: string;
  shoesColor?: string;
  bodyType?: string;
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

// Swimmer avatar
const SwimmerAvatar = ({
  skinTone = "#E0AC69",
  hairColor = "#2C1810",
  shirtColor = "#0EA5E9",
  bodyType = "athletic",
}: {
  skinTone?: string;
  hairColor?: string;
  shirtColor?: string;
  bodyType?: string;
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const [position, setPosition] = useState<[number, number, number]>([0, -0.3, 20]);
  const [rotation, setRotation] = useState(0);
  const [isSwimming, setIsSwimming] = useState(false);
  const [isDiving, setIsDiving] = useState(false);

  const forward = useKeyboardControls<Controls>((state) => state.forward);
  const backward = useKeyboardControls<Controls>((state) => state.backward);
  const left = useKeyboardControls<Controls>((state) => state.left);
  const right = useKeyboardControls<Controls>((state) => state.right);
  const dive = useKeyboardControls<Controls>((state) => state.dive);
  const sprint = useKeyboardControls<Controls>((state) => state.sprint);

  const baseSpeed = 0.06;
  const sprintMultiplier = 1.8;

  useFrame((state) => {
    if (!groupRef.current) return;

    const currentSpeed = sprint ? baseSpeed * sprintMultiplier : baseSpeed;
    let dx = 0;
    let dz = 0;

    if (forward) dz -= currentSpeed;
    if (backward) dz += currentSpeed;
    if (left) dx -= currentSpeed;
    if (right) dx += currentSpeed;

    const moving = dx !== 0 || dz !== 0;
    setIsSwimming(moving);

    if (moving) {
      const angle = Math.atan2(dx, dz);
      setRotation(angle);
    }

    // Pool boundaries
    const newX = Math.max(-11, Math.min(11, position[0] + dx));
    const newZ = Math.max(-24, Math.min(24, position[2] + dz));
    const newY = -0.3; // Keep at water level

    setPosition([newX, newY, newZ]);
    groupRef.current.position.set(newX, newY, newZ);
    groupRef.current.rotation.y = rotation;

    // Swimming animation
    const time = state.clock.getElapsedTime();
    
    if (isSwimming) {
      // Horizontal swimming position
      groupRef.current.rotation.x = -Math.PI / 6;
      
      // Arm stroke animation
      const armSpeed = sprint ? 12 : 8;
      groupRef.current.children.forEach((child) => {
        if (child.name === "leftArm") {
          child.rotation.x = Math.sin(time * armSpeed) * 1.2;
          child.rotation.z = -0.3 + Math.sin(time * armSpeed) * 0.3;
        }
        if (child.name === "rightArm") {
          child.rotation.x = Math.sin(time * armSpeed + Math.PI) * 1.2;
          child.rotation.z = 0.3 - Math.sin(time * armSpeed + Math.PI) * 0.3;
        }
        if (child.name === "leftLeg") {
          child.rotation.x = Math.sin(time * armSpeed * 2) * 0.4;
        }
        if (child.name === "rightLeg") {
          child.rotation.x = Math.sin(time * armSpeed * 2 + Math.PI) * 0.4;
        }
      });
    } else {
      // Treading water animation
      groupRef.current.rotation.x = 0;
      groupRef.current.position.y = -0.3 + Math.sin(time * 2) * 0.05;
      
      groupRef.current.children.forEach((child) => {
        if (child.name === "leftArm" || child.name === "rightArm") {
          child.rotation.x = Math.sin(time * 3) * 0.2;
        }
      });
    }
  });

  const scale = bodyType === "muscular" ? 1.1 : bodyType === "slim" ? 0.9 : 1;

  return (
    <group ref={groupRef} scale={scale}>
      {/* Head with swim cap */}
      <mesh position={[0, 1.6, 0]} castShadow>
        <sphereGeometry args={[0.2, 32, 32]} />
        <meshStandardMaterial color={skinTone} />
      </mesh>
      {/* Swim cap */}
      <mesh position={[0, 1.7, 0]}>
        <sphereGeometry args={[0.21, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
        <meshStandardMaterial color="#0EA5E9" />
      </mesh>
      {/* Goggles */}
      <mesh position={[0, 1.6, 0.18]} rotation={[0, 0, 0]}>
        <boxGeometry args={[0.25, 0.06, 0.05]} />
        <meshStandardMaterial color="#1E293B" transparent opacity={0.8} />
      </mesh>
      
      {/* Body - swimsuit */}
      <mesh position={[0, 1.1, 0]} castShadow>
        <capsuleGeometry args={[0.2, 0.5, 8, 16]} />
        <meshStandardMaterial color={shirtColor} />
      </mesh>
      
      {/* Arms */}
      <mesh name="leftArm" position={[-0.32, 1.15, 0]} castShadow>
        <capsuleGeometry args={[0.06, 0.4, 8, 16]} />
        <meshStandardMaterial color={skinTone} />
      </mesh>
      <mesh name="rightArm" position={[0.32, 1.15, 0]} castShadow>
        <capsuleGeometry args={[0.06, 0.4, 8, 16]} />
        <meshStandardMaterial color={skinTone} />
      </mesh>
      
      {/* Legs */}
      <mesh name="leftLeg" position={[-0.1, 0.45, 0]} castShadow>
        <capsuleGeometry args={[0.07, 0.45, 8, 16]} />
        <meshStandardMaterial color={skinTone} />
      </mesh>
      <mesh name="rightLeg" position={[0.1, 0.45, 0]} castShadow>
        <capsuleGeometry args={[0.07, 0.45, 8, 16]} />
        <meshStandardMaterial color={skinTone} />
      </mesh>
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
      
      <SwimmerAvatar {...props} />
      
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
        <p>WASD / Arrows - Swim</p>
        <p>Shift - Sprint</p>
        <p>Space - Dive</p>
      </div>
    </div>
  );
};

export default SwimmingPool3D;
