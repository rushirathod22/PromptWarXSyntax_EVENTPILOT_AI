import React, { useRef, useMemo, useState, useEffect, Component } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, OrbitControls, ContactShadows, Html } from '@react-three/drei';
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

const POS_MASTERMIND = new THREE.Vector3(0, 1.85, -2.55);
const POS_WORKHORSE = new THREE.Vector3(-2.85, 1.15, 0.75);
const POS_AUDITOR = new THREE.Vector3(2.85, 1.15, 0.75);
const POS_VENUE = new THREE.Vector3(0, 0.25, 0);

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
    return new THREE.TubeGeometry(curve, 24, active ? 0.024 : 0.012, 8, false);
  }, [from, to, active]);

  return (
    <mesh geometry={tubeGeo}>
      <meshStandardMaterial
        color={active ? color : '#E8D8E1'}
        emissive={active ? color : '#000000'}
        emissiveIntensity={active ? 0.5 : 0}
        transparent
        opacity={active ? 0.92 : 0.35}
      />
    </mesh>
  );
}

function DetailedChair({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Seat */}
      <mesh castShadow position={[0, 0.06, 0]}>
        <boxGeometry args={[0.14, 0.03, 0.14]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
      </mesh>
      {/* Backrest */}
      <mesh castShadow position={[0, 0.13, 0.055]}>
        <boxGeometry args={[0.14, 0.12, 0.025]} />
        <meshStandardMaterial color="#FCE4ED" roughness={0.4} />
      </mesh>
    </group>
  );
}

