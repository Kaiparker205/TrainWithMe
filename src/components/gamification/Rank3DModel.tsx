import { useRef, Suspense } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, Environment, MeshTransmissionMaterial, Float, Text3D, Center } from "@react-three/drei";
import * as THREE from "three";

interface RankModelProps {
  rank: string;
  size?: "sm" | "md" | "lg";
}

const rankConfigs: Record<string, { color: string; emissive: string; metalness: number; roughness: number }> = {
  Bronze: { color: "#CD7F32", emissive: "#8B5A2B", metalness: 0.7, roughness: 0.3 },
  Silver: { color: "#C0C0C0", emissive: "#A8A8A8", metalness: 0.9, roughness: 0.2 },
  Gold: { color: "#FFD700", emissive: "#DAA520", metalness: 0.95, roughness: 0.15 },
  Platinum: { color: "#E5E4E2", emissive: "#87CEEB", metalness: 0.98, roughness: 0.1 },
  Diamond: { color: "#B9F2FF", emissive: "#00CED1", metalness: 1, roughness: 0.05 },
  Champion: { color: "#FF4500", emissive: "#FFD700", metalness: 0.95, roughness: 0.1 },
};

function Trophy({ rank }: { rank: string }) {
  const groupRef = useRef<THREE.Group>(null);
  const config = rankConfigs[rank] || rankConfigs.Bronze;

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
    }
  });

  return (
    <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
      <group ref={groupRef}>
        {/* Trophy base */}
        <mesh position={[0, -0.8, 0]}>
          <cylinderGeometry args={[0.4, 0.5, 0.2, 32]} />
          <meshStandardMaterial 
            color={config.color}
            metalness={config.metalness}
            roughness={config.roughness}
          />
        </mesh>
        
        {/* Trophy stem */}
        <mesh position={[0, -0.4, 0]}>
          <cylinderGeometry args={[0.1, 0.15, 0.6, 16]} />
          <meshStandardMaterial 
            color={config.color}
            metalness={config.metalness}
            roughness={config.roughness}
          />
        </mesh>
        
        {/* Trophy cup */}
        <mesh position={[0, 0.2, 0]}>
          <cylinderGeometry args={[0.45, 0.25, 0.8, 32, 1, true]} />
          <meshStandardMaterial 
            color={config.color}
            metalness={config.metalness}
            roughness={config.roughness}
            side={THREE.DoubleSide}
          />
        </mesh>
        
        {/* Trophy inner glow */}
        <mesh position={[0, 0.25, 0]}>
          <sphereGeometry args={[0.25, 32, 32]} />
          <meshStandardMaterial 
            color={config.emissive}
            emissive={config.emissive}
            emissiveIntensity={rank === "Champion" ? 2 : rank === "Diamond" ? 1.5 : 0.5}
            transparent
            opacity={0.8}
          />
        </mesh>
        
        {/* Handles */}
        <mesh position={[-0.55, 0.2, 0]} rotation={[0, 0, Math.PI / 4]}>
          <torusGeometry args={[0.15, 0.04, 16, 32, Math.PI]} />
          <meshStandardMaterial 
            color={config.color}
            metalness={config.metalness}
            roughness={config.roughness}
          />
        </mesh>
        <mesh position={[0.55, 0.2, 0]} rotation={[0, 0, -Math.PI / 4]}>
          <torusGeometry args={[0.15, 0.04, 16, 32, Math.PI]} />
          <meshStandardMaterial 
            color={config.color}
            metalness={config.metalness}
            roughness={config.roughness}
          />
        </mesh>

        {/* Star for Champion */}
        {rank === "Champion" && (
          <mesh position={[0, 0.7, 0]}>
            <octahedronGeometry args={[0.15, 0]} />
            <meshStandardMaterial 
              color="#FFD700"
              emissive="#FF6600"
              emissiveIntensity={3}
              metalness={1}
              roughness={0}
            />
          </mesh>
        )}
        
        {/* Diamond crystals for Diamond rank */}
        {rank === "Diamond" && (
          <>
            <mesh position={[0.3, 0.5, 0]} rotation={[0.3, 0.5, 0]}>
              <octahedronGeometry args={[0.08, 0]} />
              <meshStandardMaterial 
                color="#B9F2FF"
                emissive="#00CED1"
                emissiveIntensity={2}
                transparent
                opacity={0.9}
              />
            </mesh>
            <mesh position={[-0.3, 0.5, 0]} rotation={[-0.3, 0.5, 0]}>
              <octahedronGeometry args={[0.08, 0]} />
              <meshStandardMaterial 
                color="#B9F2FF"
                emissive="#00CED1"
                emissiveIntensity={2}
                transparent
                opacity={0.9}
              />
            </mesh>
          </>
        )}
      </group>
    </Float>
  );
}

