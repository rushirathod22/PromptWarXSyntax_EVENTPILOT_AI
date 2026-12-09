import React, { useRef, useMemo, useState, useEffect, Component } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  Float,
  OrbitControls,
  ContactShadows,
  Html,
  RoundedBox,
  Environment,
} from '@react-three/drei';
import * as THREE from 'three';
import type { AgentCardStatus, WorkflowStage } from '../../types';

export interface EventPilotUniverseProps {
  stage: WorkflowStage;
  mastermindStatus: AgentCardStatus;
  workhorseStatus: AgentCardStatus;
  auditorStatus: AgentCardStatus;
  mastermindTask?: string;
  workhorseTask?: string;
  auditorTask?: string;
  isValidated: boolean;
  lastRevisionTarget?: 'mastermind' | 'workhorse' | null;
}

class WebGLErrorBoundary extends Component<
  { fallback: React.ReactNode; children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

const POS_MASTERMIND = new THREE.Vector3(0, 1.95, -2.55);
const POS_WORKHORSE = new THREE.Vector3(-2.9, 1.2, 0.7);
const POS_AUDITOR = new THREE.Vector3(2.9, 1.2, 0.7);
const POS_VENUE = new THREE.Vector3(0, 0.25, 0);

// Create smooth 5-point star shape for the stage centerpiece
function createStarShape(outerR = 0.22, innerR = 0.1, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

// Create smooth shield shape for Devil's Advocate
function createShieldShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 0.12);
  s.lineTo(0.1, 0.08);
  s.quadraticCurveTo(0.1, -0.06, 0, -0.13);
  s.quadraticCurveTo(-0.1, -0.06, -0.1, 0.08);
  s.closePath();
  return s;
}

function TravelingParticle({
  from,
  to,
  color,
  active,
  speed = 0.8,
  offset = 0,
}: {
  from: THREE.Vector3;
  to: THREE.Vector3;
  color: string;
  active: boolean;
  speed?: number;
  offset?: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (!meshRef.current || !active) return;
    const t = (clock.getElapsedTime() * speed + offset) % 1;
    const pos = new THREE.Vector3().lerpVectors(from, to, t);
    pos.y += Math.sin(t * Math.PI) * 0.7;
    meshRef.current.position.copy(pos);
  });

  if (!active) return null;

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[0.08, 16, 16]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} />
    </mesh>
  );
}

function ConnectionArc({
  from,
  to,
  color,
  active,
}: {
  from: THREE.Vector3;
  to: THREE.Vector3;
  color: string;
  active: boolean;
}) {
  const tubeGeo = useMemo(() => {
    const mid = new THREE.Vector3().addVectors(from, to).multiplyScalar(0.5);
    mid.y += 0.7;
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    return new THREE.TubeGeometry(curve, 28, active ? 0.024 : 0.012, 10, false);
  }, [from, to, active]);

  return (
    <mesh geometry={tubeGeo}>
      <meshStandardMaterial
        color={active ? color : '#CBD5E1'}
        emissive={active ? color : '#000000'}
        emissiveIntensity={active ? 0.55 : 0}
        transparent
        opacity={active ? 0.92 : 0.38}
      />
    </mesh>
  );
}

function SmoothChair({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <RoundedBox args={[0.14, 0.032, 0.14]} radius={0.014} smoothness={4} castShadow position={[0, 0.06, 0]}>
        <meshPhysicalMaterial color="#FFFFFF" roughness={0.2} clearcoat={0.8} />
      </RoundedBox>
      <RoundedBox args={[0.14, 0.13, 0.028]} radius={0.012} smoothness={4} castShadow position={[0, 0.13, 0.055]}>
        <meshPhysicalMaterial color="#E0F2FE" roughness={0.25} clearcoat={0.7} />
      </RoundedBox>
    </group>
  );
}

