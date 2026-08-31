import { useRef, useState, useEffect, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Sky, Environment, useKeyboardControls, KeyboardControls, useGLTF, Text, Billboard } from "@react-three/drei";
import * as THREE from "three";
import AvatarGLBInner from "@/components/avatar/AvatarGLBInner";
import type { AvatarAnimation } from "@/components/avatar/AvatarGLBInner";
import OtherPlayers, { type OtherPlayer } from "@/components/zones/OtherPlayers";

useGLTF.preload("/models/Avatar.glb");

interface OutdoorFieldProps {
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
  interact = "interact",
}

// Ground with grass texture
const GrassField = () => {
  return (
    <group>
      {/* Main grass field */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[60, 40]} />
        <meshStandardMaterial color="#228B22" />
      </mesh>
      
      {/* Field lines */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[50, 30]} />
        <meshStandardMaterial color="#2E8B2E" />
      </mesh>
      
      {/* Center circle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <ringGeometry args={[4.5, 5, 64]} />
        <meshStandardMaterial color="white" />
      </mesh>
      
      {/* Center line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[0.2, 30]} />
        <meshStandardMaterial color="white" />
      </mesh>
      
      {/* Goal areas */}
      {[-22, 22].map((x, i) => (
        <group key={i} position={[x, 0, 0]}>
          {/* Goal box */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
            <planeGeometry args={[8, 16]} />
            <meshStandardMaterial color="#2E8B2E" transparent opacity={0.5} />
          </mesh>
          {/* Goal line */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[i === 0 ? 4 : -4, 0.02, 0]}>
            <planeGeometry args={[0.2, 16]} />
            <meshStandardMaterial color="white" />
          </mesh>
        </group>
      ))}
    </group>
  );
};

// Goal posts
const GoalPost = ({ position }: { position: [number, number, number] }) => {
  const postColor = "#FFFFFF";
  const postRadius = 0.08;
  
  return (
    <group position={position}>
      {/* Left post */}
      <mesh position={[0, 1.2, -3.66]} castShadow>
        <cylinderGeometry args={[postRadius, postRadius, 2.4, 16]} />
        <meshStandardMaterial color={postColor} metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Right post */}
      <mesh position={[0, 1.2, 3.66]} castShadow>
        <cylinderGeometry args={[postRadius, postRadius, 2.4, 16]} />
        <meshStandardMaterial color={postColor} metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Crossbar */}
      <mesh position={[0, 2.4, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[postRadius, postRadius, 7.32, 16]} />
        <meshStandardMaterial color={postColor} metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Net */}
      <mesh position={[-1, 1.2, 0]}>
        <boxGeometry args={[2, 2.4, 7.32]} />
        <meshStandardMaterial color="white" transparent opacity={0.1} wireframe />
      </mesh>
    </group>
  );
};

// Soccer ball
const SoccerBall = ({ position }: { position: [number, number, number] }) => {
  return (
    <mesh position={position} castShadow>
      <sphereGeometry args={[0.22, 32, 32]} />
      <meshStandardMaterial color="white" />
    </mesh>
  );
};

// Corner flags
const CornerFlag = ({ position }: { position: [number, number, number] }) => {
  return (
    <group position={position}>
      <mesh position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 1.5, 8]} />
        <meshStandardMaterial color="#FFD700" />
      </mesh>
      <mesh position={[0.15, 1.35, 0]} rotation={[0, 0, Math.PI / 6]}>
        <planeGeometry args={[0.3, 0.2]} />
        <meshStandardMaterial color="#FF0000" side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

// Trees for background
const Tree = ({ position }: { position: [number, number, number] }) => {
  return (
    <group position={position}>
      {/* Trunk */}
      <mesh position={[0, 1, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.3, 2, 8]} />
        <meshStandardMaterial color="#8B4513" />
      </mesh>
      {/* Foliage */}
      <mesh position={[0, 3, 0]} castShadow>
        <coneGeometry args={[1.5, 3, 8]} />
        <meshStandardMaterial color="#228B22" />
      </mesh>
      <mesh position={[0, 4, 0]} castShadow>
        <coneGeometry args={[1, 2, 8]} />
        <meshStandardMaterial color="#2E8B2E" />
      </mesh>
    </group>
  );
};

