"use client";

import { Canvas, ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { Float, PerformanceMonitor, RoundedBox, Sparkles, Stars, Text, Text3D } from "@react-three/drei";
import helvetikerBold from "three/examples/fonts/helvetiker_bold.typeface.json";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";

type Quality = "high" | "balanced" | "lite";
type GravityField = { active: boolean; point: THREE.Vector3 };
type PortalDestination = { id: string; label: string; href: string; color: string; index: string };
const portalDestinations: PortalDestination[] = [
  { id: "chat", label: "CHAT", href: "/workspace/chat", color: "#a78bfa", index: "01" },
  { id: "research", label: "RESEARCH", href: "/workspace/research", color: "#67e8f9", index: "02" },
  { id: "create", label: "IMAGE STUDIO", href: "/workspace/create", color: "#c4b5fd", index: "03" },
  { id: "code", label: "CODING AGENT", href: "/workspace/code", color: "#60a5fa", index: "04" }
];
type ArtifactProps = { letter: string; position: [number, number, number]; color: string; size: number; active: boolean; index: number; registry: React.MutableRefObject<Array<THREE.Vector3 | null>>; gravity: React.MutableRefObject<GravityField>; shadowTexture: THREE.Texture; skipIntro: boolean };

function Artifact({ letter, position, color, size, active, index, registry, gravity, shadowTexture, skipIntro }: ArtifactProps) {
  const group = useRef<THREE.Group>(null);
  const velocity = useRef(new THREE.Vector3());
  const home = useMemo(() => new THREE.Vector3(...position), [position]);
  const dragging = useRef(false);
  const arrival = useRef(0);
  const wasGathered = useRef(false);
  const invalidate = useThree(state => state.invalidate);
  const [pressed, setPressed] = useState(false);
  const [burst, setBurst] = useState(false);
  useEffect(() => {
    if (!burst) return;
    const timeout = window.setTimeout(() => setBurst(false), 520);
    return () => window.clearTimeout(timeout);
  }, [burst]);

  useFrame((state, delta) => {
    if (!group.current) return;
    const dt = Math.min(delta, 0.04);
    const p = group.current.position;
    if (skipIntro && arrival.current < 1) {
      arrival.current = 1;
      p.copy(home);
    }
    if (!active) {
      velocity.current.multiplyScalar(Math.pow(0.82, dt * 60));
      const recededPosition = new THREE.Vector3(home.x, home.y, home.z - 2.8);
      p.lerp(recededPosition, 1 - Math.exp(-dt * 4.5));
      if (p.distanceTo(recededPosition) > 0.015) invalidate();
      group.current.scale.setScalar(THREE.MathUtils.damp(group.current.scale.x, 0.42, 4.5, dt));
      group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, 0, 4.5, dt);
      return;
    }
    group.current.scale.setScalar(THREE.MathUtils.damp(group.current.scale.x, 1, 5, dt));
    registry.current[index] = p;
    if (arrival.current < 1) {
      arrival.current = Math.min(1, arrival.current + dt / 1.35);
      const eased = 1 - Math.pow(1 - arrival.current, 3);
      p.lerpVectors(home.clone().add(new THREE.Vector3(0, 0, -3.5)), home, eased);
      return;
    }
    if (!dragging.current) {
      velocity.current.multiplyScalar(Math.pow(0.91, dt * 60));
      if (gravity.current.active) {
        wasGathered.current = true;
        const fieldPull = gravity.current.point.clone().sub(p);
        if (fieldPull.length() < 5) velocity.current.addScaledVector(fieldPull, dt * 2.2);
      } else {
        if (wasGathered.current) {
          const scatter = p.clone().sub(gravity.current.point);
          if (scatter.length() > 0.001) velocity.current.addScaledVector(scatter.normalize(), 1.25);
          wasGathered.current = false;
        }
        const pull = home.clone().sub(p);
        if (pull.length() > 0.02) velocity.current.addScaledVector(pull, dt * (pressed ? 2.8 : 1.15));
      }
      p.addScaledVector(velocity.current, dt);
      for (let otherIndex = 0; otherIndex < registry.current.length; otherIndex++) {
        if (otherIndex === index) continue;
        const other = registry.current[otherIndex];
        if (!other) continue;
        const separation = p.clone().sub(other);
        const distance = separation.length();
        if (distance > 0.001 && distance < 0.88) velocity.current.addScaledVector(separation.normalize(), dt * 4.5);
      }
      if (p.distanceTo(home) < 0.018 && velocity.current.length() < 0.03) {
        p.copy(home);
        velocity.current.set(0, 0, 0);
      }
    }
    group.current.rotation.y += dt * (pressed ? 2.4 : 0.12);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, pressed ? 0.35 : 0, 5, dt);
    const scale = pressed ? 1.16 : 1;
    group.current.scale.setScalar(THREE.MathUtils.damp(group.current.scale.x, scale, 8, dt));
  });

  function start(event: ThreeEvent<PointerEvent>) {
    event.stopPropagation();
    dragging.current = true;
    arrival.current = 1;
    setPressed(true);
    const canvas = event.nativeEvent.target;
    if (canvas instanceof HTMLCanvasElement) canvas.setPointerCapture(event.pointerId);
  }
  function move(event: ThreeEvent<PointerEvent>) {
    if (!dragging.current || !group.current) return;
    event.stopPropagation();
    const nextX = THREE.MathUtils.clamp(event.point.x, -3.8, 3.8);
    const nextY = THREE.MathUtils.clamp(event.point.y, -2.2, 2.2);
    velocity.current.set((nextX - group.current.position.x) * 13, (nextY - group.current.position.y) * 13, 0);
    group.current.position.set(nextX, nextY, group.current.position.z);
  }
  function end(event: ThreeEvent<PointerEvent>) {
    if (!dragging.current || !group.current) return;
    event.stopPropagation();
    dragging.current = false;
    setPressed(false);
    // Preserve the momentum calculated from the final pointer movement.
  }

  return (
    <group ref={group} position={position}>
      <mesh position={[0, -0.72, -0.04]} scale={[1.05, 0.22, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial map={shadowTexture} transparent opacity={active ? 0.62 : 0.12} depthWrite={false} />
      </mesh>
      {burst && <Sparkles count={22} scale={1.35} size={3.5} speed={1.8} color={color} />}
      <Text3D
        font={helvetikerBold as never}
        size={size}
        height={0.16}
        bevelEnabled
        bevelThickness={0.028}
        bevelSize={0.014}
        bevelSegments={3}
        curveSegments={10}
        letterSpacing={-0.08}
        position={[-size * (letter === "L" ? 0.22 : 0.33), -size * 0.34, 0]}
        onPointerOver={active ? () => setPressed(true) : undefined}
        onPointerOut={active ? () => { if (!dragging.current) setPressed(false); } : undefined}
        onPointerDown={active ? start : undefined}
        onClick={active ? () => { velocity.current.set((Math.random() - 0.5) * 1.8, 1.15, 0); setPressed(true); setBurst(true); } : undefined}
        onPointerMove={active ? move : undefined}
        onPointerUp={active ? end : undefined}
        onPointerCancel={active ? end : undefined}
      >
        {letter}
        <meshStandardMaterial color={color} metalness={0.82} roughness={0.2} emissive={color} emissiveIntensity={active ? 0.08 : 0.015} transparent={!active} opacity={active ? 1 : 0.12} />
      </Text3D>
    </group>
  );
}


function PortalNode({ destination, position, selected, onNavigate }: { destination: PortalDestination; position: [number, number, number]; selected: boolean; onNavigate: (href: string) => void }) {
  const group = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const innerRing = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  useEffect(() => () => { document.body.style.cursor = ""; }, []);
  useFrame((_, delta) => {
    if (!group.current) return;
    const target = hovered ? 1.14 : selected ? 1.06 : 1;
    group.current.scale.setScalar(THREE.MathUtils.damp(group.current.scale.x, target, 7, delta));
    if (halo.current) halo.current.rotation.z += delta * (hovered ? 0.16 : 0.035);
    if (innerRing.current) innerRing.current.rotation.z -= delta * 0.08;
  });
  return (
    <group
      ref={group}
      position={position}
      onClick={event => { event.stopPropagation(); onNavigate(destination.href); }}
      onPointerOver={event => { event.stopPropagation(); setHovered(true); document.body.style.cursor = "pointer"; }}
      onPointerOut={event => { event.stopPropagation(); setHovered(false); document.body.style.cursor = ""; }}
    >
      <mesh ref={halo}>
        <torusGeometry args={[0.53, 0.012, 6, 64]} />
        <meshBasicMaterial color={destination.color} transparent opacity={hovered || selected ? 0.72 : 0.28} />
      </mesh>
      <mesh ref={innerRing}>
        <torusGeometry args={[0.39, 0.035, 10, 64]} />
        <meshBasicMaterial color={destination.color} transparent opacity={hovered || selected ? 0.95 : 0.66} />
      </mesh>
      <mesh>
        <circleGeometry args={[0.34, 48]} />
        <meshBasicMaterial color={destination.color} transparent opacity={hovered ? 0.2 : selected ? 0.14 : 0.07} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, 0.035]}>
        <sphereGeometry args={[0.105, 16, 12]} />
        <meshBasicMaterial color={destination.color} transparent opacity={hovered || selected ? 0.95 : 0.58} />
      </mesh>
      <Text
        position={[0, -0.68, 0.02]}
        fontSize={0.105}
        maxWidth={1.65}
        textAlign="center"
        anchorX="center"
        anchorY="top"
        color={hovered || selected ? "#f5f3ff" : "#aaa7bd"}
        outlineWidth={0.006}
        outlineColor="#07070d"
        letterSpacing={0.08}
      >
        {destination.index} / {destination.label}
      </Text>
    </group>
  );
}

