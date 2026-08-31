import { useRef, useState, useEffect, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sky, useKeyboardControls, KeyboardControls, useGLTF, Text, Billboard } from "@react-three/drei";
import * as THREE from "three";
import AvatarGLBInner from "@/components/avatar/AvatarGLBInner";
import type { AvatarAnimation } from "@/components/avatar/AvatarGLBInner";
import OtherPlayers, { type OtherPlayer } from "@/components/zones/OtherPlayers";

useGLTF.preload("/models/Avatar.glb");

interface BeachProps {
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

const PALM_POSITIONS: [number, number, number][] = [
  [-22, -14, 0.2], [-25, -4, -0.15], [-23, 8, 0.25], [-18, 16, -0.2], [-26, 16, 0.1],
  [-14, -18, -0.25], [-8, -20, 0.15], [2, -19, -0.1], [-4, 18, 0.2], [4, 19, -0.15],
];
const ROCK_POSITIONS: [number, number, number][] = [
  [12, -14, 0.5], [13.5, -12, 0.7], [12.5, 13, 0.6], [14, 15, 0.4],
];

// Palm tree with a slightly leaning trunk
const PalmTree = ({ position, lean }: { position: [number, number, number]; lean: number }) => (
  <group position={position} rotation={[0, 0, lean]}>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[i * 0.12, 0.8 + i * 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.18 - i * 0.02, 0.22 - i * 0.02, 1.2, 8]} />
        <meshStandardMaterial color="#8B6F47" />
      </mesh>
    ))}
    {/* Fronds */}
    {[0, 1, 2, 3, 4, 5].map((i) => {
      const angle = (i / 6) * Math.PI * 2;
      return (
        <mesh
          key={`f${i}`}
          position={[0.4 + Math.cos(angle) * 1.1, 4.9, Math.sin(angle) * 1.1]}
          rotation={[Math.sin(angle) * 0.5, -angle, Math.cos(angle) * 0.5 - 0.4]}
          castShadow
        >
          <coneGeometry args={[0.35, 2.4, 4]} />
          <meshStandardMaterial color="#2E8B57" side={THREE.DoubleSide} />
        </mesh>
      );
    })}
    {/* Coconuts */}
    <mesh position={[0.4, 4.5, 0.25]} castShadow>
      <sphereGeometry args={[0.18, 8, 8]} />
      <meshStandardMaterial color="#5C4033" />
    </mesh>
    <mesh position={[0.2, 4.45, -0.2]} castShadow>
      <sphereGeometry args={[0.16, 8, 8]} />
      <meshStandardMaterial color="#6B4E3A" />
    </mesh>
  </group>
);

// Gently bobbing sea
const Sea = () => {
  const seaRef = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (seaRef.current) {
      seaRef.current.position.y = -0.15 + Math.sin(state.clock.elapsedTime * 0.8) * 0.06;
    }
  });
  return (
    <group>
      <mesh ref={seaRef} rotation={[-Math.PI / 2, 0, 0]} position={[30, -0.15, 0]}>
        <planeGeometry args={[40, 60]} />
        <meshStandardMaterial color="#1E90CF" transparent opacity={0.85} roughness={0.15} metalness={0.2} />
      </mesh>
      {/* Foam line where sea meets sand */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[10.5, -0.02, 0]}>
        <planeGeometry args={[1.6, 60]} />
        <meshStandardMaterial color="#EAF6F8" transparent opacity={0.7} />
      </mesh>
      {/* Shallow water gradient */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[13, -0.08, 0]}>
        <planeGeometry args={[6, 60]} />
        <meshStandardMaterial color="#5FBCD3" transparent opacity={0.6} />
      </mesh>
    </group>
  );
};

const BeachUmbrella = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    <mesh position={[0, 1.1, 0]} castShadow>
      <cylinderGeometry args={[0.04, 0.04, 2.2, 8]} />
      <meshStandardMaterial color="#D9D9D9" />
    </mesh>
    <mesh position={[0, 2.2, 0]} castShadow>
      <coneGeometry args={[1.5, 0.7, 12]} />
      <meshStandardMaterial color="#E74C3C" side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, 2.21, 0]} castShadow>
      <coneGeometry args={[1.51, 0.7, 6]} />
      <meshStandardMaterial color="#FDFEFE" side={THREE.DoubleSide} transparent opacity={0.9} />
    </mesh>
  </group>
);