function DrapedBanquetTable({ position }: { position: [number, number, number] }) {
  const drapeGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0, 0.22),
      new THREE.Vector2(0.24, 0.22),
      new THREE.Vector2(0.25, 0.14),
      new THREE.Vector2(0.29, 0.02),
      new THREE.Vector2(0.27, 0),
      new THREE.Vector2(0, 0),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  return (
    <group position={position}>
      <mesh geometry={drapeGeo} castShadow receiveShadow>
        <meshPhysicalMaterial color="#FFFFFF" roughness={0.32} clearcoat={0.5} />
      </mesh>
      {/* Floral Vase & Blooms */}
      <mesh position={[0, 0.25, 0]}>
        <sphereGeometry args={[0.075, 16, 16]} />
        <meshStandardMaterial color="#0EA5E9" emissive="#0284C7" emissiveIntensity={0.22} roughness={0.4} />
      </mesh>
      <mesh position={[0.04, 0.27, 0.03]}>
        <sphereGeometry args={[0.045, 12, 12]} />
        <meshStandardMaterial color="#EEF2FF" roughness={0.4} />
      </mesh>
      {[0, 1.57, 3.14, 4.71].map((angle, i) => (
        <RoundedBox
          key={i}
          args={[0.1, 0.12, 0.1]}
          radius={0.025}
          smoothness={3}
          castShadow
          position={[Math.cos(angle) * 0.34, 0.07, Math.sin(angle) * 0.34]}
        >
          <meshPhysicalMaterial color="#EEF2FF" roughness={0.25} clearcoat={0.6} />
        </RoundedBox>
      ))}
    </group>
  );
}

function BlossomTree({
  position,
  leafColor = '#7DD3FC',
}: {
  position: [number, number, number];
  leafColor?: string;
}) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.028, 0.045, 0.32, 12]} />
        <meshStandardMaterial color="#8C6D62" roughness={0.75} />
      </mesh>
      <mesh castShadow position={[0, 0.39, 0]}>
        <sphereGeometry args={[0.2, 18, 18]} />
        <meshStandardMaterial color={leafColor} roughness={0.55} />
      </mesh>
      <mesh castShadow position={[0.1, 0.32, 0.06]}>
        <sphereGeometry args={[0.13, 14, 14]} />
        <meshStandardMaterial color={leafColor} roughness={0.55} />
      </mesh>
      <mesh castShadow position={[-0.09, 0.33, -0.05]}>
        <sphereGeometry args={[0.12, 14, 14]} />
        <meshStandardMaterial color={leafColor} roughness={0.55} />
      </mesh>
    </group>
  );
}