function PortalConstellation({ section, onNavigate }: { section: string; onNavigate: (href: string) => void }) {
  const width = useThree(state => state.viewport.width);
  const mobile = width < 6.2;
  const positions: [number, number, number][] = mobile
    ? [[-0.92, 2.18, 0.35], [0.92, 2.18, 0.35], [-0.92, -2.18, 0.35], [0.92, -2.18, 0.35]]
    : [[-4.55, 1.75, -0.2], [4.55, 1.75, -0.2], [-4.55, -1.72, -0.2], [4.55, -1.72, -0.2]];
  return (
    <group>
      {portalDestinations.map((destination, index) => (
        <PortalNode
          key={destination.id}
          destination={destination}
          position={positions[index]}
          selected={section === destination.id}
          onNavigate={onNavigate}
        />
      ))}
    </group>
  );
}

function EnergyRipple({ pulse }: { pulse: number }) {
  const mesh = useRef<THREE.Mesh>(null);
  const startedAt = useRef(0);
  const seen = useRef(0);
  const { clock, invalidate } = useThree();
  useEffect(() => {
    if (!pulse || pulse === seen.current) return;
    seen.current = pulse;
    startedAt.current = clock.elapsedTime;
    if (mesh.current) mesh.current.visible = true;
    invalidate();
  }, [pulse, clock, invalidate]);
  useFrame(() => {
    if (!mesh.current || !pulse || !mesh.current.visible) return;
    const progress = (clock.elapsedTime - startedAt.current) / 0.9;
    if (progress >= 1) {
      mesh.current.visible = false;
      return;
    }
    mesh.current.scale.setScalar(0.2 + progress * 3.8);
    const material = mesh.current.material as THREE.MeshBasicMaterial;
    material.opacity = (1 - progress) * 0.22;
    invalidate();
  });
  return (
    <mesh ref={mesh} position={[0, -1.8, -1.4]} visible={false}>
      <torusGeometry args={[0.55, 0.012, 8, 72]} />
      <meshBasicMaterial color="#22d3ee" transparent opacity={0.22} depthWrite={false} />
    </mesh>
  );
}