// Movable Avatar
const MovableAvatar = ({ userName = "Athlete" }: { userName?: string }) => {
  const groupRef  = useRef<THREE.Group>(null);
  const [pos, setPos]               = useState<[number, number, number]>([0, 0, 0]);
  const [rotation, setRotation]     = useState(0);
  const [isJumping, setIsJumping]   = useState(false);
  const [animation, setAnimation]   = useState<AvatarAnimation>("Standing");

  const velocityY = useRef(0);
  const positionY = useRef(0);
  const jumpPressed = useRef(false);

  const forward  = useKeyboardControls<Controls>(s => s.forward);
  const backward = useKeyboardControls<Controls>(s => s.backward);
  const left     = useKeyboardControls<Controls>(s => s.left);
  const right    = useKeyboardControls<Controls>(s => s.right);
  const jump     = useKeyboardControls<Controls>(s => s.jump);
  const sprint   = useKeyboardControls<Controls>(s => s.sprint);

  const baseSpeed = 0.08;
  const gravity   = 0.006;
  const jumpForce = 0.15;

  useEffect(() => {
    if (isJumping)                                    setAnimation("Jump Push Up");
    else if (forward || backward || left || right)    setAnimation("Standard Walk");
    else                                              setAnimation("Standing");
  }, [isJumping, forward, backward, left, right]);

  useFrame(() => {
    if (!groupRef.current) return;

    const speed = sprint ? baseSpeed * 2 : baseSpeed;
    let dx = 0, dz = 0;
    if (forward)  dz -= speed;
    if (backward) dz += speed;
    if (left)     dx -= speed;
    if (right)    dx += speed;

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

    const newX = Math.max(-28, Math.min(28, pos[0] + dx));
    const newZ = Math.max(-18, Math.min(18, pos[2] + dz));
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

const OutdoorFieldScene = (props: OutdoorFieldProps) => {
  return (
    <>
      <Sky sunPosition={[100, 20, 100]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[10, 20, 10]} intensity={1} castShadow />
      
      <GrassField />
      
      {/* Goals */}
      <GoalPost position={[-25, 0, 0]} />
      <GoalPost position={[25, 0, 0]} />
      
      {/* Corner flags */}
      <CornerFlag position={[-25, 0, -15]} />
      <CornerFlag position={[-25, 0, 15]} />
      <CornerFlag position={[25, 0, -15]} />
      <CornerFlag position={[25, 0, 15]} />
      
      {/* Soccer balls */}
      <SoccerBall position={[0, 0.22, 0]} />
      <SoccerBall position={[5, 0.22, -3]} />
      
      {/* Trees around the field */}
      {[-32, -28, 32, 28].map((x, i) =>
        [-18, -10, 0, 10, 18].map((z, j) => (
          <Tree key={`${i}-${j}`} position={[x + Math.random() * 2, 0, z + Math.random() * 2]} />
        ))
      )}
      
      <MovableAvatar userName={props.userName} />
      <OtherPlayers players={props.otherPlayers} />

      <OrbitControls
        enableZoom={true}
        maxPolarAngle={Math.PI / 2.2}
        minDistance={3}
        maxDistance={25}
        target={[0, 1, 0]}
      />
    </>
  );
};

interface OutdoorField3DProps {
  userName?: string;
  skinTone?: string;
  hairColor?: string;
  shirtColor?: string;
  pantsColor?: string;
  shoesColor?: string;
  bodyType?: string;
  otherPlayers?: OtherPlayer[];
}

const OutdoorField3D = (props: OutdoorField3DProps) => {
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
        <Canvas shadows camera={{ position: [15, 10, 15], fov: 50 }}>
          <OutdoorFieldScene {...props} />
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

export default OutdoorField3D;