const BeachTowel = ({ position, color, rotationY = 0 }: { position: [number, number, number]; color: string; rotationY?: number }) => (
  <mesh rotation={[-Math.PI / 2, 0, rotationY]} position={position}>
    <planeGeometry args={[1.2, 2.2]} />
    <meshStandardMaterial color={color} />
  </mesh>
);

// Beach volleyball court
const VolleyballCourt = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    {/* Court boundary */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
      <ringGeometry args={[0, 0.001, 4]} />
      <meshStandardMaterial color="white" />
    </mesh>
    {[-4.5, 4.5].map((z, i) => (
      <mesh key={`l${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, z]}>
        <planeGeometry args={[9, 0.12]} />
        <meshStandardMaterial color="#FDFEFE" />
      </mesh>
    ))}
    {[-4.5, 4.5].map((x, i) => (
      <mesh key={`w${i}`} rotation={[-Math.PI / 2, 0, Math.PI / 2]} position={[x, 0.01, 0]}>
        <planeGeometry args={[9, 0.12]} />
        <meshStandardMaterial color="#FDFEFE" />
      </mesh>
    ))}
    {/* Net posts */}
    {[-4.6, 4.6].map((x, i) => (
      <mesh key={`p${i}`} position={[x, 1.1, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.06, 2.2, 8]} />
        <meshStandardMaterial color="#333" />
      </mesh>
    ))}
    {/* Net */}
    <mesh position={[0, 1.8, 0]}>
      <boxGeometry args={[9.2, 0.8, 0.02]} />
      <meshStandardMaterial color="white" transparent opacity={0.25} wireframe />
    </mesh>
    {/* Ball */}
    <mesh position={[1.5, 0.22, 2]} castShadow>
      <sphereGeometry args={[0.22, 16, 16]} />
      <meshStandardMaterial color="#F4D03F" />
    </mesh>
  </group>
);

const Sandcastle = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    <mesh position={[0, 0.3, 0]} castShadow>
      <cylinderGeometry args={[0.7, 0.9, 0.6, 8]} />
      <meshStandardMaterial color="#D8B77E" />
    </mesh>
    {[[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].map(([x, z], i) => (
      <group key={i} position={[x, 0.6, z]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.15, 0.18, 0.5, 8]} />
          <meshStandardMaterial color="#D8B77E" />
        </mesh>
        <mesh position={[0, 0.4, 0]} castShadow>
          <coneGeometry args={[0.18, 0.3, 8]} />
          <meshStandardMaterial color="#C9A76B" />
        </mesh>
      </group>
    ))}
  </group>
);

const MovableAvatar = ({ userName = "Athlete" }: { userName?: string }) => {
  const groupRef = useRef<THREE.Group>(null);
  const [pos, setPos] = useState<[number, number, number]>([-4, 0, 0]);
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

    // Keep the athlete on the sand — the sea starts around x = 10
    const newX = Math.max(-26, Math.min(9.5, pos[0] + dx));
    const newZ = Math.max(-20, Math.min(20, pos[2] + dz));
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

const BeachScene = (props: BeachProps) => {
  return (
    <>
      <Sky sunPosition={[80, 30, -40]} turbidity={2} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[20, 25, -10]} intensity={1.1} castShadow />

      {/* Sand */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-9, -0.01, 0]} receiveShadow>
        <planeGeometry args={[40, 60]} />
        <meshStandardMaterial color="#EDD9A3" />
      </mesh>

      <Sea />

      {PALM_POSITIONS.map(([x, z, lean], i) => <PalmTree key={`t${i}`} position={[x, 0, z]} lean={lean} />)}
      {ROCK_POSITIONS.map(([x, z, s], i) => (
        <mesh key={`r${i}`} position={[x, s * 0.5, z]} castShadow>
          <dodecahedronGeometry args={[s, 0]} />
          <meshStandardMaterial color="#8A8A8A" roughness={0.9} />
        </mesh>
      ))}

      <VolleyballCourt position={[-8, 0, 0]} />
      <BeachUmbrella position={[-16, 0, -10]} />
      <BeachUmbrella position={[-15, 0, 11]} />
      <BeachTowel position={[-17.5, 0.01, -9]} color="#3498DB" rotationY={0.3} />
      <BeachTowel position={[-16.5, 0.01, 12.5]} color="#E67E22" rotationY={-0.2} />
      <Sandcastle position={[4, 0, -12]} />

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

const Beach3D = (props: BeachProps) => {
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
        <Canvas shadows camera={{ position: [12, 9, 16], fov: 50 }}>
          <BeachScene {...props} />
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

export default Beach3D;
