/// <reference types="@react-three/fiber" />
import React, { useRef, useState, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls, Environment, Text, Box, Sphere, Cylinder } from '@react-three/drei';

/* ── Agent Worker ─────────────────────────────────────────────── */
function AgentWorker({ position, color, name, role, status, onCoffee }: {
  position: [number, number, number];
  color: string;
  name: string;
  role: string;
  status: 'working' | 'coffee' | 'resting';
  onCoffee: () => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const phase = useRef(Math.random() * Math.PI * 2);
  const coffeeTimer = useRef(0);

  useFrame((_, delta) => {
    if (!groupRef.current) return;
    phase.current += delta * 2;

    const g = groupRef.current;

    if (status === 'working') {
      // subtle head bob + typing arm animation
      if (headRef.current) headRef.current.rotation.x = Math.sin(phase.current) * 0.05;
      if (leftArmRef.current) leftArmRef.current.rotation.x = -0.8 + Math.sin(phase.current * 3) * 0.15;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -0.8 + Math.sin(phase.current * 3 + 1) * 0.15;
      g.position.y = position[1] + Math.sin(phase.current * 0.5) * 0.02;
    } else if (status === 'coffee') {
      // walking to coffee machine
      coffeeTimer.current += delta;
      const t = Math.min(coffeeTimer.current / 2, 1);
      g.position.x = position[0] + (t < 0.5 ? t * 2 * 2 : (1 - t) * 2 * 2);
      g.position.z = position[2] - Math.sin(phase.current * 4) * 0.05;
      g.rotation.y = t < 0.5 ? 0 : Math.PI;
      if (leftArmRef.current) leftArmRef.current.rotation.x = Math.sin(phase.current * 4) * 0.5;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -Math.sin(phase.current * 4) * 0.5;
    } else if (status === 'resting') {
      g.position.y = position[1] - 0.1;
      if (headRef.current) headRef.current.rotation.x = 0.3;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Body */}
      <mesh position={[0, 0.6, 0]} castShadow>
        <capsuleGeometry args={[0.25, 0.5, 8, 16]} />
        <meshStandardMaterial color={color} />
      </mesh>
      {/* Head */}
      <mesh ref={headRef} position={[0, 1.15, 0]} castShadow>
        <sphereGeometry args={[0.2, 16, 16]} />
        <meshStandardMaterial color="#f5d0a9" />
      </mesh>
      {/* Eyes */}
      <mesh position={[-0.07, 1.18, 0.18]}>
        <sphereGeometry args={[0.03, 8, 8]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0.07, 1.18, 0.18]}>
        <sphereGeometry args={[0.03, 8, 8]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      {/* Left arm */}
      <group ref={leftArmRef} position={[-0.3, 0.7, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <capsuleGeometry args={[0.06, 0.3, 6, 12]} />
          <meshStandardMaterial color={color} />
        </mesh>
      </group>
      {/* Right arm */}
      <group ref={rightArmRef} position={[0.3, 0.7, 0]}>
        <mesh position={[0, -0.2, 0]} castShadow>
          <capsuleGeometry args={[0.06, 0.3, 6, 12]} />
          <meshStandardMaterial color={color} />
        </mesh>
      </group>
      {/* Legs */}
      <mesh position={[-0.1, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.35, 8]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      <mesh position={[0.1, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.35, 8]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      {/* Name tag */}
      <Text position={[0, 1.55, 0]} fontSize={0.12} color="#fff" anchorX="center" anchorY="middle" outlineWidth={0.01} outlineColor="#000">
        {name}
      </Text>
      <Text position={[0, 1.42, 0]} fontSize={0.08} color="#aaa" anchorX="center" anchorY="middle">
        {role}
      </Text>
    </group>
  );
}

/* ── Desk ─────────────────────────────────────────────────────── */
function Desk({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.6, 0.08, 0.8]} />
        <meshStandardMaterial color="#5a4a3a" />
      </mesh>
      {/* Monitor */}
      <mesh position={[0, 0.75, -0.25]} castShadow>
        <boxGeometry args={[0.8, 0.5, 0.05]} />
        <meshStandardMaterial color="#111" emissive="#334" emissiveIntensity={0.5} />
      </mesh>
      {/* Monitor stand */}
      <mesh position={[0, 0.55, -0.25]}>
        <cylinderGeometry args={[0.03, 0.03, 0.15, 8]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      {/* Chair */}
      <mesh position={[0, 0.25, 0.5]} castShadow>
        <boxGeometry args={[0.4, 0.05, 0.4]} />
        <meshStandardMaterial color={color} />
      </mesh>
      <mesh position={[0, 0.45, 0.7]} castShadow>
        <boxGeometry args={[0.4, 0.35, 0.05]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}

/* ── Coffee Machine ───────────────────────────────────────────── */
function CoffeeMachine({ position }: { position: [number, number, number] }) {
  const steamRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (steamRef.current) {
      steamRef.current.position.y = 1.2 + Math.sin(Date.now() * 0.003) * 0.15;
      steamRef.current.scale.setScalar(0.8 + Math.sin(Date.now() * 0.002) * 0.2);
    }
  });
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <boxGeometry args={[0.4, 0.8, 0.3]} />
        <meshStandardMaterial color="#c0c0c0" metalness={0.8} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.15, 8]} />
        <meshStandardMaterial color="#333" />
      </mesh>
      <mesh ref={steamRef} position={[0, 1.2, 0]}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshStandardMaterial color="#fff" transparent opacity={0.4} />
      </mesh>
      <Text position={[0, 1.15, 0.2]} fontSize={0.08} color="#333" anchorX="center">
        ☕ COFFEE
      </Text>
    </group>
  );
}

/* ── CEO Desk (center, elevated) ──────────────────────────────── */
function CEODesk({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.5, 0.1, 1.2]} />
        <meshStandardMaterial color="#2a2a2a" metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.9, -0.3]} castShadow>
        <boxGeometry args={[1.2, 0.7, 0.05]} />
        <meshStandardMaterial color="#111" emissive="#2233ff" emissiveIntensity={0.3} />
      </mesh>
      {/* CEO chair */}
      <mesh position={[0, 0.35, 0.7]} castShadow>
        <boxGeometry args={[0.6, 0.1, 0.6]} />
        <meshStandardMaterial color="#8b0000" />
      </mesh>
      <mesh position={[0, 0.65, 0.9]} castShadow>
        <boxGeometry args={[0.6, 0.5, 0.08]} />
        <meshStandardMaterial color="#8b0000" />
      </mesh>
      <Text position={[0, 1.8, 0]} fontSize={0.15} color="#ffd700" anchorX="center" outlineWidth={0.02} outlineColor="#000">
        👑 CEO
      </Text>
    </group>
  );
}

