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

const POS_MASTERMIND = new THREE.Vector3(-2.6, 0.75, 0.8);
const POS_WORKHORSE = new THREE.Vector3(2.6, 0.75, 0.8);
const POS_AUDITOR = new THREE.Vector3(0, 1.05, -2.5);
const POS_VENUE = new THREE.Vector3(0, 0.15, 0);

function TravelingParticle({
  from,
  to,
  color,
  active,
  speed = 0.75,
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
    pos.y += Math.sin(t * Math.PI) * 0.65;
    meshRef.current.position.copy(pos);
  });

  if (!active) return null;

  return (
    <mesh ref={meshRef}>
      <sphereGeometry args={[0.075, 16, 16]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.4} />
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
    mid.y += 0.65;
    const curve = new THREE.QuadraticBezierCurve3(from, mid, to);
    return new THREE.TubeGeometry(curve, 24, active ? 0.022 : 0.012, 8, false);
  }, [from, to, active]);

  return (
    <mesh geometry={tubeGeo}>
      <meshStandardMaterial
        color={active ? color : '#E8D8E1'}
        emissive={active ? color : '#000000'}
        emissiveIntensity={active ? 0.45 : 0}
        transparent
        opacity={active ? 0.9 : 0.45}
      />
    </mesh>
  );
}

function MiniatureEventVenue({
  isAuditing,
  isValidated,
}: {
  isAuditing: boolean;
  isValidated: boolean;
}) {
  const scanRingRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (scanRingRef.current && isAuditing) {
      const t = clock.getElapsedTime();
      scanRingRef.current.position.y = 0.25 + (Math.sin(t * 2.2) + 1) * 0.45;
      scanRingRef.current.rotation.z = t * 0.8;
    }
  });

  const seats = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let row = 0; row < 2; row++) {
      for (let col = -2; col <= 2; col++) {
        arr.push([col * 0.32, 0.08, 0.48 + row * 0.32]);
      }
    }
    return arr;
  }, []);

  return (
    <group position={[0, 0, 0]}>
      {/* Circular Floating Platform */}
      <mesh receiveShadow position={[0, -0.06, 0]}>
        <cylinderGeometry args={[1.65, 1.72, 0.14, 48]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.35} metalness={0.05} />
      </mesh>
      <mesh position={[0, -0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.58, 1.66, 48]} />
        <meshStandardMaterial color="#FCE4ED" roughness={0.4} />
      </mesh>

      {/* Miniature Stage */}
      <mesh castShadow receiveShadow position={[0, 0.12, -0.45]}>
        <boxGeometry args={[1.5, 0.22, 0.72]} />
        <meshStandardMaterial color="#FFF0F5" roughness={0.4} />
      </mesh>

      {/* Rose & Lavender Stage Arch */}
      <mesh castShadow position={[0, 0.52, -0.72]}>
        <torusGeometry args={[0.58, 0.06, 16, 36, Math.PI]} />
        <meshStandardMaterial color="#D85B91" emissive="#E66A9D" emissiveIntensity={0.2} roughness={0.3} />
      </mesh>
      <mesh castShadow position={[0, 0.48, -0.66]}>
        <torusGeometry args={[0.42, 0.04, 16, 32, Math.PI]} />
        <meshStandardMaterial color="#9274C9" emissive="#B77BE8" emissiveIntensity={0.2} roughness={0.3} />
      </mesh>

      {/* Decorative Stage Lights */}
      {[-0.45, 0, 0.45].map((x, idx) => (
        <mesh key={idx} position={[x, 0.35, -0.58]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshStandardMaterial color="#FFF5DF" emissive="#F5B971" emissiveIntensity={0.9} />
        </mesh>
      ))}

      {/* Seating Arrangement */}
      {seats.map((pos, idx) => (
        <mesh key={idx} castShadow position={pos}>
          <boxGeometry args={[0.2, 0.1, 0.18]} />
          <meshStandardMaterial color={idx % 2 === 0 ? '#EEE7FA' : '#FCE4ED'} roughness={0.5} />
        </mesh>
      ))}

      {/* Auditing Scanning Ring */}
      {isAuditing && (
        <mesh ref={scanRingRef} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.45, 0.025, 12, 48]} />
          <meshStandardMaterial color="#E89B6D" emissive="#AD761D" emissiveIntensity={1.1} />
        </mesh>
      )}

      {/* Final Validation Ring */}
      {isValidated && (
        <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.76, 0.035, 16, 64]} />
          <meshStandardMaterial color="#218653" emissive="#218653" emissiveIntensity={0.85} />
        </mesh>
      )}
    </group>
  );
}

