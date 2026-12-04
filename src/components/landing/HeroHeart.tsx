import * as React from 'react';
import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, Sparkles, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const HEART_MODEL_URL = '/models/anatomical-heart.glb';
const HEART_SIZE = 2.6;
const HEART_RATE_HZ = 1.1;
const HEARTBEAT_AMPLITUDE = 0.03;
const ROTATION_SPEED = 0.12;
const POINTER_EASING = 0.04;

useGLTF.preload(HEART_MODEL_URL);

interface Pointer {
  x: number;
  y: number;
}

/** Lub-dub: two sharp contractions per cycle, returned as a 0 to 1.6 pulse. */
function heartbeatPulse(seconds: number): number {
  const phase = (seconds * HEART_RATE_HZ) % 1;
  const lub = Math.exp(-((phase - 0.08) ** 2) / 0.005);
  const dub = 0.55 * Math.exp(-((phase - 0.26) ** 2) / 0.005);
  return lub + dub;
}

/** Centers the model at the origin and scales its longest side to HEART_SIZE. */
function normalizeModel(model: THREE.Object3D): THREE.Object3D {
  const box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const scale = HEART_SIZE / Math.max(size.x, size.y, size.z);
  model.scale.setScalar(scale);
  model.position.copy(center).multiplyScalar(-scale);
  return model;
}

function HeartModel({ pointer, animate }: { pointer: React.MutableRefObject<Pointer>; animate: boolean }) {
  const { scene } = useGLTF(HEART_MODEL_URL);
  const heart = useMemo(() => normalizeModel(scene.clone(true)), [scene]);
  const rig = useRef<THREE.Group>(null);
  const beat = useRef<THREE.Group>(null);
  const eased = useRef<Pointer>({ x: 0, y: 0 });

  useFrame(({ clock }) => {
    if (!animate || !rig.current || !beat.current) return;
    const t = clock.elapsedTime;

    beat.current.scale.setScalar(1 + HEARTBEAT_AMPLITUDE * heartbeatPulse(t));

    eased.current.x += (pointer.current.x - eased.current.x) * POINTER_EASING;
    eased.current.y += (pointer.current.y - eased.current.y) * POINTER_EASING;
    rig.current.rotation.y = t * ROTATION_SPEED + eased.current.x * 0.35;
    rig.current.rotation.x = eased.current.y * 0.18;
  });

  return (
    <group ref={rig}>
      <group ref={beat}>
        <primitive object={heart} />
      </group>
    </group>
  );
}

function StudioLights() {
  return (
    <>
      <ambientLight intensity={0.7} />
      <directionalLight position={[3, 4, 5]} intensity={2.2} color="#FFF4F0" />
      <directionalLight position={[-4, 1, -2]} intensity={1.6} color="#63CFC4" />
      <pointLight position={[0, -2.5, 3]} intensity={0.9} color="#FFB4A8" />
    </>
  );
}

function LoadingLabel() {
  return (
    <Html center>
      <p className="whitespace-nowrap font-mono-clinical text-[11px] uppercase tracking-[0.16em] text-[var(--color-primary-on-dark)]">
        Loading model
      </p>
    </Html>
  );
}

export function HeroHeart() {
  const pointer = useRef<Pointer>({ x: 0, y: 0 });
  const reducedMotion = useReducedMotion();

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const bounds = event.currentTarget.getBoundingClientRect();
    pointer.current = {
      x: ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      y: ((event.clientY - bounds.top) / bounds.height) * 2 - 1,
    };
  };

  const resetPointer = () => {
    pointer.current = { x: 0, y: 0 };
  };

  return (
    <div
      role="img"
      aria-label="Slowly rotating 3D model of an anatomical human heart"
      className="h-full w-full"
      onPointerMove={reducedMotion ? undefined : handlePointerMove}
      onPointerLeave={resetPointer}
    >
      <Canvas
        dpr={[1, 2]}
        frameloop={reducedMotion ? 'demand' : 'always'}
        camera={{ position: [0, 0, 5.2], fov: 32 }}
        gl={{ antialias: true, alpha: true }}
      >
        <StudioLights />
        <Suspense fallback={<LoadingLabel />}>
          <HeartModel pointer={pointer} animate={!reducedMotion} />
          {reducedMotion ? null : (
            <Sparkles count={28} scale={[4.4, 3.6, 2.4]} size={2} speed={0.3} color="#8FE3DA" opacity={0.7} />
          )}
        </Suspense>
      </Canvas>
    </div>
  );
}
