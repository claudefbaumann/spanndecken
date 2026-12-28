"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveProject } from "@/actions/projects";
import type { ProjectConfig } from "@/lib/domain/types";

export type SaveState = { status: "saved" | "dirty" | "saving" | "error" | "conflict"; message?: string };
type Content = { title: string; config: ProjectConfig };

/** Zuletzt in diesem Tab gespeicherte Versionen. Erkennt veraltete Seiten nach «Zurück» im Browser. */
export const savedVersions = new Map<string, number>();

export function useAutosave(id: string, initialVersion: number, content: Content, enabled: boolean) {
  const [state, setState] = useState<SaveState>({ status: "saved" });
  const version = useRef(initialVersion);
  const latest = useRef(content);
  const saved = useRef(content);
  const running = useRef<Promise<boolean> | null>(null);
  const blocked = useRef(false);

  /** Speichert, bis der neuste Stand auf dem Server ist. */
  const flush = useCallback((): Promise<boolean> => {
    if (running.current) return running.current;
    const run = (async () => {
      try {
        while (saved.current !== latest.current && !blocked.current) {
          const sending = latest.current;
          setState({ status: "saving" });
          const result = await saveProject({ id, version: version.current, ...sending });
          if (!result.ok) {
            blocked.current = Boolean(result.conflict);
            setState({ status: result.conflict ? "conflict" : "error", message: result.error });
            return false;
          }
          version.current = result.version;
          savedVersions.set(id, result.version);
          saved.current = sending;
        }
        if (blocked.current) return false;
        setState({ status: "saved" });
        return true;
      } catch {
        setState({ status: "error", message: "Keine Verbindung. Deine Änderungen sind noch nicht gespeichert." });
        return false;
      }
    })();
    running.current = run;
    // Erst nach der Zuweisung aufräumen: Ohne offene Änderung endet der Lauf sofort.
    void run.finally(() => { running.current = null; });
    return run;
  }, [id]);

  const { title, config } = content;
  useEffect(() => {
    if (!enabled || (saved.current.title === title && saved.current.config === config)) return;
    latest.current = { title, config };
    if (blocked.current) return;
    setState({ status: "dirty" });
    const timer = setTimeout(flush, 700);
    return () => clearTimeout(timer);
  }, [title, config, enabled, flush]);

  useEffect(() => {
    const online = () => { if (saved.current !== latest.current) void flush(); };
    const warn = (event: BeforeUnloadEvent) => { if (saved.current !== latest.current) event.preventDefault(); };
    window.addEventListener("online", online);
    window.addEventListener("beforeunload", warn);
    return () => {
      window.removeEventListener("online", online);
      window.removeEventListener("beforeunload", warn);
      // Beim Wechsel auf eine andere Seite der App den letzten Stand noch sichern.
      if (saved.current !== latest.current) void flush();
    };
  }, [flush]);

  return { state, flush };
}