/* ── Office Floor ─────────────────────────────────────────────── */
function OfficeFloor({ width = 20, depth = 16 }: { width?: number; depth?: number }) {
  return (
    <group>
      {/* Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color="#1a1a2e" roughness={0.8} />
      </mesh>
      {/* Grid lines */}
      {Array.from({ length: Math.floor(width / 2) + 1 }).map((_, i) => (
        <mesh key={`gx${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[-width / 2 + i * 2, 0.01, 0]}>
          <planeGeometry args={[0.02, depth]} />
          <meshStandardMaterial color="#333" transparent opacity={0.3} />
        </mesh>
      ))}
      {Array.from({ length: Math.floor(depth / 2) + 1 }).map((_, i) => (
        <mesh key={`gz${i}`} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -depth / 2 + i * 2]}>
          <planeGeometry args={[width, 0.02]} />
          <meshStandardMaterial color="#333" transparent opacity={0.3} />
        </mesh>
      ))}
      {/* Walls */}
      <mesh position={[0, 2, -depth / 2]} receiveShadow>
        <boxGeometry args={[width, 4, 0.2]} />
        <meshStandardMaterial color="#16213e" />
      </mesh>
      <mesh position={[-width / 2, 2, 0]} receiveShadow>
        <boxGeometry args={[0.2, 4, depth]} />
        <meshStandardMaterial color="#16213e" />
      </mesh>
      <mesh position={[width / 2, 2, 0]} receiveShadow>
        <boxGeometry args={[0.2, 4, depth]} />
        <meshStandardMaterial color="#16213e" />
      </mesh>
      {/* Ceiling (transparent for top-down view) */}
      <mesh position={[0, 4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width, depth]} />
        <meshStandardMaterial color="#0f0f23" transparent opacity={0.15} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/* ── Main 3D Scene ────────────────────────────────────────────── */
const AGENT_COLORS = ['#4f8ef7', '#f7a04f', '#4ff7a0', '#f74f8e', '#a04ff7', '#f7f44f', '#4ff7f4', '#f44ff7'];
const AGENT_NAMES = ['Maya', 'Leo', 'Zoe', 'Rex', 'Ivy', 'Max', 'Nia', 'Sam'];
const AGENT_ROLES = ['Backend', 'Frontend', 'DevOps', 'QA', 'Product', 'Security', 'Data', 'Mobile'];

interface AgentData {
  id: string;
  name: string;
  role: string;
  color: string;
  status: 'working' | 'coffee' | 'resting';
}

export function Office3DScene({ agentCount = 4, onAgentClick }: { agentCount?: number; onAgentClick?: (id: string) => void }) {
  const [agents, setAgents] = useState<AgentData[]>(() =>
    Array.from({ length: agentCount }, (_, i) => ({
      id: `agent-${i}`,
      name: AGENT_NAMES[i % AGENT_NAMES.length],
      role: AGENT_ROLES[i % AGENT_ROLES.length],
      color: AGENT_COLORS[i % AGENT_COLORS.length],
      status: 'working' as const,
    }))
  );

  // Sync agent count
  React.useEffect(() => {
    setAgents(prev => {
      if (agentCount > prev.length) {
        const newAgents = [...prev];
        for (let i = prev.length; i < agentCount; i++) {
          newAgents.push({
            id: `agent-${i}`,
            name: AGENT_NAMES[i % AGENT_NAMES.length],
            role: AGENT_ROLES[i % AGENT_ROLES.length],
            color: AGENT_COLORS[i % AGENT_COLORS.length],
            status: 'working',
          });
        }
        return newAgents;
      } else if (agentCount < prev.length) {
        return prev.slice(0, agentCount);
      }
      return prev;
    });
  }, [agentCount]);

  // Random coffee breaks
  React.useEffect(() => {
    const interval = setInterval(() => {
      setAgents(prev => prev.map(a => {
        if (Math.random() < 0.15) {
          const statuses: Array<'working' | 'coffee' | 'resting'> = ['working', 'coffee', 'resting'];
          return { ...a, status: statuses[Math.floor(Math.random() * 3)] };
        }
        return a;
      }));
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  // Desk positions in a grid
  const deskPositions = useMemo(() => {
    const positions: [number, number, number][] = [];
    const cols = Math.ceil(Math.sqrt(agents.length));
    const spacing = 3;
    const startX = -((cols - 1) * spacing) / 2;
    const startZ = -2;
    agents.forEach((_, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      positions.push([startX + col * spacing, 0, startZ + row * spacing]);
    });
    return positions;
  }, [agents.length]);

  return (
    <Canvas shadows camera={{ position: [0, 12, 14], fov: 50 }} style={{ width: '100%', height: '100%' }}>
      <ambientLight intensity={0.4} />
      <directionalLight position={[10, 15, 10]} intensity={1} castShadow shadow-mapSize={[2048, 2048]} />
      <pointLight position={[0, 8, 0]} intensity={0.5} color="#4f8ef7" />
      <Environment preset="night" />

      <OfficeFloor width={22} depth={18} />

      {/* CEO area (center back) */}
      <CEODesk position={[0, 0, -7]} />

      {/* Coffee machine (right side) */}
      <CoffeeMachine position={[9, 0, 5]} />

      {/* Desks + Agents */}
      {agents.map((agent, i) => (
        <group key={agent.id}>
          <Desk position={deskPositions[i]} color={agent.color} />
          <AgentWorker
            position={[deskPositions[i][0], 0, deskPositions[i][2] + 0.6]}
            color={agent.color}
            name={agent.name}
            role={agent.role}
            status={agent.status}
            onCoffee={() => {}}
          />
        </group>
      ))}

      <OrbitControls enablePan={false} minDistance={8} maxDistance={30} maxPolarAngle={Math.PI / 2.2} />
    </Canvas>
  );
}

export default Office3DScene;
