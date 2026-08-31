import { useRef, useState, useEffect, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sky, useKeyboardControls, KeyboardControls, useGLTF, Text, Billboard } from "@react-three/drei";
import * as THREE from "three";
import AvatarGLBInner from "@/components/avatar/AvatarGLBInner";
import type { AvatarAnimation } from "@/components/avatar/AvatarGLBInner";
import OtherPlayers, { type OtherPlayer } from "@/components/zones/OtherPlayers";

useGLTF.preload("/models/Avatar.glb");

interface ForestTrailProps {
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
  jump = "jump",
  sprint = "sprint",
}

// Fixed layout so the scene doesn't shuffle on re-render
const PINE_POSITIONS: [number, number][] = [
  [-24, -20], [-18, -24], [-10, -22], [-2, -25], [6, -21], [14, -24], [22, -20], [26, -12],
  [-26, -8], [-22, 4], [-26, 12], [-20, 20], [-12, 24], [-4, 21], [4, 25], [12, 22], [20, 24], [26, 16],
  [-14, -12], [10, -12], [18, -6], [-18, 10], [16, 12], [24, 4], [-8, 14], [8, 15],
];
const ROUND_TREE_POSITIONS: [number, number][] = [
  [-21, -14], [-6, -18], [17, -18], [25, -4], [-24, 18], [0, 24], [18, 18], [-13, 18], [13, -20], [-27, 0],
];
const ROCK_POSITIONS: [number, number, number][] = [
  [-9, -6, 0.4], [11, 5, 0.55], [-4, 10, 0.3], [16, -3, 0.45], [-16, 2, 0.6], [3, -10, 0.35],
];
const BUSH_POSITIONS: [number, number][] = [
  [-12, -4], [-7, 7], [7, -7], [13, 9], [-3, -13], [19, 1], [-19, -5], [2, 12],
];
const MUSHROOM_POSITIONS: [number, number][] = [
  [-5.5, 2.5], [6.5, -2.8], [-10, 9], [9.5, 8.5], [-2, -6.5],
];

const PineTree = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    <mesh position={[0, 1.2, 0]} castShadow>
      <cylinderGeometry args={[0.22, 0.35, 2.4, 8]} />
      <meshStandardMaterial color="#6B4423" />
    </mesh>
    <mesh position={[0, 3.2, 0]} castShadow>
      <coneGeometry args={[1.7, 3.2, 8]} />
      <meshStandardMaterial color="#1B4D2E" />
    </mesh>
    <mesh position={[0, 4.6, 0]} castShadow>
      <coneGeometry args={[1.2, 2.4, 8]} />
      <meshStandardMaterial color="#246B3D" />
    </mesh>
    <mesh position={[0, 5.8, 0]} castShadow>
      <coneGeometry args={[0.7, 1.6, 8]} />
      <meshStandardMaterial color="#2E8B4D" />
    </mesh>
  </group>
);

const RoundTree = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    <mesh position={[0, 1.1, 0]} castShadow>
      <cylinderGeometry args={[0.25, 0.4, 2.2, 8]} />
      <meshStandardMaterial color="#7A5230" />
    </mesh>
    <mesh position={[0, 3.1, 0]} castShadow>
      <sphereGeometry args={[1.7, 12, 12]} />
      <meshStandardMaterial color="#2F7A3D" />
    </mesh>
    <mesh position={[0.9, 2.4, 0.5]} castShadow>
      <sphereGeometry args={[1, 10, 10]} />
      <meshStandardMaterial color="#3A8A4A" />
    </mesh>
  </group>
);

const Rock = ({ position, size }: { position: [number, number, number]; size: number }) => (
  <mesh position={position} castShadow>
    <dodecahedronGeometry args={[size, 0]} />
    <meshStandardMaterial color="#7D7D7D" roughness={0.9} />
  </mesh>
);

const Bush = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    <mesh position={[0, 0.35, 0]} castShadow>
      <sphereGeometry args={[0.5, 10, 10]} />
      <meshStandardMaterial color="#2E6B35" />
    </mesh>
    <mesh position={[0.4, 0.25, 0.2]} castShadow>
      <sphereGeometry args={[0.35, 10, 10]} />
      <meshStandardMaterial color="#37793E" />
    </mesh>
  </group>
);

