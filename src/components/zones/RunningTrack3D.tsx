import { useRef, useState, useEffect, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sky, useKeyboardControls, KeyboardControls, useGLTF, Text, Billboard } from "@react-three/drei";
import * as THREE from "three";
import AvatarGLBInner from "@/components/avatar/AvatarGLBInner";
import type { AvatarAnimation } from "@/components/avatar/AvatarGLBInner";
import OtherPlayers, { type OtherPlayer } from "@/components/zones/OtherPlayers";

useGLTF.preload("/models/Avatar.glb");

interface RunningTrackProps {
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

const TRACK_INNER = 9;
const TRACK_OUTER = 15;

// Circular athletics track with lanes
const Track = () => (
  <group>
    {/* Surrounding grass */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow>
      <planeGeometry args={[70, 60]} />
      <meshStandardMaterial color="#2E7D32" />
    </mesh>
    {/* Track surface */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
      <ringGeometry args={[TRACK_INNER, TRACK_OUTER, 96]} />
      <meshStandardMaterial color="#C1553A" />
    </mesh>
    {/* Lane lines */}
    {[10, 11, 12, 13, 14].map((r) => (
      <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[r - 0.04, r + 0.04, 96]} />
        <meshStandardMaterial color="#F5F5F5" />
      </mesh>
    ))}
    {/* Inner / outer edge lines */}
    {[TRACK_INNER + 0.05, TRACK_OUTER - 0.05].map((r, i) => (
      <mesh key={`e${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[r - 0.06, r + 0.06, 96]} />
        <meshStandardMaterial color="#FFFFFF" />
      </mesh>
    ))}
    {/* Infield */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} receiveShadow>
      <circleGeometry args={[TRACK_INNER, 64]} />
      <meshStandardMaterial color="#3C9143" />
    </mesh>
    {/* Finish line */}
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12, 0.02, 0]}>
      <planeGeometry args={[6, 0.5]} />
      <meshStandardMaterial color="#FFFFFF" />
    </mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[12, 0.025, 0.35]}>
      <planeGeometry args={[6, 0.15]} />
      <meshStandardMaterial color="#111111" />
    </mesh>
  </group>
);

const Hurdle = ({ position, rotationY }: { position: [number, number, number]; rotationY: number }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {[-0.5, 0.5].map((x, i) => (
      <mesh key={i} position={[x, 0.45, 0]} castShadow>
        <boxGeometry args={[0.05, 0.9, 0.05]} />
        <meshStandardMaterial color="#DADADA" metalness={0.6} />
      </mesh>
    ))}
    <mesh position={[0, 0.85, 0]} castShadow>
      <boxGeometry args={[1.1, 0.12, 0.03]} />
      <meshStandardMaterial color="#F4D03F" />
    </mesh>
    {[-0.5, 0.5].map((x, i) => (
      <mesh key={`b${i}`} position={[x, 0.02, 0.25]} castShadow>
        <boxGeometry args={[0.05, 0.04, 0.6]} />
        <meshStandardMaterial color="#DADADA" />
      </mesh>
    ))}
  </group>
);

const Bench = ({ position, rotationY }: { position: [number, number, number]; rotationY: number }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.45, 0]} castShadow>
      <boxGeometry args={[2.2, 0.08, 0.5]} />
      <meshStandardMaterial color="#8B5A2B" />
    </mesh>
    {[-0.9, 0.9].map((x, i) => (
      <mesh key={i} position={[x, 0.22, 0]} castShadow>
        <boxGeometry args={[0.1, 0.44, 0.45]} />
        <meshStandardMaterial color="#555" metalness={0.5} />
      </mesh>
    ))}
  </group>
);

const FloodLight = ({ position }: { position: [number, number, number] }) => (
  <group position={position}>
    <mesh position={[0, 4, 0]} castShadow>
      <cylinderGeometry args={[0.12, 0.18, 8, 8]} />
      <meshStandardMaterial color="#666" metalness={0.7} />
    </mesh>
    <mesh position={[0, 8.2, 0]} castShadow>
      <boxGeometry args={[1.6, 0.7, 0.25]} />
      <meshStandardMaterial color="#333" />
    </mesh>
    {[-0.5, 0, 0.5].map((x, i) => (
      <mesh key={i} position={[x, 8.2, 0.15]}>
        <sphereGeometry args={[0.14, 8, 8]} />
        <meshStandardMaterial color="#FFF8D6" emissive="#FFF3B0" emissiveIntensity={0.8} />
      </mesh>
    ))}
  </group>
);

// Small stand of bleachers
const Bleachers = ({ position, rotationY }: { position: [number, number, number]; rotationY: number }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {[0, 1, 2].map((i) => (
      <mesh key={i} position={[0, 0.3 + i * 0.5, -i * 0.6]} castShadow>
        <boxGeometry args={[8, 0.5, 0.6]} />
        <meshStandardMaterial color={i % 2 === 0 ? "#4A6FA5" : "#3E5F8F"} />
      </mesh>
    ))}
  </group>
);

const StartingBlocks = ({ position, rotationY }: { position: [number, number, number]; rotationY: number }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.05, 0]} castShadow>
      <boxGeometry args={[0.08, 0.06, 0.9]} />
      <meshStandardMaterial color="#DADADA" metalness={0.6} />
    </mesh>
    {[-0.25, 0.25].map((z, i) => (
      <mesh key={i} position={[0, 0.12, z]} rotation={[i === 0 ? -0.5 : 0.5, 0, 0]} castShadow>
        <boxGeometry args={[0.25, 0.04, 0.3]} />
        <meshStandardMaterial color="#E74C3C" />
      </mesh>
    ))}
  </group>
);

const MovableAvatar = ({ userName = "Athlete" }: { userName?: string }) => {
  const groupRef = useRef<THREE.Group>(null);
  const [pos, setPos] = useState<[number, number, number]>([12, 0, 1.5]);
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

    const newX = Math.max(-20, Math.min(20, pos[0] + dx));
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

const RunningTrackScene = (props: RunningTrackProps) => {
  return (
    <>
      <Sky sunPosition={[100, 25, 60]} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[15, 25, 10]} intensity={1} castShadow />

      <Track />

      {/* Hurdles down the back straight of the circle */}
      {[0.6, 1.0, 1.4].map((a, i) => (
        <Hurdle key={i} position={[Math.cos(a + Math.PI) * 12, 0, Math.sin(a + Math.PI) * 12]} rotationY={-(a + Math.PI) + Math.PI / 2} />
      ))}

      <StartingBlocks position={[12, 0, 1.2]} rotationY={Math.PI / 2} />

      <Bleachers position={[0, 0, -22]} rotationY={0} />
      <Bleachers position={[0, 0, 22]} rotationY={Math.PI} />

      <Bench position={[18, 0, -6]} rotationY={-Math.PI / 2.5} />
      <Bench position={[18, 0, 6]} rotationY={-Math.PI / 1.6} />

      <FloodLight position={[-24, 0, -18]} />
      <FloodLight position={[24, 0, -18]} />
      <FloodLight position={[-24, 0, 18]} />
      <FloodLight position={[24, 0, 18]} />

      <MovableAvatar userName={props.userName} />
      <OtherPlayers players={props.otherPlayers} />

      <OrbitControls
        enableZoom={true}
        maxPolarAngle={Math.PI / 2.2}
        minDistance={3}
        maxDistance={35}
        target={[0, 1, 0]}
      />
    </>
  );
};

const RunningTrack3D = (props: RunningTrackProps) => {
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
        <Canvas shadows camera={{ position: [16, 11, 16], fov: 50 }}>
          <RunningTrackScene {...props} />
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

export default RunningTrack3D;