function Medal({ rank }: { rank: string }) {
  const meshRef = useRef<THREE.Group>(null);
  const config = rankConfigs[rank] || rankConfigs.Bronze;

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y = state.clock.elapsedTime * 0.3;
    }
  });

  return (
    <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.3}>
      <group ref={meshRef}>
        {/* Medal disc */}
        <mesh>
          <cylinderGeometry args={[0.5, 0.5, 0.08, 64]} />
          <meshStandardMaterial 
            color={config.color}
            metalness={config.metalness}
            roughness={config.roughness}
          />
        </mesh>
        
        {/* Medal rim */}
        <mesh>
          <torusGeometry args={[0.5, 0.04, 16, 64]} />
          <meshStandardMaterial 
            color={config.color}
            metalness={config.metalness + 0.05}
            roughness={config.roughness - 0.05}
          />
        </mesh>
        
        {/* Center emblem */}
        <mesh position={[0, 0.045, 0]}>
          <cylinderGeometry args={[0.25, 0.25, 0.02, 32]} />
          <meshStandardMaterial 
            color={config.emissive}
            emissive={config.emissive}
            emissiveIntensity={0.5}
            metalness={1}
            roughness={0.1}
          />
        </mesh>
        
        {/* Star shape */}
        <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <coneGeometry args={[0.15, 0.2, 5]} />
          <meshStandardMaterial 
            color={config.color}
            metalness={config.metalness}
            roughness={config.roughness}
          />
        </mesh>
        
        {/* Ribbon attachment */}
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 0.1, 16]} />
          <meshStandardMaterial 
            color={config.color}
            metalness={config.metalness}
            roughness={config.roughness}
          />
        </mesh>
        
        {/* Ribbon */}
        <mesh position={[0, 0.85, -0.02]} rotation={[0.1, 0, 0]}>
          <boxGeometry args={[0.25, 0.4, 0.02]} />
          <meshStandardMaterial 
            color={rank === "Champion" ? "#FF4500" : rank === "Diamond" ? "#00CED1" : "#8B0000"}
            metalness={0.1}
            roughness={0.8}
          />
        </mesh>
      </group>
    </Float>
  );
}

const Rank3DModel = ({ rank, size = "md" }: RankModelProps) => {
  const sizeMap = {
    sm: { width: 100, height: 100 },
    md: { width: 150, height: 150 },
    lg: { width: 250, height: 250 },
  };

  const { width, height } = sizeMap[size];
  const isHighRank = ["Diamond", "Champion", "Platinum"].includes(rank);

  return (
    <div style={{ width, height }}>
      <Canvas
        camera={{ position: [0, 0, 3], fov: 45 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <Suspense fallback={null}>
          <ambientLight intensity={0.4} />
          <directionalLight position={[5, 5, 5]} intensity={1} castShadow />
          <directionalLight position={[-5, 3, -5]} intensity={0.3} color="#87CEEB" />
          <pointLight position={[0, 2, 0]} intensity={0.5} color={rankConfigs[rank]?.emissive || "#FFD700"} />
          
          {isHighRank ? <Trophy rank={rank} /> : <Medal rank={rank} />}
          
          <Environment preset="city" />
        </Suspense>
        <OrbitControls 
          enableZoom={false} 
          enablePan={false}
          autoRotate
          autoRotateSpeed={1}
        />
      </Canvas>
    </div>
  );
};

export default Rank3DModel;