function DetailedEventVenue({
  isAuditing,
  isValidated,
}: {
  isAuditing: boolean;
  isValidated: boolean;
}) {
  const scanRingRef = useRef<THREE.Mesh>(null);
  const starRef = useRef<THREE.Mesh>(null);

  const starGeo = useMemo(() => {
    const shape = createStarShape(0.22, 0.095, 5);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    geo.center();
    return geo;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (scanRingRef.current && isAuditing) {
      scanRingRef.current.position.y = 0.3 + (Math.sin(t * 2.2) + 1) * 0.45;
      scanRingRef.current.rotation.z = t * 0.9;
    }
    if (starRef.current) {
      starRef.current.rotation.z = Math.sin(t * 1.2) * 0.08;
    }
  });

  const chairPositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let row = 0; row < 4; row++) {
      for (const side of [-1, 1]) {
        for (let col = 1; col <= 3; col++) {
          arr.push([side * (0.28 + col * 0.22), 0.1, -0.05 + row * 0.26]);
        }
      }
    }
    return arr;
  }, []);

  return (
    <group position={[0, 0, 0]}>
      {/* Glossy 3-Tiered Circular Pedestal */}
      <mesh receiveShadow position={[0, -0.18, 0]}>
        <cylinderGeometry args={[2.55, 2.65, 0.14, 72]} />
        <meshPhysicalMaterial color="#FFFFFF" roughness={0.18} clearcoat={0.95} clearcoatRoughness={0.1} />
      </mesh>
      <mesh position={[0, -0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.42, 2.55, 72]} />
        <meshStandardMaterial color="#BAE6FD" emissive="#0EA5E9" emissiveIntensity={0.35} />
      </mesh>

      <mesh receiveShadow position={[0, -0.05, 0]}>
        <cylinderGeometry args={[2.3, 2.38, 0.14, 72]} />
        <meshPhysicalMaterial color="#F6FAFF" roughness={0.2} clearcoat={0.9} />
      </mesh>
      <mesh receiveShadow position={[0, 0.06, 0]}>
        <cylinderGeometry args={[2.08, 2.14, 0.1, 72]} />
        <meshPhysicalMaterial color="#FFFFFF" roughness={0.22} clearcoat={0.85} />
      </mesh>

      {/* Rounded Grand Stage */}
      <RoundedBox args={[1.95, 0.16, 0.88]} radius={0.05} smoothness={4} castShadow receiveShadow position={[0, 0.18, -0.92]}>
        <meshPhysicalMaterial color="#EFF6FF" roughness={0.22} clearcoat={0.8} />
      </RoundedBox>
      <RoundedBox args={[1.68, 0.06, 0.24]} radius={0.025} smoothness={4} castShadow receiveShadow position={[0, 0.11, -0.45]}>
        <meshPhysicalMaterial color="#E0F2FE" roughness={0.22} clearcoat={0.8} />
      </RoundedBox>

      {/* Stage Backdrop Arch */}
      <mesh castShadow position={[0, 0.72, -1.25]}>
        <torusGeometry args={[0.74, 0.075, 20, 48, Math.PI]} />
        <meshPhysicalMaterial color="#0284C7" emissive="#0EA5E9" emissiveIntensity={0.28} roughness={0.18} clearcoat={0.9} />
      </mesh>
      <mesh castShadow position={[0, 0.68, -1.18]}>
        <torusGeometry args={[0.56, 0.05, 16, 40, Math.PI]} />
        <meshPhysicalMaterial color="#6366F1" emissive="#6366F1" emissiveIntensity={0.28} roughness={0.18} clearcoat={0.9} />
      </mesh>

      {/* Overhead Lighting Truss */}
      <RoundedBox args={[2.1, 0.05, 0.05]} radius={0.015} position={[0, 1.32, -1.05]}>
        <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.25} />
      </RoundedBox>
      {[-0.95, 0.95].map((x, idx) => (
        <mesh key={idx} position={[x, 0.72, -1.05]}>
          <cylinderGeometry args={[0.03, 0.03, 1.2, 12]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.25} />
        </mesh>
      ))}
      {[-0.6, -0.2, 0.2, 0.6].map((x, idx) => (
        <mesh key={idx} position={[x, 1.25, -1.02]}>
          <sphereGeometry args={[0.05, 16, 16]} />
          <meshStandardMaterial color="#FFF5DF" emissive="#F5B971" emissiveIntensity={1.3} />
        </mesh>
      ))}

      {/* Real 5-Pointed Glowing Star */}
      <mesh ref={starRef} geometry={starGeo} position={[0, 0.66, -1.14]}>
        <meshStandardMaterial color="#FFFFFF" emissive="#0EA5E9" emissiveIntensity={1.1} roughness={0.15} />
      </mesh>

      {/* Speaker Stacks */}
      {[-0.82, 0.82].map((x, idx) => (
        <RoundedBox key={idx} args={[0.18, 0.34, 0.18]} radius={0.03} smoothness={4} castShadow position={[x, 0.38, -0.78]}>
          <meshPhysicalMaterial color="#0F172A" roughness={0.25} clearcoat={0.6} />
        </RoundedBox>
      ))}

      {/* Pink Carpet Aisle */}
      <RoundedBox args={[0.38, 0.018, 1.65]} radius={0.008} receiveShadow position={[0, 0.115, 0.45]}>
        <meshStandardMaterial color="#0EA5E9" roughness={0.45} />
      </RoundedBox>

      {/* Smooth Chairs */}
      {chairPositions.map((pos, idx) => (
        <SmoothChair key={idx} position={pos} />
      ))}

      {/* Draped Banquet Tables */}
      <DrapedBanquetTable position={[-1.42, 0.1, 0.55]} />
      <DrapedBanquetTable position={[1.42, 0.1, 0.55]} />

      {/* Side Decorative Floral Arches */}
      {[-1.55, 1.55].map((x, idx) => (
        <mesh key={idx} position={[x, 0.36, -0.15]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.32, 0.035, 14, 28, Math.PI]} />
          <meshPhysicalMaterial color="#0284C7" emissive="#E0F2FE" emissiveIntensity={0.3} clearcoat={0.8} />
        </mesh>
      ))}

      {/* Blossom Trees */}
      <BlossomTree position={[-1.38, 0.1, -0.65]} leafColor="#7DD3FC" />
      <BlossomTree position={[1.38, 0.1, -0.65]} leafColor="#C7D2FE" />
      <BlossomTree position={[-1.68, 0.1, 0.05]} leafColor="#BCE3C5" />
      <BlossomTree position={[1.68, 0.1, 0.05]} leafColor="#BCE3C5" />

      {/* Auditing Scanning Ring */}
      {isAuditing && (
        <mesh ref={scanRingRef} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.18, 0.03, 16, 72]} />
          <meshStandardMaterial color="#E89B6D" emissive="#AD761D" emissiveIntensity={1.2} />
        </mesh>
      )}

      {/* Final Validation Emerald Ring */}
      {isValidated && (
        <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.35, 0.04, 16, 72]} />
          <meshStandardMaterial color="#218653" emissive="#218653" emissiveIntensity={0.95} />
        </mesh>
      )}

      {/* Front EventPilot AI Plaque */}
      <Html position={[0, -0.02, 2.48]} center distanceFactor={8}>
        <div className="pointer-events-none whitespace-nowrap rounded-2xl border border-[#E2E8F0] bg-white/95 px-4 py-1.5 text-center shadow-md">
          <div className="text-xs font-extrabold tracking-tight text-[#0F172A]">
            EventPilot <span className="text-[#0284C7]">AI</span>
          </div>
          <div className="text-[9px] font-medium text-[#475569]">
            Three Agents. One Verified Event Plan.
          </div>
        </div>
      </Html>
    </group>
  );
}

