"use client";

import { Environment, Lightformer, MeshReflectorMaterial, OrbitControls } from "@react-three/drei";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentRef, type Ref } from "react";
import * as THREE from "three";
import { distance, type Point } from "@/lib/domain/geometry";
import { lightSources, type SceneModel } from "./layout";
import { floorTexture, perforationTexture, sampleMotif } from "./textures";

export type View = "unten" | "raum" | "oben";
export type SceneHandle = { show: (view: View) => void; turn: (horizontal: number, vertical: number) => void; zoom: (factor: number) => void };
type SceneProps = { model: SceneModel; evening: boolean; spinning: boolean; motifUrl: string | null; calm: boolean };

const warm = "#ffe2b0";
const luminous = "#fff3dd";

/** Gibt Geometrien und Texturen frei, sobald sie ersetzt werden. */
function useDisposal<T extends { dispose: () => void } | null>(value: T): T {
  useEffect(() => () => value?.dispose(), [value]);
  return value;
}

/** Grundriss als Fläche. Nach der Drehung um die x-Achse zeigt ihre Vorderseite nach unten. */
function useOutline(outline: Point[]) {
  return useDisposal(useMemo(() => {
    const geometry = new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y))));
    geometry.computeBoundingBox();
    const box = geometry.boundingBox!;
    const position = geometry.attributes.position;
    // uv = Meter ab Raumecke, für Muster im echten Massstab
    const uv = new Float32Array(position.count * 2);
    for (let i = 0; i < position.count; i++) {
      uv[i * 2] = position.getX(i) - box.min.x;
      uv[i * 2 + 1] = position.getY(i) - box.min.y;
    }
    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
    return geometry;
  }, [outline]));
}

function useMotif(url: string | null, enabled: boolean, width: number, depth: number) {
  const invalidate = useThree((state) => state.invalidate);
  const [loaded, setLoaded] = useState<{ url: string; texture: THREE.Texture } | null>(null);
  useEffect(() => {
    if (!enabled || !url) return;
    let active = true;
    new THREE.TextureLoader().load(url, (texture) => {
      if (!active) return texture.dispose();
      texture.colorSpace = THREE.SRGBColorSpace;
      setLoaded({ url, texture });
      invalidate();
    });
    return () => { active = false; };
  }, [url, enabled, invalidate]);
  useEffect(() => () => loaded?.texture.dispose(), [loaded]);

  const sample = useDisposal(useMemo(() => (enabled ? sampleMotif() : null), [enabled]));
  if (!enabled) return null;
  const texture = url && loaded?.url === url ? loaded.texture : sample;
  return texture && fitted(texture, width, depth);
}

/** Deckt die ganze Decke ab, ohne das Bild zu verzerren. */
function fitted(texture: THREE.Texture, width: number, depth: number) {
  const image = texture.image as { width: number; height: number };
  const scale = Math.max(width / image.width, depth / image.height);
  const w = image.width * scale, h = image.height * scale;
  texture.repeat.set(1 / w, 1 / h);
  texture.offset.set((w - width) / 2 / w, (h - depth) / 2 / h);
  return texture;
}

function Membrane({ model, motifUrl }: { model: SceneModel; motifUrl: string | null }) {
  const geometry = useOutline(model.outline);
  const box = geometry.boundingBox!;
  const motif = useMotif(motifUrl, model.print, box.max.x - box.min.x, box.max.y - box.min.y);
  const holes = useDisposal(useMemo(() => (model.perforation ? perforationTexture() : null), [model.perforation]));
  const color = motif ? "#ffffff" : model.color;
  const key = `${model.finish}-${motif?.uuid ?? "uni"}`;

  return (
    <group position-y={model.ceiling}>
      <mesh geometry={geometry} rotation-x={Math.PI / 2}>
        {model.finish === "matt" ? (
          <meshStandardMaterial key={key} color={color} map={motif} roughness={0.95} />
        ) : (
          <MeshReflectorMaterial key={key} color={color} map={motif ?? undefined} resolution={model.finish === "gloss" ? 1024 : 512}
            blur={model.finish === "gloss" ? [0, 0] : [500, 500]} mixBlur={model.finish === "gloss" ? 0 : 6}
            mirror={model.finish === "gloss" ? 0.55 : 0.2} mixStrength={model.finish === "gloss" ? 1.1 : 0.7}
            roughness={model.finish === "gloss" ? 0.08 : 0.55} metalness={0} />
        )}
      </mesh>
      {holes && (
        <mesh geometry={geometry} rotation-x={Math.PI / 2} position-y={-0.002}>
          <meshBasicMaterial map={holes} transparent depthWrite={false} opacity={0.6} />
        </mesh>
      )}
      {/* Von oben bleibt die Decke durchscheinend, damit der Raum sichtbar ist. */}
      <mesh geometry={geometry} rotation-x={Math.PI / 2} position-y={0.004}>
        <meshStandardMaterial color={model.color} side={THREE.BackSide} transparent opacity={0.28} depthWrite={false} roughness={0.8} />
      </mesh>
    </group>
  );
}

