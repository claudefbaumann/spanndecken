"use client";

import { Moon, Pause, RotateCw, Sun } from "lucide-react";
import dynamic from "next/dynamic";
import { Component, useDeferredValue, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import type { CatalogItem, Room } from "@/lib/domain/types";
import { buildScene } from "./layout";
import type { SceneHandle, View } from "./room-scene";

const RoomScene = dynamic(() => import("./room-scene"), { ssr: false, loading: () => <Message>3D-Modell wird geladen …</Message> });

function Message({ children }: { children: ReactNode }) {
  return <div className="flex size-full items-center justify-center p-6 text-center text-muted">{children}</div>;
}

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <NoWebGl /> : this.props.children; }
}
const NoWebGl = () => (
  <Message>Dieser Browser kann das 3D-Modell nicht anzeigen. Konfiguration und Preis funktionieren trotzdem.</Message>
);

let webGl: boolean | undefined;
function hasWebGl() {
  if (webGl === undefined) {
    const context = document.createElement("canvas").getContext("webgl2");
    webGl = Boolean(context);
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  }
  return webGl;
}
const never = () => () => {};
const motionQuery = "(prefers-reduced-motion: reduce)";
function watchMotion(callback: () => void) {
  const query = matchMedia(motionQuery);
  query.addEventListener("change", callback);
  return () => query.removeEventListener("change", callback);
}

const views: { id: View; label: string }[] = [
  { id: "unten", label: "Von unten" },
  { id: "raum", label: "Im Raum" },
  { id: "oben", label: "Von oben" },
];

export function Viewer({ room, catalog, motifUrl = null, initialSpin = false, className = "" }: {
  room: Room; catalog: CatalogItem[]; motifUrl?: string | null; initialSpin?: boolean; className?: string;
}) {
  const deferred = useDeferredValue(room);
  const model = useMemo(() => buildScene(deferred, catalog), [deferred, catalog]);
  const supported = useSyncExternalStore(never, hasWebGl, () => true);
  const calm = useSyncExternalStore(watchMotion, () => matchMedia(motionQuery).matches, () => true);
  const [spin, setSpin] = useState(initialSpin);
  const [spinChosen, setSpinChosen] = useState(false);
  const [evening, setEvening] = useState(false);
  const scene = useRef<SceneHandle>(null);
  // Bei reduzierter Bewegung dreht sich das Modell nur auf ausdrücklichen Wunsch.
  const spinning = spin && (!calm || spinChosen);

  function onKeyDown(event: KeyboardEvent) {
    const actions: Record<string, () => void> = {
      ArrowLeft: () => scene.current?.turn(-0.15, 0), ArrowRight: () => scene.current?.turn(0.15, 0),
      ArrowUp: () => scene.current?.turn(0, -0.1), ArrowDown: () => scene.current?.turn(0, 0.1),
      "+": () => scene.current?.zoom(0.85), "-": () => scene.current?.zoom(1.18),
    };
    const action = actions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
  }

  const pill = "flex min-h-10 items-center gap-1.5 rounded-md px-3 text-sm font-medium hover:bg-brand-soft aria-pressed:bg-brand aria-pressed:text-white";
  return (
    <section aria-label="3D-Modell" className={`relative overflow-hidden bg-[#d9d5ca] ${className}`}>
      {!supported ? <NoWebGl /> : !model ? <Message>Die Raumform ist noch nicht gültig. Prüfe die Masse oder die Eckpunkte.</Message> : (
        <>
          <div tabIndex={0} role="application" onKeyDown={onKeyDown} className="size-full -outline-offset-4"
            aria-label={`3D-Modell von ${room.name}. Drehen mit den Pfeiltasten, zoomen mit Plus und Minus.`}>
            <SceneBoundary>
              <RoomScene model={model} evening={evening} spinning={spinning} calm={calm} motifUrl={motifUrl} handle={scene} />
            </SceneBoundary>
          </div>
          <div className="pointer-events-none absolute inset-x-2 bottom-2 flex flex-wrap justify-between gap-2 sm:inset-x-4 sm:bottom-4">
            <div className="pointer-events-auto flex rounded-lg bg-surface/95 p-0.5 shadow-sm" role="group" aria-label="Ansicht">
              {views.map((view) => (
                <button key={view.id} type="button" className={pill} onClick={() => { setSpin(false); scene.current?.show(view.id); }}>{view.label}</button>
              ))}
            </div>
            <div className="pointer-events-auto flex rounded-lg bg-surface/95 p-0.5 shadow-sm">
              <button type="button" className={pill} aria-pressed={spinning} aria-label="Automatisch drehen"
                onClick={() => { setSpinChosen(true); setSpin(!spinning); }}>
                {spinning ? <Pause size={17} aria-hidden /> : <RotateCw size={17} aria-hidden />}<span className="max-sm:hidden">360°</span>
              </button>
              <button type="button" className={pill} aria-pressed={evening} aria-label="Abendstimmung" onClick={() => setEvening(!evening)}>
                {evening ? <Moon size={17} aria-hidden /> : <Sun size={17} aria-hidden />}<span className="max-sm:hidden">{evening ? "Abend" : "Tag"}</span>
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