const Mushroom = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    <mesh position={[0, 0.12, 0]}>
      <cylinderGeometry args={[0.05, 0.07, 0.24, 8]} />
      <meshStandardMaterial color="#F5F0E1" />
    </mesh>
    <mesh position={[0, 0.28, 0]}>
      <coneGeometry args={[0.18, 0.16, 10]} />
      <meshStandardMaterial color="#C0392B" />
    </mesh>
  </group>
);

// Fallen log to hop over
const FallenLog = ({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) => (
  <mesh position={position} rotation={[0, rotationY, Math.PI / 2]} castShadow>
    <cylinderGeometry args={[0.3, 0.35, 3.2, 10]} />
    <meshStandardMaterial color="#5C4033" roughness={0.9} />
  </mesh>
);

// Outdoor fitness station made of wood
const TrailFitnessStation = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    {/* Pull-up bar */}
    {[-0.9, 0.9].map((x, i) => (
      <mesh key={i} position={[x, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 2.2, 8]} />
        <meshStandardMaterial color="#6B4423" />
      </mesh>
    ))}
    <mesh position={[0, 2.15, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.04, 0.04, 1.8, 8]} />
      <meshStandardMaterial color="#444" metalness={0.7} roughness={0.3} />
    </mesh>
    {/* Balance beam */}
    <mesh position={[2.4, 0.25, 0.5]} rotation={[0, 0.4, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.12, 0.12, 2.6, 8]} />
      <meshStandardMaterial color="#7A5230" />
    </mesh>
    {/* Sign post */}
    <mesh position={[-2, 0.7, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.05, 1.4, 8]} />
      <meshStandardMaterial color="#6B4423" />
    </mesh>
    <mesh position={[-2, 1.35, 0]} castShadow>
      <boxGeometry args={[0.8, 0.4, 0.05]} />
      <meshStandardMaterial color="#8B5A2B" />
    </mesh>
  </group>
);