function WorkspaceField({ section, color }: { section: string; color: string }) {
  const group = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.y += delta * 0.035;
    group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.12) * 0.035;
  });
  const research = section === "research";
  const create = section === "create";
  const code = section === "code";
  return (
    <group ref={group} position={[0, 0, -2.65]}>
      <mesh rotation={[0.8, 0.25, 0.2]}>
        <torusGeometry args={[3.9, 0.009, 5, 160]} />
        <meshBasicMaterial color={color} transparent opacity={0.24} />
      </mesh>
      <mesh rotation={[1.05, -0.3, 0.65]}>
        <torusGeometry args={[4.35, 0.006, 5, 160]} />
        <meshBasicMaterial color={color} transparent opacity={0.16} />
      </mesh>
      {research ? (
        <group>
          {[-1.15, 0, 1.15].map((x, index) => (
            <mesh key={x} position={[x, Math.sin(index * 2) * 0.38, 0.1]} rotation={[0.3, index * 0.7, 0.2]}>
              <octahedronGeometry args={[0.22 + index * 0.035, 0]} />
              <meshBasicMaterial color={color} wireframe transparent opacity={0.72} />
            </mesh>
          ))}
          <mesh rotation={[0.2, 0.4, 0.1]}>
            <torusGeometry args={[1.35, 0.012, 6, 96]} />
            <meshBasicMaterial color={color} transparent opacity={0.38} />
          </mesh>
        </group>
      ) : create ? (
        <group>
          {[0, 1, 2].map(index => (
            <mesh key={index} position={[Math.cos(index * 2.1) * 1.25, Math.sin(index * 2.1) * 0.82, 0.15]} rotation={[0.3 + index * 0.2, 0.4, index * 0.6]}>
              <icosahedronGeometry args={[0.2 + index * 0.035, 1]} />
              <meshBasicMaterial color={color} wireframe transparent opacity={0.7} />
            </mesh>
          ))}
        </group>
      ) : code ? (
        <group>
          {[-1, 0, 1].map((x, index) => (
            <mesh key={x} position={[x * 0.9, (index - 1) * 0.72, 0.12]} rotation={[0.35, 0.55, 0.25]}>
              <boxGeometry args={[0.36, 0.36, 0.36]} />
              <meshBasicMaterial color={color} wireframe transparent opacity={0.62} />
            </mesh>
          ))}
        </group>
      ) : (
        <group>
          <mesh rotation={[0.35, 0.2, 0.1]}>
            <torusGeometry args={[1.22, 0.012, 6, 96]} />
            <meshBasicMaterial color={color} transparent opacity={0.4} />
          </mesh>
          <mesh position={[1.5, 0.75, 0.2]}>
            <icosahedronGeometry args={[0.16, 1]} />
            <meshBasicMaterial color={color} wireframe transparent opacity={0.7} />
          </mesh>
          <mesh position={[-1.45, -0.65, 0.15]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshBasicMaterial color={color} wireframe transparent opacity={0.7} />
          </mesh>
        </group>
      )}
    </group>
  );
}

