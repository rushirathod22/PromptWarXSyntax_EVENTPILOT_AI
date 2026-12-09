import React, { useRef, useMemo, useState, useEffect, Component } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  Float,
  RoundedBox,
  ContactShadows,
  Environment,
  Html,
} from '@react-three/drei';
import * as THREE from 'three';

class HeroWebGLErrorBoundary extends Component<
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

function createStarShape(outerR = 0.2, innerR = 0.09, points = 5): THREE.Shape {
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

const POS_MASTERMIND = new THREE.Vector3(0, 1.9, -2.3);
const POS_WORKHORSE = new THREE.Vector3(-2.55, 1.15, 0.75);
const POS_AUDITOR = new THREE.Vector3(2.55, 1.15, 0.75);

function ParallaxCamera({ pointer }: { pointer: React.MutableRefObject<{ x: number; y: number }> }) {
  const { camera } = useThree();
  useFrame(() => {
    const targetX = pointer.current.x * 0.45;
    const targetY = 3.1 + pointer.current.y * 0.28;
    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, 0.05);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, 0.05);
    camera.lookAt(0, 0.45, 0);
  });
  return null;
}

function OrbitParticle({
  from,
  to,
  color,
  offset = 0,
}: {
  from: THREE.Vector3;
  to: THREE.Vector3;
  color: string;
  offset?: number;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.getElapsedTime() * 0.45 + offset) % 1;
    const pos = new THREE.Vector3().lerpVectors(from, to, t);
    pos.y += Math.sin(t * Math.PI) * 0.55;
    ref.current.position.copy(pos);
  });
  return (
    <mesh ref={ref}>
      <sphereGeometry args={[0.065, 14, 14]} />
      <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.3} />
    </mesh>
  );
}