function SculptedAgentCompanion({
  position,
  name,
  role,
  statusText,
  accentColor,
  tintColor,
  active,
  validated,
  variant,
  onHover,
}: {
  position: THREE.Vector3;
  name: string;
  role: string;
  statusText: string;
  accentColor: string;
  tintColor: string;
  active: boolean;
  validated: boolean;
  variant: 'mastermind' | 'workhorse' | 'auditor';
  onHover: (name: string | null) => void;
}) {
  const bodyRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  // Smooth LatheGeometry rounded torso (vinyl-toy silhouette)
  const torsoGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0, -0.34),
      new THREE.Vector2(0.14, -0.34),
      new THREE.Vector2(0.24, -0.22),
      new THREE.Vector2(0.26, -0.05),
      new THREE.Vector2(0.18, 0.04),
      new THREE.Vector2(0, 0.04),
    ];
    return new THREE.LatheGeometry(pts, 32);
  }, []);

  const shieldGeo = useMemo(() => {
    const geo = new THREE.ExtrudeGeometry(createShieldShape(), {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.01,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (bodyRef.current) {
      bodyRef.current.rotation.y = Math.sin(t * 0.7) * 0.22;
      const targetScale = hovered ? 1.09 : active ? 1.06 : 1;
      bodyRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * (active ? 1.5 : 0.45);
    }
  });

  const glow = active || validated ? 0.6 : hovered ? 0.35 : 0.18;

  return (
    <Float speed={active ? 2.6 : 1.5} rotationIntensity={0.1} floatIntensity={0.28}>
      <group
        position={position}
        onPointerOver={() => {
          setHovered(true);
          onHover(name);
        }}
        onPointerOut={() => {
          setHovered(false);
          onHover(null);
        }}
      >
        <group ref={bodyRef}>
          {/* Sculpted Glossy White Torso */}
          <mesh geometry={torsoGeo} castShadow>
            <meshPhysicalMaterial color="#FFFFFF" roughness={0.16} clearcoat={1} clearcoatRoughness={0.1} />
          </mesh>

          {/* Smooth Capsule Arms */}
          {[-0.28, 0.28].map((x, idx) => (
            <mesh
              key={idx}
              castShadow
              position={[x, -0.14, 0.05]}
              rotation={[0.3, 0, idx === 0 ? 0.35 : -0.35]}
            >
              <capsuleGeometry args={[0.055, 0.14, 8, 16]} />
              <meshPhysicalMaterial color="#FFFFFF" roughness={0.16} clearcoat={1} />
            </mesh>
          ))}

          {/* Sculpted White Rounded Head */}
          <mesh castShadow position={[0, 0.24, 0]}>
            <sphereGeometry args={[0.31, 32, 32]} />
            <meshPhysicalMaterial color="#FFFFFF" roughness={0.15} clearcoat={1} clearcoatRoughness={0.08} />
          </mesh>

          {/* Rounded Glossy Dark Visor */}
          <RoundedBox args={[0.38, 0.22, 0.15]} radius={0.075} smoothness={5} position={[0, 0.24, 0.21]}>
            <meshPhysicalMaterial color="#0F172A" roughness={0.1} metalness={0.25} clearcoat={1} />
          </RoundedBox>

          {/* Happy Glowing Eyes */}
          {[-0.085, 0.085].map((x, idx) => (
            <mesh key={idx} position={[x, 0.25, 0.29]}>
              <sphereGeometry args={[0.032, 16, 16]} />
              <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.7} />
            </mesh>
          ))}

          {/* Colored Earpieces */}
          {[-0.31, 0.31].map((x, idx) => (
            <mesh key={idx} position={[x, 0.24, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.09, 0.09, 0.065, 24]} />
              <meshPhysicalMaterial color={accentColor} emissive={accentColor} emissiveIntensity={glow} clearcoat={0.8} />
            </mesh>
          ))}

          {/* Agent-Specific Sculpted Accessories */}
          {variant === 'mastermind' && (
            <>
              <mesh position={[0, 0.58, 0]}>
                <coneGeometry args={[0.11, 0.15, 5]} />
                <meshPhysicalMaterial color="#6366F1" emissive="#6366F1" emissiveIntensity={0.45} clearcoat={0.9} />
              </mesh>
              <RoundedBox args={[0.3, 0.22, 0.028]} radius={0.02} position={[0.42, 0.04, 0.2]} rotation={[0, -0.32, 0]}>
                <meshPhysicalMaterial color={tintColor} emissive={accentColor} emissiveIntensity={0.35} transparent opacity={0.88} clearcoat={1} />
              </RoundedBox>
            </>
          )}

          {variant === 'workhorse' && (
            <>
              <mesh position={[0, -0.14, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.075, 0.025, 10, 20]} />
                <meshPhysicalMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.55} clearcoat={0.8} />
              </mesh>
              <RoundedBox args={[0.3, 0.22, 0.028]} radius={0.02} position={[0.42, 0.04, 0.2]} rotation={[0, -0.32, 0]}>
                <meshPhysicalMaterial color={tintColor} emissive={accentColor} emissiveIntensity={0.35} transparent opacity={0.88} clearcoat={1} />
              </RoundedBox>
            </>
          )}

          {variant === 'auditor' && (
            <>
              <mesh geometry={shieldGeo} position={[0, -0.14, 0.25]}>
                <meshPhysicalMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.55} clearcoat={0.8} />
              </mesh>
              <group position={[-0.4, 0.1, 0.2]} rotation={[0, 0.3, 0.3]}>
                <mesh>
                  <torusGeometry args={[0.1, 0.022, 14, 28]} />
                  <meshPhysicalMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.6} clearcoat={0.9} />
                </mesh>
                <mesh position={[0, -0.16, 0]}>
                  <capsuleGeometry args={[0.018, 0.13, 6, 12]} />
                  <meshStandardMaterial color="#475569" roughness={0.3} />
                </mesh>
              </group>
            </>
          )}
        </group>

        {/* Orbiting Ring */}
        <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0, 0]}>
          <torusGeometry args={[0.52, 0.022, 14, 48]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={active ? 0.9 : 0.28}
          />
        </mesh>

        {/* Floating Speech & Role Pill */}
        <Html position={[0, 0.92, 0]} center distanceFactor={8}>
          <div className="pointer-events-none w-44 rounded-2xl border border-[#E2E8F0] bg-white/95 p-2 text-center shadow-md">
            <div className="text-[11px] font-bold text-[#0F172A]">{name}</div>
            <div className="text-[9px] font-semibold" style={{ color: accentColor }}>
              {role}
            </div>
            <div className="mt-1 truncate text-[9px] text-[#475569]">{statusText}</div>
          </div>
        </Html>
      </group>
    </Float>
  );
}

