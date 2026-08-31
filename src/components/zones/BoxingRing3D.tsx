import { useRef, useState, useEffect, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, useKeyboardControls, KeyboardControls, Text, useGLTF, Billboard } from "@react-three/drei";
import * as THREE from "three";
import AvatarGLBInner from "@/components/avatar/AvatarGLBInner";
import type { AvatarAnimation } from "@/components/avatar/AvatarGLBInner";
import OtherPlayers, { type OtherPlayer } from "@/components/zones/OtherPlayers";

useGLTF.preload("/models/Avatar.glb");

interface BoxingRingProps {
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
  interact = "interact",
}

// Boxing Ring Platform
const RingPlatform = () => {
  return (
    <group>
      {/* Ring canvas (floor) */}
      <mesh position={[0, 0.5, 0]} receiveShadow>
        <boxGeometry args={[8, 0.3, 8]} />
        <meshStandardMaterial color="#1E3A5F" />
      </mesh>
      
      {/* Ring apron */}
      <mesh position={[0, 0.35, 0]} receiveShadow>
        <boxGeometry args={[9, 0.1, 9]} />
        <meshStandardMaterial color="#2563EB" />
      </mesh>
      
      {/* Corner posts */}
      {[
        [-3.5, 0, -3.5],
        [-3.5, 0, 3.5],
        [3.5, 0, -3.5],
        [3.5, 0, 3.5],
      ].map((pos, i) => (
        <group key={i} position={pos as [number, number, number]}>
          {/* Post */}
          <mesh position={[0, 1.5, 0]} castShadow>
            <cylinderGeometry args={[0.1, 0.1, 2.5, 16]} />
            <meshStandardMaterial color={i % 2 === 0 ? "#DC2626" : "#2563EB"} metalness={0.8} roughness={0.2} />
          </mesh>
          {/* Post cap */}
          <mesh position={[0, 2.8, 0]}>
            <sphereGeometry args={[0.12, 16, 16]} />
            <meshStandardMaterial color={i % 2 === 0 ? "#DC2626" : "#2563EB"} metalness={0.8} />
          </mesh>
          {/* Corner pad */}
          <mesh position={[0, 1, 0]}>
            <boxGeometry args={[0.4, 1.2, 0.4]} />
            <meshStandardMaterial color={i % 2 === 0 ? "#DC2626" : "#2563EB"} />
          </mesh>
        </group>
      ))}
      
      {/* Ropes */}
      {[0.9, 1.4, 1.9, 2.4].map((height, i) => (
        <group key={i}>
          {/* Front and back ropes */}
          {[-3.5, 3.5].map((z, j) => (
            <mesh key={`fb-${j}`} position={[0, height, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.03, 0.03, 7, 8]} />
              <meshStandardMaterial color="#FBBF24" metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
          {/* Side ropes */}
          {[-3.5, 3.5].map((x, j) => (
            <mesh key={`side-${j}`} position={[x, height, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 7, 8]} />
              <meshStandardMaterial color="#FBBF24" metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
};

// Arena floor and audience area
const Arena = () => {
  return (
    <group>
      {/* Arena floor */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#1A1A2E" />
      </mesh>
      
      {/* Audience stands */}
      {[
        { pos: [0, 1, -15], rot: [0, 0, 0] },
        { pos: [0, 1, 15], rot: [0, Math.PI, 0] },
        { pos: [-15, 1, 0], rot: [0, Math.PI / 2, 0] },
        { pos: [15, 1, 0], rot: [0, -Math.PI / 2, 0] },
      ].map((stand, i) => (
        <mesh key={i} position={stand.pos as [number, number, number]} rotation={stand.rot as [number, number, number]}>
          <boxGeometry args={[20, 4, 5]} />
          <meshStandardMaterial color="#2D2D44" />
        </mesh>
      ))}
      
      {/* Spotlights */}
      <pointLight position={[0, 10, 0]} intensity={2} color="#FFFFFF" distance={30} />
      <spotLight position={[-5, 8, -5]} angle={0.5} intensity={1.5} color="#FF4444" target-position={[0, 1, 0]} />
      <spotLight position={[5, 8, 5]} angle={0.5} intensity={1.5} color="#4444FF" target-position={[0, 1, 0]} />
    </group>
  );
};

// Punching bag
const PunchingBag = ({ position }: { position: [number, number, number] }) => {
  const bagRef = useRef<THREE.Mesh>(null);
  
  useFrame((state) => {
    if (bagRef.current) {
      bagRef.current.rotation.z = Math.sin(state.clock.getElapsedTime() * 2) * 0.05;
    }
  });
  
  return (
    <group position={position}>
      {/* Chain */}
      <mesh position={[0, 3.5, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1, 8]} />
        <meshStandardMaterial color="#888888" metalness={0.9} />
      </mesh>
      {/* Bag */}
      <mesh ref={bagRef} position={[0, 2.3, 0]} castShadow>
        <capsuleGeometry args={[0.3, 1.2, 8, 16]} />
        <meshStandardMaterial color="#8B0000" />
      </mesh>
    </group>
  );
};

// The ring canvas (8x8 box at y=0.5, 0.3 thick) tops out at y=0.65; the arena floor is y=0
const RING_HALF = 4;
const RING_TOP = 0.65;
const isOnRing = (x: number, z: number) => Math.abs(x) < RING_HALF && Math.abs(z) < RING_HALF;

// Movable Avatar with boxing stance
const MovableAvatar = ({ userName = "Athlete" }: { userName?: string }) => {
  const groupRef = useRef<THREE.Group>(null);
  const [pos, setPos]           = useState<[number, number, number]>([0, 0, 0]);
  const [rotation, setRotation] = useState(0);
  const [isJumping, setIsJumping] = useState(false);
  const [animation, setAnimation] = useState<AvatarAnimation>("Standing");

  const currentY = useRef(RING_TOP);
  const velocityY = useRef(0);
  const jumpPressed = useRef(false);

  const forward  = useKeyboardControls<Controls>(s => s.forward);
  const backward = useKeyboardControls<Controls>(s => s.backward);
  const left     = useKeyboardControls<Controls>(s => s.left);
  const right    = useKeyboardControls<Controls>(s => s.right);
  const jump     = useKeyboardControls<Controls>(s => s.jump);
  const interact = useKeyboardControls<Controls>(s => s.interact);
  const sprint   = useKeyboardControls<Controls>(s => s.sprint);

  const baseSpeed = 0.05;
  const gravity   = 0.006;
  const jumpForce = 0.15;

  useEffect(() => {
    if (interact)                                   setAnimation("Jab Cross");
    else if (isJumping)                             setAnimation("Jump Push Up");
    else if (forward || backward || left || right)  setAnimation("Standard Walk");
    else                                            setAnimation("Standing");
  }, [interact, isJumping, forward, backward, left, right]);

  useFrame(() => {
    if (!groupRef.current) return;

    const speed = sprint ? baseSpeed * 1.5 : baseSpeed;
    let dx = 0, dz = 0;
    if (forward)  dz -= speed;
    if (backward) dz += speed;
    if (left)     dx -= speed;
    if (right)    dx += speed;

    if (dx !== 0 || dz !== 0) setRotation(Math.atan2(dx, dz));

    // Roam the whole arena, not just the ring
    const newX = Math.max(-12, Math.min(12, pos[0] + dx));
    const newZ = Math.max(-12, Math.min(12, pos[2] + dz));
    setPos([newX, 0, newZ]);

    const groundY = isOnRing(newX, newZ) ? RING_TOP : 0;

    if (jump && !jumpPressed.current && !isJumping && currentY.current <= groundY + 0.01) {
      velocityY.current = jumpForce;
      setIsJumping(true);
      jumpPressed.current = true;
    }
    if (!jump) jumpPressed.current = false;

    velocityY.current -= gravity;
    let y = currentY.current + velocityY.current;
    if (y <= groundY) {
      // Ease onto the new ground level when stepping between ring and floor
      y = velocityY.current < -0.05 ? groundY : THREE.MathUtils.lerp(currentY.current, groundY, 0.2);
      velocityY.current = 0;
      if (isJumping) setIsJumping(false);
    }
    currentY.current = y;

    groupRef.current.position.set(newX, currentY.current, newZ);
    groupRef.current.rotation.y = rotation;
  });

  return (
    <group ref={groupRef} position={[pos[0], RING_TOP, pos[2]]}>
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

const BoxingRingScene = (props: BoxingRingProps & { userName?: string }) => {
  return (
    <>
      <color attach="background" args={["#0A0A14"]} />
      <fog attach="fog" args={["#0A0A14", 15, 40]} />
      <ambientLight intensity={0.3} />
      <directionalLight position={[5, 10, 5]} intensity={0.8} castShadow />
      
      <Arena />
      <RingPlatform />
      
      {/* Punching bags outside ring */}
      <PunchingBag position={[-8, 0, -8]} />
      <PunchingBag position={[8, 0, -8]} />
      
      <MovableAvatar userName={props.userName} />
      <OtherPlayers players={props.otherPlayers} />

      <OrbitControls
        enableZoom={true}
        maxPolarAngle={Math.PI / 2.2}
        minDistance={4}
        maxDistance={20}
        target={[0, 1.5, 0]}
      />
    </>
  );
};

const BoxingRing3D = (props: BoxingRingProps & { userName?: string }) => {
  const keyboardMap = [
    { name: Controls.forward, keys: ["KeyW", "ArrowUp"] },
    { name: Controls.backward, keys: ["KeyS", "ArrowDown"] },
    { name: Controls.left, keys: ["KeyA", "ArrowLeft"] },
    { name: Controls.right, keys: ["KeyD", "ArrowRight"] },
    { name: Controls.jump, keys: ["Space"] },
    { name: Controls.sprint, keys: ["ShiftLeft", "ShiftRight"] },
    { name: Controls.interact, keys: ["KeyE"] },
  ];

  return (
    <div className="w-full h-full relative">
      <KeyboardControls map={keyboardMap}>
        <Canvas shadows camera={{ position: [8, 6, 8], fov: 50 }}>
          <BoxingRingScene {...props} />
        </Canvas>
      </KeyboardControls>
      
      {/* Controls overlay */}
      <div className="absolute bottom-4 left-4 bg-black/70 text-white text-xs p-3 rounded-lg">
        <p className="font-bold mb-1">Controls:</p>
        <p>WASD / Arrows - Move</p>
        <p>Shift - Sprint</p>
        <p>Space - Jump</p>
        <p>E - Punch</p>
      </div>
    </div>
  );
};

export default BoxingRing3D;