function HeroMiniatureVenue({ highlighted }: { highlighted: boolean }) {
  const platformRef = useRef<THREE.Group>(null);

  const starGeo = useMemo(() => {
    const geo = new THREE.ExtrudeGeometry(createStarShape(0.2, 0.088, 5), {
      depth: 0.04,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 2,
    });
    geo.center();
    return geo;
  }, []);

  const chairPositions = useMemo(() => {
    const arr: [number, number, number][] = [];
    for (let row = 0; row < 3; row++) {
      for (const side of [-1, 1]) {
        for (let col = 1; col <= 3; col++) {
          arr.push([side * (0.26 + col * 0.21), 0.1, -0.02 + row * 0.26]);
        }
      }
    }
    return arr;
  }, []);

  useFrame(({ clock }) => {
    if (!platformRef.current) return;
    const t = clock.getElapsedTime();
    platformRef.current.rotation.y = Math.sin(t * 0.18) * 0.14;
    platformRef.current.position.y = Math.sin(t * 0.9) * 0.06 + (highlighted ? 0.06 : 0);
  });

  return (
    <group ref={platformRef}>
      {/* Circular Floating Platform */}
      <mesh receiveShadow position={[0, -0.14, 0]}>
        <cylinderGeometry args={[2.35, 2.45, 0.14, 64]} />
        <meshPhysicalMaterial color="#FFFFFF" roughness={0.18} clearcoat={0.95} />
      </mesh>
      <mesh position={[0, -0.065, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.22, 2.35, 64]} />
        <meshStandardMaterial color="#BAE6FD" emissive="#0EA5E9" emissiveIntensity={0.35} />
      </mesh>
      <mesh receiveShadow position={[0, 0.02, 0]}>
        <cylinderGeometry args={[2.05, 2.12, 0.12, 64]} />
        <meshPhysicalMaterial color="#F6FAFF" roughness={0.22} clearcoat={0.9} />
      </mesh>

      {/* Stage & Sky-Blue/Lavender Arches */}
      <RoundedBox args={[1.8, 0.15, 0.8]} radius={0.04} smoothness={4} castShadow position={[0, 0.14, -0.82]}>
        <meshPhysicalMaterial color="#EFF6FF" roughness={0.22} clearcoat={0.8} />
      </RoundedBox>
      <mesh castShadow position={[0, 0.65, -1.12]}>
        <torusGeometry args={[0.68, 0.07, 16, 40, Math.PI]} />
        <meshPhysicalMaterial color="#0EA5E9" emissive="#38BDF8" emissiveIntensity={0.25} clearcoat={0.9} />
      </mesh>
      <mesh castShadow position={[0, 0.62, -1.06]}>
        <torusGeometry args={[0.5, 0.045, 16, 36, Math.PI]} />
        <meshPhysicalMaterial color="#6366F1" emissive="#818CF8" emissiveIntensity={0.25} clearcoat={0.9} />
      </mesh>

      {/* Truss & Stage Lights */}
      <RoundedBox args={[1.95, 0.045, 0.045]} radius={0.015} position={[0, 1.22, -0.95]}>
        <meshStandardMaterial color="#64748B" metalness={0.65} roughness={0.25} />
      </RoundedBox>
      {[-0.86, 0.86].map((x, i) => (
        <mesh key={i} position={[x, 0.65, -0.95]}>
          <cylinderGeometry args={[0.025, 0.025, 1.15, 10]} />
          <meshStandardMaterial color="#64748B" metalness={0.65} roughness={0.25} />
        </mesh>
      ))}
      {[-0.5, 0, 0.5].map((x, i) => (
        <mesh key={i} position={[x, 1.16, -0.92]}>
          <sphereGeometry args={[0.045, 12, 12]} />
          <meshStandardMaterial color="#FEF3C7" emissive="#F59E0B" emissiveIntensity={1.2} />
        </mesh>
      ))}

      {/* Central Glowing Star */}
      <mesh geometry={starGeo} position={[0, 0.6, -1.03]}>
        <meshStandardMaterial color="#FFFFFF" emissive="#0EA5E9" emissiveIntensity={1.0} />
      </mesh>

      {/* Sky Blue Carpet Aisle */}
      <RoundedBox args={[0.34, 0.015, 1.45]} radius={0.006} position={[0, 0.085, 0.4]}>
        <meshStandardMaterial color="#0EA5E9" roughness={0.4} />
      </RoundedBox>

      {/* Seating Chairs */}
      {chairPositions.map((pos, idx) => (
        <group key={idx} position={pos}>
          <RoundedBox args={[0.13, 0.03, 0.13]} radius={0.012} castShadow position={[0, 0.04, 0]}>
            <meshPhysicalMaterial color="#FFFFFF" clearcoat={0.8} />
          </RoundedBox>
          <RoundedBox args={[0.13, 0.12, 0.025]} radius={0.01} castShadow position={[0, 0.1, 0.05]}>
            <meshPhysicalMaterial color="#E0F2FE" clearcoat={0.7} />
          </RoundedBox>
        </group>
      ))}

      {/* Round Banquet Tables */}
      {[-1.32, 1.32].map((x, idx) => (
        <group key={idx} position={[x, 0.08, 0.48]}>
          <mesh castShadow position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.21, 0.25, 0.2, 24]} />
            <meshPhysicalMaterial color="#FFFFFF" roughness={0.3} clearcoat={0.5} />
          </mesh>
          <mesh position={[0, 0.22, 0]}>
            <sphereGeometry args={[0.06, 12, 12]} />
            <meshStandardMaterial color={idx === 0 ? '#0EA5E9' : '#6366F1'} emissiveIntensity={0.2} />
          </mesh>
        </group>
      ))}

      {/* Decorative Trees & Plants */}
      {[
        [-1.32, 0.08, -0.55, '#7DD3FC'],
        [1.32, 0.08, -0.55, '#A5B4FC'],
        [-1.58, 0.08, 0.05, '#86EFAC'],
        [1.58, 0.08, 0.05, '#86EFAC'],
      ].map(([x, y, z, col], idx) => (
        <group key={idx} position={[x as number, y as number, z as number]}>
          <mesh castShadow position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.025, 0.04, 0.28, 10]} />
            <meshStandardMaterial color="#78716C" />
          </mesh>
          <mesh castShadow position={[0, 0.34, 0]}>
            <sphereGeometry args={[0.17, 16, 16]} />
            <meshStandardMaterial color={col as string} roughness={0.55} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function HeroAgentMascot({
  position,
  name,
  role,
  color,
  onHover,
}: {
  position: THREE.Vector3;
  name: string;
  role: string;
  color: string;
  onHover: (info: { name: string; role: string } | null) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const torsoGeo = useMemo(() => {
    const pts = [
      new THREE.Vector2(0, -0.3),
      new THREE.Vector2(0.13, -0.3),
      new THREE.Vector2(0.22, -0.18),
      new THREE.Vector2(0.23, -0.04),
      new THREE.Vector2(0.16, 0.04),
      new THREE.Vector2(0, 0.04),
    ];
    return new THREE.LatheGeometry(pts, 28);
  }, []);

  useFrame(({ clock }) => {
    if (!ref.current) return;
    ref.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.65) * 0.25;
    const s = hovered ? 1.12 : 1;
    ref.current.scale.lerp(new THREE.Vector3(s, s, s), 0.12);
  });

  return (
    <Float speed={1.7} rotationIntensity={0.12} floatIntensity={0.32}>
      <group
        position={position}
        onPointerOver={() => {
          setHovered(true);
          onHover({ name, role });
        }}
        onPointerOut={() => {
          setHovered(false);
          onHover(null);
        }}
      >
        <group ref={ref}>
          <mesh geometry={torsoGeo} castShadow>
            <meshPhysicalMaterial color="#FFFFFF" roughness={0.15} clearcoat={1} />
          </mesh>
          <mesh castShadow position={[0, 0.22, 0]}>
            <sphereGeometry args={[0.28, 28, 28]} />
            <meshPhysicalMaterial color="#FFFFFF" roughness={0.14} clearcoat={1} />
          </mesh>
          <RoundedBox args={[0.35, 0.2, 0.14]} radius={0.07} position={[0, 0.22, 0.19]}>
            <meshPhysicalMaterial color="#0F172A" roughness={0.1} clearcoat={1} />
          </RoundedBox>
          {[-0.08, 0.08].map((x, i) => (
            <mesh key={i} position={[x, 0.23, 0.265]}>
              <sphereGeometry args={[0.028, 14, 14]} />
              <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} />
            </mesh>
          ))}
          {[-0.28, 0.28].map((x, i) => (
            <mesh key={i} position={[x, 0.22, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.08, 0.08, 0.06, 20]} />
              <meshPhysicalMaterial color={color} emissive={color} emissiveIntensity={hovered ? 0.65 : 0.25} />
            </mesh>
          ))}
        </group>

        <mesh rotation={[Math.PI / 2.6, 0, 0]}>
          <torusGeometry args={[0.46, 0.018, 12, 40]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={hovered ? 0.8 : 0.25} />
        </mesh>

        {hovered && (
          <Html position={[0, 0.72, 0]} center distanceFactor={8}>
            <div className="pointer-events-none whitespace-nowrap rounded-xl border border-[#E2E8F0] bg-white px-3 py-1.5 text-center shadow-lg">
              <div className="text-xs font-bold text-[#0F172A]">{name}</div>
              <div className="text-[10px] font-medium" style={{ color }}>
                {role}
              </div>
            </div>
          </Html>
        )}
      </group>
    </Float>
  );
}

export const HeroVenue3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const [inView, setInView] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webGLSupported, setWebGLSupported] = useState(true);
  const [hoveredAgent, setHoveredAgent] = useState<{ name: string; role: string } | null>(null);

  useEffect(() => {
    setWebGLSupported(isWebGLAvailable());
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (mq) {
      setReducedMotion(mq.matches);
      const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
      mq.addEventListener?.('change', onChange);
      return () => mq.removeEventListener?.('change', onChange);
    }
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const obs = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.1 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointer.current.x = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    pointer.current.y = -((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  const fallback = (
    <div className="flex h-full flex-col items-center justify-center rounded-3xl border border-[#E2E8F0] bg-[#F6FAFF] p-8 text-center">
      <div className="text-base font-bold text-[#0F172A]">Three AI Specialists. One Verified Plan.</div>
      <p className="mt-2 max-w-xs text-xs text-[#475569]">
        Mastermind, Workhorse, and Devil&apos;s Advocate collaborate to plan, budget, and verify your event.
      </p>
    </div>
  );

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        pointer.current.x = 0;
        pointer.current.y = 0;
      }}
      className="relative h-[380px] w-full sm:h-[460px] lg:h-[520px]"
    >
      {!webGLSupported ? (
        fallback
      ) : (
        <HeroWebGLErrorBoundary fallback={fallback}>
          <Canvas
            shadows
            gl={{ alpha: true, antialias: true }}
            dpr={[1, 1.75]}
            camera={{ position: [0, 3.0, 7.0], fov: 42 }}
            frameloop={inView && !reducedMotion ? 'always' : 'demand'}
            style={{ background: 'transparent' }}
          >
            <Environment preset="studio" environmentIntensity={0.65} />
            <ambientLight intensity={0.75} />
            <hemisphereLight args={['#FFFFFF', '#E0F2FE', 0.8]} />
            <directionalLight
              castShadow
              position={[5, 8, 5]}
              intensity={1.1}
              shadow-mapSize-width={1024}
              shadow-mapSize-height={1024}
            />

            <ParallaxCamera pointer={pointer} />
            <HeroMiniatureVenue highlighted={Boolean(hoveredAgent)} />

            {/* Outer Orbital Path */}
            <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[2.7, 0.016, 14, 72]} />
              <meshStandardMaterial color="#BAE6FD" emissive="#0EA5E9" emissiveIntensity={0.2} transparent opacity={0.7} />
            </mesh>

            <HeroAgentMascot
              position={POS_MASTERMIND}
              name="Mastermind"
              role="Event Strategist"
              color="#6366F1"
              onHover={setHoveredAgent}
            />
            <HeroAgentMascot
              position={POS_WORKHORSE}
              name="Workhorse"
              role="Execution Manager"
              color="#0EA5E9"
              onHover={setHoveredAgent}
            />
            <HeroAgentMascot
              position={POS_AUDITOR}
              name="Devil's Advocate"
              role="Quality Checker"
              color="#F59E0B"
              onHover={setHoveredAgent}
            />

            <OrbitParticle from={POS_MASTERMIND} to={POS_WORKHORSE} color="#6366F1" offset={0} />
            <OrbitParticle from={POS_WORKHORSE} to={POS_AUDITOR} color="#0EA5E9" offset={0.33} />
            <OrbitParticle from={POS_AUDITOR} to={POS_MASTERMIND} color="#F59E0B" offset={0.66} />

            <ContactShadows position={[0, -0.22, 0]} opacity={0.2} scale={11} blur={2.4} far={4} />
          </Canvas>
        </HeroWebGLErrorBoundary>
      )}
    </div>
  );
};