function UniverseScene(props: EventPilotUniverseProps & { onHoverAgent: (name: string | null) => void }) {
  const {
    stage,
    mastermindStatus,
    workhorseStatus,
    auditorStatus,
    mastermindTask,
    workhorseTask,
    auditorTask,
    isValidated,
    lastRevisionTarget,
    onHoverAgent,
  } = props;

  const isMastermindActive =
    mastermindStatus === 'THINKING' || mastermindStatus === 'WORKING' || mastermindStatus === 'REVISING';
  const isWorkhorseActive = workhorseStatus === 'WORKING' || workhorseStatus === 'REVISING';
  const isAuditorActive = auditorStatus === 'REVIEWING' || auditorStatus === 'REJECTED';
  const isRevision = stage === 'REVISION REQUESTED' || stage === 'REVISING';

  return (
    <>
      <color attach="background" args={['#F6FAFF']} />
      <Environment preset="studio" environmentIntensity={0.65} />
      <ambientLight intensity={0.7} />
      <hemisphereLight args={['#FFFFFF', '#E0F2FE', 0.75]} />
      <directionalLight
        castShadow
        position={[5, 8, 5]}
        intensity={1.15}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />

      <DetailedEventVenue isAuditing={isAuditorActive} isValidated={isValidated} />

      {/* Outer Translucent Orbital Ring */}
      <mesh position={[0, 0.88, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.95, 0.018, 16, 80]} />
        <meshPhysicalMaterial
          color="#E0E7FF"
          emissive="#0EA5E9"
          emissiveIntensity={0.22}
          transparent
          opacity={0.72}
          clearcoat={1}
        />
      </mesh>

      <SculptedAgentCompanion
        position={POS_MASTERMIND}
        name="Mastermind"
        role="Your Event Strategist"
        statusText={mastermindTask || 'Planning the schedule...'}
        accentColor="#6366F1"
        tintColor="#EEF2FF"
        active={isMastermindActive}
        validated={isValidated}
        variant="mastermind"
        onHover={onHoverAgent}
      />

      <SculptedAgentCompanion
        position={POS_WORKHORSE}
        name="Workhorse"
        role="Your Execution Manager"
        statusText={workhorseTask || 'Allocating budget & checklist...'}
        accentColor="#0284C7"
        tintColor="#E0F2FE"
        active={isWorkhorseActive}
        validated={isValidated}
        variant="workhorse"
        onHover={onHoverAgent}
      />

      <SculptedAgentCompanion
        position={POS_AUDITOR}
        name="Devil's Advocate"
        role="Your Quality Checker"
        statusText={auditorTask || 'Reviewing for risks...'}
        accentColor="#E89B6D"
        tintColor="#FFF5DF"
        active={isAuditorActive}
        validated={isValidated}
        variant="auditor"
        onHover={onHoverAgent}
      />

      <ConnectionArc from={POS_MASTERMIND} to={POS_VENUE} color="#6366F1" active={isMastermindActive} />
      <TravelingParticle from={POS_MASTERMIND} to={POS_VENUE} color="#6366F1" active={isMastermindActive} />

      <ConnectionArc from={POS_WORKHORSE} to={POS_VENUE} color="#0284C7" active={isWorkhorseActive} />
      <TravelingParticle from={POS_WORKHORSE} to={POS_VENUE} color="#0284C7" active={isWorkhorseActive} offset={0.35} />

      <ConnectionArc
        from={POS_AUDITOR}
        to={lastRevisionTarget === 'mastermind' ? POS_MASTERMIND : POS_WORKHORSE}
        color="#E89B6D"
        active={isRevision}
      />
      <TravelingParticle
        from={POS_AUDITOR}
        to={lastRevisionTarget === 'mastermind' ? POS_MASTERMIND : POS_WORKHORSE}
        color="#E89B6D"
        active={isRevision}
        speed={1.05}
      />

      <ContactShadows position={[0, -0.25, 0]} opacity={0.22} scale={12} blur={2.4} far={4} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate={!isMastermindActive && !isWorkhorseActive && !isAuditorActive}
        autoRotateSpeed={0.45}
        minPolarAngle={Math.PI / 4.2}
        maxPolarAngle={Math.PI / 2.25}
      />
    </>
  );
}