function BanquetTable({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      {/* Tablecloth Cylinder */}
      <mesh castShadow receiveShadow position={[0, 0.11, 0]}>
        <cylinderGeometry args={[0.24, 0.27, 0.22, 20]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
      </mesh>
      {/* Floral Centerpiece */}
      <mesh position={[0, 0.25, 0]}>
        <sphereGeometry args={[0.075, 12, 12]} />
        <meshStandardMaterial color="#E66A9D" emissive="#D85B91" emissiveIntensity={0.2} />
      </mesh>
      {/* Mini Chairs around table */}
      {[0, 1.57, 3.14, 4.71].map((angle, i) => (
        <mesh
          key={i}
          castShadow
          position={[Math.cos(angle) * 0.33, 0.07, Math.sin(angle) * 0.33]}
        >
          <boxGeometry args={[0.1, 0.12, 0.1]} />
          <meshStandardMaterial color="#EEE7FA" roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

function BlossomTree({
  position,
  leafColor = '#F7B2CE',
}: {
  position: [number, number, number];
  leafColor?: string;
}) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.16, 0]}>
        <cylinderGeometry args={[0.03, 0.045, 0.32, 8]} />
        <meshStandardMaterial color="#8C6D62" roughness={0.8} />
      </mesh>
      <mesh castShadow position={[0, 0.38, 0]}>
        <sphereGeometry args={[0.2, 14, 14]} />
        <meshStandardMaterial color={leafColor} roughness={0.6} />
      </mesh>
      <mesh castShadow position={[0.1, 0.32, 0.06]}>
        <sphereGeometry args={[0.13, 12, 12]} />
        <meshStandardMaterial color={leafColor} roughness={0.6} />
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
      {/* Multi-tiered Circular White & Blush Pedestal Base */}
      <mesh receiveShadow position={[0, -0.18, 0]}>
        <cylinderGeometry args={[2.55, 2.65, 0.14, 64]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.25} metalness={0.08} />
      </mesh>
      <mesh position={[0, -0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.42, 2.55, 64]} />
        <meshStandardMaterial color="#F7D8E6" emissive="#E66A9D" emissiveIntensity={0.25} />
      </mesh>

      <mesh receiveShadow position={[0, -0.05, 0]}>
        <cylinderGeometry args={[2.3, 2.38, 0.14, 64]} />
        <meshStandardMaterial color="#FFF8FA" roughness={0.28} metalness={0.05} />
      </mesh>
      <mesh receiveShadow position={[0, 0.06, 0]}>
        <cylinderGeometry args={[2.08, 2.14, 0.1, 64]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
      </mesh>

      {/* Grand Stage at Back */}
      <mesh castShadow receiveShadow position={[0, 0.18, -0.92]}>
        <boxGeometry args={[1.9, 0.16, 0.85]} />
        <meshStandardMaterial color="#FFF0F5" roughness={0.35} />
      </mesh>
      <mesh castShadow receiveShadow position={[0, 0.11, -0.45]}>
        <boxGeometry args={[1.65, 0.06, 0.22]} />
        <meshStandardMaterial color="#FCE4ED" roughness={0.35} />
      </mesh>

      {/* Stage Backdrop Arch & Glowing Star */}
      <mesh castShadow position={[0, 0.72, -1.25]}>
        <torusGeometry args={[0.74, 0.075, 16, 40, Math.PI]} />
        <meshStandardMaterial color="#D85B91" emissive="#E66A9D" emissiveIntensity={0.25} roughness={0.25} />
      </mesh>
      <mesh castShadow position={[0, 0.68, -1.18]}>
        <torusGeometry args={[0.56, 0.05, 16, 36, Math.PI]} />
        <meshStandardMaterial color="#9274C9" emissive="#B77BE8" emissiveIntensity={0.25} roughness={0.25} />
      </mesh>

      {/* Overhead Lighting Truss */}
      <mesh position={[0, 1.32, -1.05]}>
        <boxGeometry args={[2.1, 0.05, 0.05]} />
        <meshStandardMaterial color="#756B78" metalness={0.6} roughness={0.3} />
      </mesh>
      {[-0.95, 0.95].map((x, idx) => (
        <mesh key={idx} position={[x, 0.72, -1.05]}>
          <cylinderGeometry args={[0.03, 0.03, 1.2, 8]} />
          <meshStandardMaterial color="#756B78" metalness={0.6} roughness={0.3} />
        </mesh>
      ))}
      {[-0.6, -0.2, 0.2, 0.6].map((x, idx) => (
        <mesh key={idx} position={[x, 1.25, -1.02]}>
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshStandardMaterial color="#FFF5DF" emissive="#F5B971" emissiveIntensity={1.2} />
        </mesh>
      ))}

      {/* Central Glowing Star Emblem */}
      <mesh ref={starRef} position={[0, 0.64, -1.15]}>
        <octahedronGeometry args={[0.18, 0]} />
        <meshStandardMaterial color="#FFFFFF" emissive="#E66A9D" emissiveIntensity={0.9} />
      </mesh>

      {/* Speaker Stacks */}
      {[-0.82, 0.82].map((x, idx) => (
        <mesh key={idx} castShadow position={[x, 0.38, -0.78]}>
          <boxGeometry args={[0.18, 0.34, 0.18]} />
          <meshStandardMaterial color="#342B3A" roughness={0.4} />
        </mesh>
      ))}

      {/* Pink Carpet Aisle */}
      <mesh receiveShadow position={[0, 0.115, 0.45]}>
        <boxGeometry args={[0.38, 0.015, 1.65]} />
        <meshStandardMaterial color="#E66A9D" roughness={0.45} />
      </mesh>

      {/* Detailed Seating Rows */}
      {chairPositions.map((pos, idx) => (
        <DetailedChair key={idx} position={pos} />
      ))}

      {/* Banquet Tables on Flanks */}
      <BanquetTable position={[-1.42, 0.1, 0.55]} />
      <BanquetTable position={[1.42, 0.1, 0.55]} />

      {/* Side Decorative Floral Arches */}
      {[-1.55, 1.55].map((x, idx) => (
        <mesh key={idx} position={[x, 0.36, -0.15]} rotation={[0, Math.PI / 2, 0]}>
          <torusGeometry args={[0.32, 0.035, 12, 24, Math.PI]} />
          <meshStandardMaterial color="#D85B91" emissive="#FCE4ED" emissiveIntensity={0.3} />
        </mesh>
      ))}

      {/* Blossom Trees & Planters */}
      <BlossomTree position={[-1.38, 0.1, -0.65]} leafColor="#F7B2CE" />
      <BlossomTree position={[1.38, 0.1, -0.65]} leafColor="#D9CCF2" />
      <BlossomTree position={[-1.68, 0.1, 0.05]} leafColor="#BCE3C5" />
      <BlossomTree position={[1.68, 0.1, 0.05]} leafColor="#BCE3C5" />

      {/* Auditing Scanning Ring */}
      {isAuditing && (
        <mesh ref={scanRingRef} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.18, 0.03, 12, 64]} />
          <meshStandardMaterial color="#E89B6D" emissive="#AD761D" emissiveIntensity={1.2} />
        </mesh>
      )}

      {/* Final Validation Emerald Ring */}
      {isValidated && (
        <mesh position={[0, 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.35, 0.04, 16, 64]} />
          <meshStandardMaterial color="#218653" emissive="#218653" emissiveIntensity={0.95} />
        </mesh>
      )}

      {/* Front EventPilot AI Plaque */}
      <Html position={[0, -0.02, 2.48]} center distanceFactor={8}>
        <div className="pointer-events-none whitespace-nowrap rounded-2xl border border-[#F0E3EA] bg-white/95 px-4 py-1.5 text-center shadow-md">
          <div className="text-xs font-extrabold tracking-tight text-[#342B3A]">
            EventPilot <span className="text-[#D85B91]">AI</span>
          </div>
          <div className="text-[9px] font-medium text-[#756B78]">
            Three Agents. One Verified Event Plan.
          </div>
        </div>
      </Html>
    </group>
  );
}

function DetailedAgentCompanion({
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

  const glow = active || validated ? 0.6 : hovered ? 0.35 : 0.15;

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
          {/* Smooth White Rounded Body */}
          <mesh castShadow position={[0, -0.18, 0]}>
            <cylinderGeometry args={[0.25, 0.2, 0.36, 24]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.25} metalness={0.05} />
          </mesh>

          {/* Smooth White Rounded Head */}
          <mesh castShadow position={[0, 0.18, 0]}>
            <sphereGeometry args={[0.3, 24, 24]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.22} metalness={0.05} />
          </mesh>

          {/* Glossy Dark Visor */}
          <mesh position={[0, 0.18, 0.21]}>
            <boxGeometry args={[0.36, 0.22, 0.14]} />
            <meshStandardMaterial color="#251F2D" roughness={0.15} metalness={0.3} />
          </mesh>

          {/* Happy Glowing Eyes */}
          {[-0.08, 0.08].map((x, idx) => (
            <mesh key={idx} position={[x, 0.19, 0.285]}>
              <sphereGeometry args={[0.032, 12, 12]} />
              <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={1.6} />
            </mesh>
          ))}

          {/* Colored Earpieces */}
          {[-0.3, 0.3].map((x, idx) => (
            <mesh key={idx} position={[x, 0.18, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.09, 0.09, 0.07, 16]} />
              <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={glow} />
            </mesh>
          ))}

          {/* Unique Agent Accessory */}
          {variant === 'mastermind' && (
            <>
              {/* Mini Crown */}
              <mesh position={[0, 0.51, 0]}>
                <coneGeometry args={[0.12, 0.16, 5]} />
                <meshStandardMaterial color="#9274C9" emissive="#B77BE8" emissiveIntensity={0.45} />
              </mesh>
              {/* Floating Schedule Tablet */}
              <mesh position={[0.42, 0.02, 0.2]} rotation={[0, -0.3, 0]}>
                <boxGeometry args={[0.28, 0.22, 0.03]} />
                <meshStandardMaterial color={tintColor} emissive={accentColor} emissiveIntensity={0.35} transparent opacity={0.9} />
              </mesh>
            </>
          )}

          {variant === 'workhorse' && (
            <>
              {/* Chest Emblem */}
              <mesh position={[0, -0.15, 0.23]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[0.08, 0.025, 8, 16]} />
                <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.5} />
              </mesh>
              {/* Floating Budget Chart Tablet */}
              <mesh position={[0.42, 0.02, 0.2]} rotation={[0, -0.3, 0]}>
                <boxGeometry args={[0.28, 0.22, 0.03]} />
                <meshStandardMaterial color={tintColor} emissive={accentColor} emissiveIntensity={0.35} transparent opacity={0.9} />
              </mesh>
            </>
          )}

          {variant === 'auditor' && (
            <>
              {/* Chest Shield */}
              <mesh position={[0, -0.15, 0.23]}>
                <cylinderGeometry args={[0.09, 0.05, 0.12, 6]} />
                <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.5} />
              </mesh>
              {/* Floating Magnifying Glass */}
              <group position={[-0.4, 0.08, 0.2]} rotation={[0, 0.3, 0.3]}>
                <mesh>
                  <torusGeometry args={[0.1, 0.022, 12, 24]} />
                  <meshStandardMaterial color={accentColor} emissive={accentColor} emissiveIntensity={0.6} />
                </mesh>
                <mesh position={[0, -0.16, 0]}>
                  <cylinderGeometry args={[0.018, 0.018, 0.16, 8]} />
                  <meshStandardMaterial color="#756B78" />
                </mesh>
              </group>
            </>
          )}
        </group>

        {/* Orbiting Ring */}
        <mesh ref={ringRef} rotation={[Math.PI / 2.6, 0, 0]}>
          <torusGeometry args={[0.52, 0.022, 12, 40]} />
          <meshStandardMaterial
            color={accentColor}
            emissive={accentColor}
            emissiveIntensity={active ? 0.9 : 0.25}
          />
        </mesh>

        {/* Floating Speech & Role Pill */}
        <Html position={[0, 0.85, 0]} center distanceFactor={8}>
          <div className="pointer-events-none w-44 rounded-2xl border border-[#F0E3EA] bg-white/95 p-2 text-center shadow-md">
            <div className="text-[11px] font-bold text-[#342B3A]">{name}</div>
            <div className="text-[9px] font-semibold" style={{ color: accentColor }}>
              {role}
            </div>
            <div className="mt-1 truncate text-[9px] text-[#756B78]">{statusText}</div>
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
      <color attach="background" args={['#FFF8FA']} />
      <ambientLight intensity={1.0} />
      <hemisphereLight args={['#FFFFFF', '#FCE4ED', 0.85]} />
      <directionalLight
        castShadow
        position={[5, 8, 5]}
        intensity={1.2}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-3.5, 3.5, 2]} intensity={0.55} color="#EEE7FA" />
      <pointLight position={[3.5, 3.5, 2]} intensity={0.55} color="#FCE4ED" />

      <DetailedEventVenue isAuditing={isAuditorActive} isValidated={isValidated} />

      {/* Outer Translucent Orbital Ring */}
      <mesh position={[0, 0.85, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.95, 0.018, 12, 72]} />
        <meshStandardMaterial color="#E8DCFA" emissive="#E66A9D" emissiveIntensity={0.2} transparent opacity={0.7} />
      </mesh>

      {/* Mastermind (Top Center) */}
      <DetailedAgentCompanion
        position={POS_MASTERMIND}
        name="Mastermind"
        role="Your Event Strategist"
        statusText={mastermindTask || 'Planning the schedule...'}
        accentColor="#9274C9"
        tintColor="#EEE7FA"
        active={isMastermindActive}
        validated={isValidated}
        variant="mastermind"
        onHover={onHoverAgent}
      />

      {/* Workhorse (Left) */}
      <DetailedAgentCompanion
        position={POS_WORKHORSE}
        name="Workhorse"
        role="Your Execution Manager"
        statusText={workhorseTask || 'Allocating budget & checklist...'}
        accentColor="#D85B91"
        tintColor="#FCE4ED"
        active={isWorkhorseActive}
        validated={isValidated}
        variant="workhorse"
        onHover={onHoverAgent}
      />

      {/* Devil's Advocate (Right) */}
      <DetailedAgentCompanion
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

      {/* Animated Connection Arcs & Traveling Particles */}
      <ConnectionArc from={POS_MASTERMIND} to={POS_VENUE} color="#9274C9" active={isMastermindActive} />
      <TravelingParticle from={POS_MASTERMIND} to={POS_VENUE} color="#9274C9" active={isMastermindActive} />

      <ConnectionArc from={POS_WORKHORSE} to={POS_VENUE} color="#D85B91" active={isWorkhorseActive} />
      <TravelingParticle from={POS_WORKHORSE} to={POS_VENUE} color="#D85B91" active={isWorkhorseActive} offset={0.35} />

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
    <div className="flex h-full flex-col items-center justify-center rounded-3xl bg-[#FFF8FA] p-6 text-center">
      <div className="text-sm font-bold text-[#342B3A]">The EventPilot Universe</div>
      <p className="mt-1 max-w-sm text-xs text-[#756B78]">
        Mastermind (Lavender), Workhorse (Rose), and Devil&apos;s Advocate (Peach) are collaborating around your event venue.
      </p>
    </div>
  );

  return (
    <div className="relative h-96 w-full overflow-hidden rounded-3xl border border-[#F0E3EA] bg-[#FFF8FA] shadow-xs sm:h-[460px]">
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full border border-[#F0E3EA] bg-white/90 px-3.5 py-1 text-xs font-semibold text-[#342B3A] shadow-xs">
        <span className="h-2 w-2 rounded-full bg-[#D85B91]" />
        The EventPilot Universe (Drag to Orbit)
      </div>

      {hoveredAgent && (
        <div className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-white/95 px-3.5 py-1 text-xs font-semibold text-[#B94D7A] shadow-xs">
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