const ForestGround = () => (
  <group>
    {/* Forest floor */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
      <planeGeometry args={[70, 60]} />
      <meshStandardMaterial color="#3A5A34" />
    </mesh>
    {/* Dirt trail — main path */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
      <planeGeometry args={[56, 3]} />
      <meshStandardMaterial color="#8B7355" />
    </mesh>
    {/* Crossing path */}
    <mesh rotation={[-Math.PI / 2, 0, 0.5]} position={[2, 0.005, 2]}>
      <planeGeometry args={[3, 40]} />
      <meshStandardMaterial color="#93795B" />
    </mesh>
    {/* Small clearing */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-6, 0.002, -3]}>
      <circleGeometry args={[4.5, 32]} />
      <meshStandardMaterial color="#4A6B3E" />
    </mesh>
  </group>
);

const MovableAvatar = ({ userName = "Athlete" }: { userName?: string }) => {
  const groupRef = useRef<THREE.Group>(null);
  const [pos, setPos] = useState<[number, number, number]>([0, 0, 0]);
  const [rotation, setRotation] = useState(0);
  const [isJumping, setIsJumping] = useState(false);
  const [animation, setAnimation] = useState<AvatarAnimation>("Standing");

  const velocityY = useRef(0);
  const positionY = useRef(0);
  const jumpPressed = useRef(false);

  const forward = useKeyboardControls<Controls>(s => s.forward);
  const backward = useKeyboardControls<Controls>(s => s.backward);
  const left = useKeyboardControls<Controls>(s => s.left);
  const right = useKeyboardControls<Controls>(s => s.right);
  const jump = useKeyboardControls<Controls>(s => s.jump);
  const sprint = useKeyboardControls<Controls>(s => s.sprint);

  const baseSpeed = 0.08;
  const gravity = 0.006;
  const jumpForce = 0.15;

  useEffect(() => {
    if (isJumping) setAnimation("Jump Push Up");
    else if (forward || backward || left || right) setAnimation("Standard Walk");
    else setAnimation("Standing");
  }, [isJumping, forward, backward, left, right]);

  useFrame(() => {
    if (!groupRef.current) return;

    const speed = sprint ? baseSpeed * 2 : baseSpeed;
    let dx = 0, dz = 0;
    if (forward) dz -= speed;
    if (backward) dz += speed;
    if (left) dx -= speed;
    if (right) dx += speed;

    if (dx !== 0 || dz !== 0) setRotation(Math.atan2(dx, dz));

    if (jump && !jumpPressed.current && !isJumping) {
      velocityY.current = jumpForce;
      setIsJumping(true);
      jumpPressed.current = true;
    }
    if (!jump) jumpPressed.current = false;

    velocityY.current -= gravity;
    positionY.current += velocityY.current;
    if (positionY.current <= 0) {
      positionY.current = 0;
      velocityY.current = 0;
      if (isJumping) setIsJumping(false);
    }

    const newX = Math.max(-26, Math.min(26, pos[0] + dx));
    const newZ = Math.max(-22, Math.min(22, pos[2] + dz));
    setPos([newX, 0, newZ]);

    groupRef.current.position.set(newX, positionY.current, newZ);
    groupRef.current.rotation.y = rotation;
  });

  return (
    <group ref={groupRef} position={[pos[0], 0, pos[2]]}>
      <Billboard position={[0, 1.85, 0]}>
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
      <Suspense fallback={null}>
        <AvatarGLBInner animation={animation} />
      </Suspense>
    </group>
  );
};

const ForestTrailScene = (props: ForestTrailProps) => {
  return (
    <>
      <Sky sunPosition={[60, 12, 30]} turbidity={8} />
      <fog attach="fog" args={["#A8C3A0", 18, 70]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[15, 25, 10]} intensity={0.9} castShadow />

      <ForestGround />

      {PINE_POSITIONS.map(([x, z], i) => <PineTree key={`p${i}`} position={[x, 0, z]} />)}
      {ROUND_TREE_POSITIONS.map(([x, z], i) => <RoundTree key={`r${i}`} position={[x, 0, z]} />)}
      {ROCK_POSITIONS.map(([x, z, s], i) => <Rock key={`k${i}`} position={[x, s * 0.6, z]} size={s} />)}
      {BUSH_POSITIONS.map(([x, z], i) => <Bush key={`b${i}`} position={[x, 0, z]} />)}
      {MUSHROOM_POSITIONS.map(([x, z], i) => <Mushroom key={`m${i}`} position={[x, 0, z]} />)}

      <FallenLog position={[8, 0.35, -4]} rotationY={0.3} />
      <FallenLog position={[-11, 0.35, 6]} rotationY={-0.7} />
      <TrailFitnessStation position={[-6, 0, -3]} />

      <MovableAvatar userName={props.userName} />
      <OtherPlayers players={props.otherPlayers} />

      <OrbitControls
        enableZoom={true}
        maxPolarAngle={Math.PI / 2.2}
        minDistance={3}
        maxDistance={30}
        target={[0, 1, 0]}
      />
    </>
  );
};

const ForestTrail3D = (props: ForestTrailProps) => {
  const keyboardMap = [
    { name: Controls.forward, keys: ["KeyW", "ArrowUp"] },
    { name: Controls.backward, keys: ["KeyS", "ArrowDown"] },
    { name: Controls.left, keys: ["KeyA", "ArrowLeft"] },
    { name: Controls.right, keys: ["KeyD", "ArrowRight"] },
    { name: Controls.jump, keys: ["Space"] },
    { name: Controls.sprint, keys: ["ShiftLeft", "ShiftRight"] },
  ];

  return (
    <div className="w-full h-full relative">
      <KeyboardControls map={keyboardMap}>
        <Canvas shadows camera={{ position: [14, 9, 14], fov: 50 }}>
          <ForestTrailScene {...props} />
        </Canvas>
      </KeyboardControls>

      {/* Controls overlay */}
      <div className="absolute bottom-4 left-4 bg-black/70 text-white text-xs p-3 rounded-lg">
        <p className="font-bold mb-1">Controls:</p>
        <p>WASD / Arrows - Move</p>
        <p>Space - Jump</p>
        <p>Shift - Sprint</p>
      </div>
    </div>
  );
};

export default ForestTrail3D;