function World({ quality, active, section, typingPulse, scrollDepth, skipIntro, onNavigate }: { quality: Quality; active: boolean; section: string; typingPulse: number; scrollDepth: number; skipIntro: boolean; onNavigate: (href: string) => void }) {
  const ring = useRef<THREE.Group>(null);
  const gravity = useRef<GravityField>({ active: false, point: new THREE.Vector3() });
  const registry = useRef<Array<THREE.Vector3 | null>>([]);
  const invalidate = useThree(state => state.invalidate);
  const { gl, scene } = useThree();
  const shadowTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (context) {
      const gradient = context.createRadialGradient(64, 64, 3, 64, 64, 62);
      gradient.addColorStop(0, "rgba(0,0,0,0.42)");
      gradient.addColorStop(0.48, "rgba(0,0,0,0.16)");
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 128, 128);
    }
    return new THREE.CanvasTexture(canvas);
  }, []);
  useEffect(() => {
    if (quality === "lite") return;
    const generator = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const environment = generator.fromScene(room, 0.04).texture;
    scene.environment = environment;
    return () => {
      scene.environment = null;
      environment.dispose();
      generator.dispose();
      room.traverse(object => {
        if (object instanceof THREE.Mesh) {
          object.geometry.dispose();
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          materials.forEach(material => material.dispose());
        }
      });
    };
  }, [gl, scene, quality]);
  const lite = quality === "lite";
  const atmosphere: Record<string, { primary: string; secondary: string; fog: string }> = {
    chat: { primary: "#a78bfa", secondary: "#22d3ee", fog: "#0b0818" },
    research: { primary: "#34d399", secondary: "#67e8f9", fog: "#061512" },
    create: { primary: "#fb7185", secondary: "#fbbf24", fog: "#180b13" },
    code: { primary: "#60a5fa", secondary: "#2dd4bf", fog: "#07111b" },
    projects: { primary: "#a78bfa", secondary: "#60a5fa", fog: "#0c0a18" },
    memory: { primary: "#c4b5fd", secondary: "#67e8f9", fog: "#0b0a18" },
    trust: { primary: "#34d399", secondary: "#22d3ee", fog: "#061512" }
  };
  const theme = atmosphere[section] || atmosphere.chat;
  const count = quality === "high" ? 1300 : quality === "balanced" ? 550 : 0;
  const letters = useMemo(() => [
    { letter: "Z", position: [-1.95, 0.05, 0] as [number, number, number], color: "#f5f3ff", size: 1.55 },
    { letter: "U", position: [-0.65, 0.05, 0] as [number, number, number], color: "#c4b5fd", size: 1.55 },
    { letter: "L", position: [0.65, 0.05, 0] as [number, number, number], color: "#a5b4fc", size: 1.55 },
    { letter: "U", position: [1.85, 0.05, 0] as [number, number, number], color: "#67e8f9", size: 1.55 },
    { letter: "A", position: [-0.42, -1.08, 0] as [number, number, number], color: "#c4b5fd", size: 0.72 },
    { letter: "I", position: [0.42, -1.08, 0] as [number, number, number], color: "#67e8f9", size: 0.72 }
  ], []);
  useFrame((state, delta) => {
    const views: Record<string, [number, number, number]> = {
      home: [0, 0, 8], chat: [0, 0.08, 8.8], projects: [-0.45, 0.12, 8.5], research: [0.45, 0.12, 8.5], create: [0, -0.18, 8.4], code: [0.55, -0.08, 8.8], settings: [-0.55, -0.08, 8.8], memory: [0, 0.18, 8.5], trust: [0, -0.12, 8.5]
    };
    const view = views[section] || [0, 0, 8.5];
    const pointerStrength = quality === "lite" ? 0 : 0.16;
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, view[0] + state.pointer.x * pointerStrength, 4.5, delta);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, view[1] + state.pointer.y * pointerStrength * 0.65 - scrollDepth * 0.12, 4.5, delta);
    state.camera.position.z = THREE.MathUtils.damp(state.camera.position.z, view[2] + scrollDepth * 0.18, 4.5, delta);
    state.camera.lookAt(0, 0, 0);
    if (state.camera.position.distanceTo(new THREE.Vector3(view[0] + state.pointer.x * pointerStrength, view[1] + state.pointer.y * pointerStrength * 0.65 - scrollDepth * 0.12, view[2] + scrollDepth * 0.18)) > 0.002) invalidate();
    if (ring.current && active && !lite) {
      ring.current.rotation.z += delta * 0.025;
      ring.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.11) * 0.08;
    }
  });
  useEffect(() => { invalidate(); }, [section, invalidate]);
  return (
    <>
      <color attach="background" args={["#07070d"]} />
      <fog attach="fog" args={["#07070d", 8, 23]} />
      {section === "chat" && !lite && <EnergyRipple pulse={typingPulse} />}
      {lite && (
        <group>
          <mesh>
            <icosahedronGeometry args={[1.12, 2]} />
            <meshBasicMaterial color="#a78bfa" wireframe transparent opacity={0.48} />
          </mesh>
          <mesh>
            <icosahedronGeometry args={[0.82, 1]} />
            <meshBasicMaterial color="#312e81" transparent opacity={0.2} />
          </mesh>
          <mesh rotation={[0.82, 0.18, 0.12]}>
            <torusGeometry args={[1.72, 0.012, 6, 96]} />
            <meshBasicMaterial color="#8b5cf6" transparent opacity={0.58} />
          </mesh>
          <mesh rotation={[1.18, -0.34, 0.8]}>
            <torusGeometry args={[2.08, 0.008, 6, 96]} />
            <meshBasicMaterial color="#22d3ee" transparent opacity={0.38} />
          </mesh>
          <mesh position={[0, 0, 0.12]}>
            <sphereGeometry args={[0.3, 16, 12]} />
            <meshBasicMaterial color="#c4b5fd" />
          </mesh>
        </group>
      )}
      <ambientLight intensity={lite ? 0.7 : 0.42} />
      <directionalLight position={[4, 5, 5]} intensity={1.8} color="#ddd6fe" />
      {!lite && <pointLight position={[-4, 1, -2]} intensity={8} color="#7c3aed" distance={12} />}
      {!lite && <pointLight position={[4, -1, 1]} intensity={5} color="#22d3ee" distance={10} />}
      {quality !== "lite" && <Stars radius={32} depth={18} count={count} factor={3} saturation={0.18} fade speed={0.15} />}
      {quality === "high" && <Sparkles count={80} scale={[12, 7, 8]} size={2.2} speed={0.15} color={theme.primary} />}
      {!lite && <WorkspaceField section={section} color={theme.secondary} />}\n      <group ref={ring}>
        {!lite && (
          <group position={[0, 0, -1.7]}>
            <mesh>
              <sphereGeometry args={[1.2, 32, 24]} />
              <meshBasicMaterial color="#24134f" transparent opacity={0.38} />
            </mesh>
            <mesh rotation={[0.28, 0.42, 0.12]}>
              <icosahedronGeometry args={[1.16, 2]} />
              <meshBasicMaterial color="#a78bfa" wireframe transparent opacity={0.3} />
            </mesh>
            <mesh rotation={[1.12, 0.3, 0.4]}>
              <torusGeometry args={[1.42, 0.014, 6, 96]} />
              <meshBasicMaterial color="#22d3ee" transparent opacity={0.42} />
            </mesh>
            <mesh position={[0.18, -0.08, 0.12]}>
              <sphereGeometry args={[0.28, 24, 18]} />
              <meshBasicMaterial color="#c4b5fd" />
            </mesh>
            <mesh position={[-1.72, 0.38, 0.08]}>
              <sphereGeometry args={[0.055, 12, 10]} />
              <meshBasicMaterial color="#67e8f9" />
            </mesh>
            <mesh position={[1.65, -0.62, 0.1]}>
              <sphereGeometry args={[0.07, 12, 10]} />
              <meshBasicMaterial color="#c4b5fd" />
            </mesh>
          </group>
        )}
        {!lite && [2.8, 3.3].map((radius, i) => (
          <mesh key={radius} rotation={[0.95 + i * 0.2, 0.18, i * 0.5]}>
            <torusGeometry args={[radius, 0.008, 6, 180]} />
            <meshBasicMaterial color={i ? "#2563eb" : "#8b5cf6"} transparent opacity={0.34} />
          </mesh>
        ))}
        {!lite && <Float speed={0.5} rotationIntensity={0.12} floatIntensity={0.18}>
          <RoundedBox args={[0.55, 0.55, 0.55]} radius={0.08} smoothness={4} position={[-3.2, 1.35, -1.3]} rotation={[0.3, 0.6, 0.2]}>
            <meshStandardMaterial color="#171329" metalness={0.8} roughness={0.22} emissive="#6d28d9" emissiveIntensity={0.18} />
          </RoundedBox>
          <mesh position={[3.15, -1.15, -1.8]} rotation={[0.7, 0.3, 0.2]}>
            <octahedronGeometry args={[0.42, 0]} />
            <meshStandardMaterial color="#101c32" metalness={0.85} roughness={0.2} emissive="#0891b2" emissiveIntensity={0.22} wireframe />
          </mesh>
        </Float>}
      </group>
      {active && section === "home" && <PortalConstellation section={section} onNavigate={onNavigate} />}
      {active && section === "home" && !lite && letters.map((item, index) => <Artifact key={item.letter + item.position[0]} {...item} index={index} registry={registry} gravity={gravity} shadowTexture={shadowTexture} skipIntro={skipIntro} active={active} />)}
      {!lite && <mesh
        position={[0, 0, -4]}
        onPointerDown={event => {
          if (!active) return;
          event.stopPropagation();
          gravity.current.active = true;
          gravity.current.point.set(event.point.x, event.point.y, 0);
          const canvas = event.nativeEvent.target;
          if (canvas instanceof HTMLCanvasElement) canvas.setPointerCapture(event.pointerId);
        }}
        onPointerMove={event => {
          invalidate();
          if (gravity.current.active) gravity.current.point.set(event.point.x, event.point.y, 0);
        }}
        onPointerUp={event => { event.stopPropagation(); gravity.current.active = false; }}
        onPointerCancel={() => { gravity.current.active = false; }}
      >
        <planeGeometry args={[100, 100]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>}
      {!lite && <mesh rotation={[-Math.PI / 2.25, 0, 0]} position={[0, -2.45, -2.8]}>
        <planeGeometry args={[30, 20, 1, 1]} />
        <meshBasicMaterial color="#312e81" wireframe transparent opacity={0.09} />
      </mesh>}
    </>
  );
}