function Shell({ model }: { model: SceneModel }) {
  const floor = useOutline(model.outline);
  const wood = useDisposal(useMemo(() => {
    const texture = floorTexture();
    texture.repeat.set(0.5, 0.5);
    return texture;
  }, []));
  const clockwise = useMemo(() => THREE.ShapeUtils.area(model.outline.map(([x, y]) => new THREE.Vector2(x, y))) > 0, [model.outline]);
  const points = clockwise ? model.outline : [...model.outline].reverse();
  return (
    <group>
      <mesh geometry={floor} rotation-x={Math.PI / 2}>
        <meshStandardMaterial map={wood} side={THREE.BackSide} roughness={0.7} />
      </mesh>
      {points.map((a, i) => {
        const b = points[(i + 1) % points.length];
        const length = distance(a, b);
        const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
        return (
          // Nur die Innenseite wird gezeichnet: Wände zwischen Kamera und Raum verschwinden.
          <group key={i} position={[(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2]} rotation-y={-angle}>
            <mesh position-y={model.height / 2}>
              <planeGeometry args={[length, model.height]} />
              <meshStandardMaterial color="#cfc9bc" roughness={0.95} />
            </mesh>
            <mesh position={[0, 0.04, 0.006]}>
              <planeGeometry args={[length, 0.08]} />
              <meshStandardMaterial color="#fbfaf7" roughness={0.6} />
            </mesh>
            <mesh position={[0, model.ceiling, 0.004]}>
              <planeGeometry args={[length, 0.012]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function Glow({ color = luminous }: { color?: string }) {
  return <meshBasicMaterial color={color} toneMapped={false} />;
}

function Strips({ model }: { model: SceneModel }) {
  return model.strips.map(({ kind, segment: [a, b] }, i) => {
    const width = kind === "channel" ? 0.09 : kind === "profile" ? 0.05 : kind === "slot" ? 0.04 : 0.025;
    return (
      <mesh key={i} position={[(a[0] + b[0]) / 2, model.ceiling - 0.004, (a[1] + b[1]) / 2]} rotation-y={-Math.atan2(b[1] - a[1], b[0] - a[0])}>
        <boxGeometry args={[distance(a, b), 0.006, width]} />
        {kind === "slot" ? <meshStandardMaterial color="#2c3130" /> : <Glow />}
      </mesh>
    );
  });
}

function Fixture({ kind }: { kind: SceneModel["fixtures"][number]["kind"] }) {
  const white = <meshStandardMaterial color="#f4f3ef" roughness={0.5} />;
  const metal = <meshStandardMaterial color="#3a403f" roughness={0.4} metalness={0.4} />;
  switch (kind) {
    case "spot":
      return (
        <>
          <mesh position-y={-0.004}><cylinderGeometry args={[0.05, 0.05, 0.008, 32]} />{white}</mesh>
          <mesh position-y={-0.009}><cylinderGeometry args={[0.035, 0.035, 0.004, 32]} /><Glow /></mesh>
        </>
      );
    case "lamp-small":
      return (
        <>
          <mesh position-y={-0.3}><cylinderGeometry args={[0.004, 0.004, 0.6, 8]} />{metal}</mesh>
          <mesh position-y={-0.66}><sphereGeometry args={[0.07, 32, 24]} /><Glow /></mesh>
        </>
      );
    case "lamp-large":
      return (
        <>
          <mesh position-y={-0.3}><cylinderGeometry args={[0.005, 0.005, 0.6, 8]} />{metal}</mesh>
          <mesh position-y={-0.66}>
            <cylinderGeometry args={[0.11, 0.23, 0.17, 48, 1, true]} />
            <meshStandardMaterial color="#3a403f" roughness={0.5} side={THREE.DoubleSide} />
          </mesh>
          <mesh position-y={-0.69}><sphereGeometry args={[0.065, 24, 16]} /><Glow /></mesh>
        </>
      );
    case "detector":
      return <mesh position-y={-0.02}><cylinderGeometry args={[0.055, 0.045, 0.04, 32]} />{white}</mesh>;
    case "vent":
      return (
        <>
          <mesh position-y={-0.006}><boxGeometry args={[0.32, 0.012, 0.32]} />{white}</mesh>
          {[-0.1, -0.05, 0, 0.05, 0.1].map((z) => (
            <mesh key={z} position={[0, -0.0125, z]}><boxGeometry args={[0.26, 0.002, 0.018]} />{metal}</mesh>
          ))}
        </>
      );
    case "valve":
      return (
        <>
          <mesh position-y={-0.008}><cylinderGeometry args={[0.08, 0.08, 0.016, 32]} />{white}</mesh>
          <mesh position-y={-0.017}><cylinderGeometry args={[0.055, 0.055, 0.003, 32]} />{metal}</mesh>
          <mesh position-y={-0.024}><cylinderGeometry args={[0.042, 0.042, 0.012, 32]} />{white}</mesh>
        </>
      );
    case "exit":
      return (
        <mesh position-y={-0.1}>
          <boxGeometry args={[0.32, 0.16, 0.025]} />
          <meshStandardMaterial color="#0d8a4f" emissive="#0d8a4f" emissiveIntensity={0.7} />
        </mesh>
      );
    case "emergency":
      return (
        <>
          <mesh position-y={-0.015}><boxGeometry args={[0.24, 0.03, 0.09]} />{white}</mesh>
          <mesh position-y={-0.031}><boxGeometry args={[0.2, 0.003, 0.06]} /><Glow color="#f2f8ff" /></mesh>
        </>
      );
    default:
      return <mesh position-y={-0.02}><boxGeometry args={[0.12, 0.04, 0.12]} />{white}</mesh>;
  }
}

function Rig({ model, spinning, calm, handle }: { model: SceneModel; spinning: boolean; calm: boolean; handle: Ref<SceneHandle> }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const goal = useRef<{ position: THREE.Vector3; target: THREE.Vector3; fov: number } | null>(null);
  const invalidate = useThree((state) => state.invalidate);
  const get = useThree((state) => state.get);
  const aspect = useThree((state) => state.size.width / state.size.height);

  // Schmale Bildschirme brauchen mehr Abstand, damit der ganze Raum ins Bild passt.
  const reach = model.size * (aspect < 1 ? 1.75 / aspect : 1.75);
  const pose = (view: View) => {
    const [x, z] = model.center;
    if (view === "raum") {
      // Blick leicht nach oben in die am weitesten entfernte Ecke
      const eye = Math.min(1.6, model.ceiling * 0.6);
      const far = model.outline.reduce((a, b) => (distance(b, model.center) > distance(a, model.center) ? b : a));
      const direction = new THREE.Vector3(far[0] - x, 0, far[1] - z).normalize().multiplyScalar(0.1);
      const target = new THREE.Vector3(x, eye, z);
      return { target, position: target.clone().sub(direction).setY(eye - 0.03), fov: 80 };
    }
    const target = new THREE.Vector3(0, model.height * (view === "oben" ? 0.35 : 0.6), 0);
    const direction = view === "oben" ? new THREE.Vector3(0.55, 0.85, 0.9) : new THREE.Vector3(0.5, -0.62, 0.95);
    return { target, position: target.clone().add(direction.normalize().multiplyScalar(reach)), fov: 45 };
  };

  const go = (view: View, instantly = calm) => {
    const next = pose(view);
    if (instantly && controls.current) {
      const camera = get().camera as THREE.PerspectiveCamera;
      camera.fov = next.fov;
      camera.updateProjectionMatrix();
      camera.position.copy(next.position);
      controls.current.target.copy(next.target);
      controls.current.update();
      goal.current = null;
    } else {
      goal.current = next;
    }
    invalidate();
  };

  useImperativeHandle(handle, () => ({
    show: (view) => go(view),
    turn: (horizontal, vertical) => {
      const c = controls.current;
      if (!c) return;
      goal.current = null;
      c.setAzimuthalAngle(c.getAzimuthalAngle() + horizontal);
      c.setPolarAngle(Math.min(Math.PI - 0.05, Math.max(0.05, c.getPolarAngle() + vertical)));
      invalidate();
    },
    zoom: (factor) => {
      const c = controls.current;
      if (!c) return;
      goal.current = null;
      const { camera } = get();
      const offset = camera.position.clone().sub(c.target);
      offset.setLength(Math.min(reach * 3, Math.max(0.1, offset.length() * factor)));
      camera.position.copy(c.target).add(offset);
      c.update();
      invalidate();
    },
  }));

  // Neuer Ausschnitt nur bei anderer Raumgrösse, nicht bei jeder Farb- oder Mengenänderung.
  const extent = `${model.size.toFixed(1)}-${aspect < 1}`;
  const first = useRef(true);
  useEffect(() => {
    go("unten", first.current || calm);
    first.current = false;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extent]);

  useFrame((state, delta) => {
    if (!goal.current || !controls.current) return;
    const camera = state.camera as THREE.PerspectiveCamera;
    const t = 1 - Math.exp(-6 * Math.min(delta, 0.05));
    camera.position.lerp(goal.current.position, t);
    controls.current.target.lerp(goal.current.target, t);
    camera.fov = THREE.MathUtils.lerp(camera.fov, goal.current.fov, t);
    camera.updateProjectionMatrix();
    controls.current.update();
    if (camera.position.distanceTo(goal.current.position) < 0.01) goal.current = null;
    invalidate();
  });

  return (
    <OrbitControls ref={controls} makeDefault enableDamping={!calm} enablePan={false} minDistance={0.1} maxDistance={reach * 3}
      minPolarAngle={0.05} maxPolarAngle={Math.PI - 0.05} autoRotate={spinning} autoRotateSpeed={1.6}
      onStart={() => { goal.current = null; }} />
  );
}

export default function RoomScene({ model, evening, spinning, motifUrl, calm, handle }: SceneProps & { handle: Ref<SceneHandle> }) {
  const lights = useMemo(() => lightSources(model), [model]);
  return (
    <Canvas frameloop="demand" dpr={[1, 2]} camera={{ fov: 45, near: 0.02, far: 600 }} gl={{ antialias: true, preserveDrawingBuffer: false }}
      aria-hidden="true" style={{ touchAction: "none" }}>
      <color attach="background" args={[evening ? "#1a2322" : "#ced3cd"]} />
      <hemisphereLight args={["#ffffff", "#fffaf0", evening ? 0.16 : 1.7]} />
      <directionalLight position={[4, 6, 5]} intensity={evening ? 0.05 : 0.9} />
      <directionalLight position={[-1, -6, 2]} intensity={evening ? 0.04 : 1.3} />
      {lights.map((light, i) => (
        <pointLight key={i} position={light.position} intensity={light.intensity * (evening ? 1.5 : 0.5)} color={warm} distance={14} decay={2} />
      ))}
      <Environment resolution={64} frames={1} environmentIntensity={evening ? 0.12 : 0.5}>
        <color attach="background" args={["#8f918c"]} />
        <Lightformer form="rect" intensity={2} position={[0, 2, 6]} scale={[8, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} position={[6, -2, 0]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} />
      </Environment>
      <Shell model={model} />
      <Membrane model={model} motifUrl={motifUrl} />
      <Strips model={model} />
      {model.fixtures.map(({ kind, at }, i) => (
        <group key={i} position={[at[0], model.ceiling, at[1]]}><Fixture kind={kind} /></group>
      ))}
      <Rig model={model} spinning={spinning} calm={calm} handle={handle} />
    </Canvas>
  );
}