function AgentCompanion({
  position,
  label,
  color,
  emissive,
  active,
  validated,
  variant,
  onHover,
}: {
  position: THREE.Vector3;
  label: string;
  color: string;
  emissive: string;
  active: boolean;
  validated: boolean;
  variant: 'brain' | 'workhorse' | 'shield';
  onHover: (name: string | null) => void;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (groupRef.current) {
      groupRef.current.rotation.y = t * (active ? 1.1 : 0.35);
      const targetScale = hovered ? 1.12 : active ? 1.08 : 1;
      groupRef.current.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.1);
    }
    if (ringRef.current) {
      ringRef.current.rotation.z = t * (active ? 1.6 : 0.4);
    }
  });

  const intensity = active || validated ? 0.55 : hovered ? 0.35 : 0.12;

  return (
    <Float speed={active ? 2.6 : 1.4} rotationIntensity={0.15} floatIntensity={0.35}>
      <group
        position={position}
        onPointerOver={() => {
          setHovered(true);
          onHover(label);
        }}
        onPointerOut={() => {
          setHovered(false);
          onHover(null);
        }}
      >
        <group ref={groupRef}>
          {variant === 'brain' && (
            <mesh castShadow>
              <icosahedronGeometry args={[0.38, 1]} />
              <meshStandardMaterial
                color={color}
                emissive={emissive}
                emissiveIntensity={intensity}
                roughness={0.25}
                metalness={0.15}
              />
            </mesh>
          )}
          {variant === 'workhorse' && (
            <mesh castShadow>
              <octahedronGeometry args={[0.4, 1]} />
              <meshStandardMaterial
                color={color}
                emissive={emissive}
                emissiveIntensity={intensity}
                roughness={0.25}
                metalness={0.18}
              />
            </mesh>
          )}
          {variant === 'shield' && (
            <mesh castShadow>
              <cylinderGeometry args={[0.36, 0.24, 0.52, 6]} />
              <meshStandardMaterial
                color={color}
                emissive={emissive}
                emissiveIntensity={intensity}
                roughness={0.28}
                metalness={0.15}
              />
            </mesh>
          )}
        </group>

        {/* Orbiting Halo */}
        <mesh ref={ringRef} rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[0.56, 0.02, 12, 36]} />
          <meshStandardMaterial
            color={emissive}
            emissive={emissive}
            emissiveIntensity={active ? 0.8 : 0.2}
          />
        </mesh>

        {/* Clean SaaS Label */}
        <Html position={[0, -0.68, 0]} center distanceFactor={8}>
          <div className="pointer-events-none whitespace-nowrap rounded-full border border-[#F0E3EA] bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-[#342B3A] shadow-xs">
            {label}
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
      <ambientLight intensity={0.95} />
      <hemisphereLight args={['#FFFFFF', '#FCE4ED', 0.8]} />
      <directionalLight
        castShadow
        position={[4, 7, 5]}
        intensity={1.15}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
      />
      <pointLight position={[-3, 3, 2]} intensity={0.5} color="#EEE7FA" />
      <pointLight position={[3, 3, 2]} intensity={0.5} color="#FCE4ED" />

      <MiniatureEventVenue isAuditing={isAuditorActive} isValidated={isValidated} />

      {/* Three 3D Agent Companions */}
      <AgentCompanion
        position={POS_MASTERMIND}
        label="Mastermind"
        color="#EEE7FA"
        emissive="#9274C9"
        active={isMastermindActive}
        validated={isValidated}
        variant="brain"
        onHover={onHoverAgent}
      />

      <AgentCompanion
        position={POS_WORKHORSE}
        label="Workhorse"
        color="#FCE4ED"
        emissive="#D85B91"
        active={isWorkhorseActive}
        validated={isValidated}
        variant="workhorse"
        onHover={onHoverAgent}
      />

      <AgentCompanion
        position={POS_AUDITOR}
        label="Devil's Advocate"
        color="#FFF5DF"
        emissive="#E89B6D"
        active={isAuditorActive}
        validated={isValidated}
        variant="shield"
        onHover={onHoverAgent}
      />

      {/* Animated Connection Paths & Traveling Particles */}
      <ConnectionArc from={POS_MASTERMIND} to={POS_VENUE} color="#9274C9" active={isMastermindActive} />
      <TravelingParticle from={POS_MASTERMIND} to={POS_VENUE} color="#9274C9" active={isMastermindActive} />

      <ConnectionArc from={POS_WORKHORSE} to={POS_VENUE} color="#D85B91" active={isWorkhorseActive} />
      <TravelingParticle from={POS_WORKHORSE} to={POS_VENUE} color="#D85B91" active={isWorkhorseActive} offset={0.3} />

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

      <ContactShadows position={[0, -0.14, 0]} opacity={0.22} scale={10} blur={2.4} far={4} />
      <OrbitControls
        enableZoom={false}
        enablePan={false}
        autoRotate={!isMastermindActive && !isWorkhorseActive && !isAuditorActive}
        autoRotateSpeed={0.55}
        minPolarAngle={Math.PI / 4}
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
        Mastermind (Lavender), Workhorse (Rose), and Devil&apos;s Advocate (Peach) are collaborating around your event plan.
      </p>
    </div>
  );

  return (
    <div className="relative h-72 w-full overflow-hidden rounded-3xl border border-[#F0E3EA] bg-[#FFF8FA] sm:h-80">
      <div className="pointer-events-none absolute left-4 top-4 z-10 flex items-center gap-2 rounded-full border border-[#F0E3EA] bg-white/90 px-3.5 py-1 text-xs font-semibold text-[#342B3A] shadow-xs">
        <span className="h-2 w-2 rounded-full bg-[#D85B91]" />
        The EventPilot Universe (Interactive 3D)
      </div>

      {hoveredAgent && (
        <div className="pointer-events-none absolute right-4 top-4 z-10 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#B94D7A] shadow-xs">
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
            camera={{ position: [0, 2.8, 6.2], fov: 42 }}
            frameloop={reducedMotion ? 'demand' : 'always'}
          >
            <UniverseScene {...props} onHoverAgent={setHoveredAgent} />
          </Canvas>
        </WebGLErrorBoundary>
      )}
    </div>
  );
};