export const EventPilotUniverse: React.FC<EventPilotUniverseProps> = (props) => {
  const [hoveredAgent, setHoveredAgent] = useState<string | null>(null);
  const [webGLSupported, setWebGLSupported] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setWebGLSupported(isWebGLAvailable());
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      setReducedMotion(mq.matches);
      const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.('change', handler);
      return () => mq.removeEventListener?.('change', handler);
    }
  }, []);

  const fallbackUI = (
    <div className="flex h-full flex-col items-center justify-center rounded-3xl bg-[#F6FAFF] p-6 text-center">
      <div className="text-sm font-bold text-[#0F172A]">The EventPilot Universe</div>
      <p className="mt-1 max-w-sm text-xs text-[#475569]">
        Mastermind (Lavender), Workhorse (Rose), and Devil&apos;s Advocate (Peach) are collaborating around your event venue.
      </p>
    </div>
  );

  return (
    <div className="relative h-96 w-full overflow-hidden rounded-3xl border border-[#E2E8F0] bg-[#F6FAFF] shadow-xs sm:h-[460px]">
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full border border-[#E2E8F0] bg-white/90 px-3.5 py-1 text-xs font-semibold text-[#0F172A] shadow-xs">
        <span className="h-2 w-2 rounded-full bg-[#0284C7]" />
        The EventPilot Universe (Drag to Orbit)
      </div>

      {hoveredAgent && (
        <div className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#0369A1] shadow-xs">
          Inspecting: {hoveredAgent}
        </div>
      )}

      {!webGLSupported ? (
        fallbackUI
      ) : (
        <WebGLErrorBoundary fallback={fallbackUI}>
          <Canvas
            shadows
            dpr={[1, 1.75]}
            camera={{ position: [0, 3.3, 7.6], fov: 42 }}
            frameloop={reducedMotion ? 'demand' : 'always'}
          >
            <UniverseScene {...props} onHoverAgent={setHoveredAgent} />
          </Canvas>
        </WebGLErrorBoundary>
      )}
    </div>
  );
};
