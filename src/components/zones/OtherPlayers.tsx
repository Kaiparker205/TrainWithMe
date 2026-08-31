"use client";

import { Suspense } from "react";
import { Billboard, Text } from "@react-three/drei";
import AvatarGLBInner from "@/components/avatar/AvatarGLBInner";

export interface OtherPlayer {
  userId: string;
  name: string;
  skin?: string;
}

interface OtherPlayersProps {
  players?: OtherPlayer[];
  radius?: number;
  center?: [number, number, number];
}

/** Static presence avatars for everyone else currently in the zone, arranged around the scene. */
export function OtherPlayers({ players = [], radius = 3, center = [0, 0, 0] }: OtherPlayersProps) {
  if (players.length === 0) return null;

  return (
    <>
      {players.map((p, i) => {
        const angle = (i / players.length) * Math.PI * 2;
        const x = center[0] + Math.cos(angle) * radius;
        const z = center[2] + Math.sin(angle) * radius;
        return (
          <group key={p.userId} position={[x, center[1], z]} rotation={[0, -angle + Math.PI / 2, 0]}>
            <Billboard position={[0, 1.85, 0]}>
              <Text
                fontSize={0.18}
                color="#7dd3fc"
                anchorX="center"
                anchorY="middle"
                outlineWidth={0.012}
                outlineColor="#000000"
              >
                {p.name}
              </Text>
            </Billboard>
            <Suspense fallback={null}>
              <AvatarGLBInner animation="Standing" skin={p.skin} />
            </Suspense>
          </group>
        );
      })}
    </>
  );
}

export default OtherPlayers;