export default function UniverseScene({ quality, active, section, typingPulse, scrollDepth, skipIntro, paused, onContextLoss, onPerformanceDecline, onNavigate }: { quality: Quality; active: boolean; section: string; typingPulse: number; scrollDepth: number; skipIntro: boolean; paused: boolean; onContextLoss: () => void; onPerformanceDecline: () => void; onNavigate: (href: string) => void }) {
  return (
    <Canvas
      dpr={quality === "high" ? [1, 1.5] : quality === "balanced" ? [0.9, 1.15] : [0.7, 0.85]}
      frameloop={quality === "lite" || paused || !active ? "demand" : "always"}
      camera={{ position: [0, 0, 8], fov: 42 }}
      gl={{ alpha: true, antialias: quality === "high", powerPreference: "low-power", ...(quality === "lite" ? { stencil: false, depth: true } : {}) }}
      style={{ position: "absolute", inset: 0, pointerEvents: "auto", touchAction: "pan-y" }}
      onCreated={({ gl }) => {
        gl.setClearColor("#07070d", 0);
        gl.domElement.addEventListener("webglcontextlost", event => { event.preventDefault(); onContextLoss(); }, { once: true });
      }}
    >
      <Suspense fallback={null}>
        <PerformanceMonitor onDecline={onPerformanceDecline} />
        <World quality={quality} active={active} section={section} typingPulse={typingPulse} scrollDepth={scrollDepth} skipIntro={skipIntro} onNavigate={onNavigate} />
      </Suspense>
    </Canvas>
  );
}
