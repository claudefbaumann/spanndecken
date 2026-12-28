"use client";

import { ClipboardPaste, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { Button, Notice } from "@/components/ui/controls";

const maxBytes = 4 * 1024 * 1024;
const isImage = (type: string) => type.startsWith("image/");
type Message = { tone: "success" | "danger"; text: string };

/** Logo hochladen, hineinziehen oder einfügen. `children` ist das aktuelle Logo. */
export function LogoEditor({ custom, children }: { custom: boolean; children: ReactNode }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [message, setMessage] = useState<Message>();

  async function send(init: RequestInit, done: string) {
    setBusy(true);
    setMessage(undefined);
    const response = await fetch("/api/logo", init).catch(() => null);
    const body = response && await response.json().catch(() => null) as { error?: string } | null;
    setMessage(response?.ok ? { tone: "success", text: done } : { tone: "danger", text: body?.error ?? "Keine Verbindung. Bitte versuche es nochmals." });
    setBusy(false);
    if (response?.ok) router.refresh();
  }
  function apply(file: Blob | null | undefined) {
    if (busy) return;
    if (!file) return setMessage({ tone: "danger", text: "Hier ist kein Bild dabei. Kopiere zuerst das Logo selbst, zum Beispiel mit Rechtsklick und «Bild kopieren»." });
    if (file.size > maxBytes) return setMessage({ tone: "danger", text: "Das Bild ist grösser als 4 MB." });
    void send({ method: "PUT", body: file, headers: { "content-type": "application/octet-stream" } }, "Neues Logo gespeichert. Es gilt ab sofort überall.");
  }

  // Cmd+V oder Ctrl+V wirkt auf der ganzen Seite; Text in Eingabefeldern bleibt unberührt.
  const onPaste = useEffectEvent((event: ClipboardEvent) => {
    const file = [...(event.clipboardData?.files ?? [])].find((candidate) => isImage(candidate.type));
    if (!file) return;
    event.preventDefault();
    apply(file);
  });
  useEffect(() => {
    const listener = (event: ClipboardEvent) => onPaste(event);
    document.addEventListener("paste", listener);
    return () => document.removeEventListener("paste", listener);
  }, []);

  async function pasteFromButton() {
    try {
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find(isImage);
        if (type) return apply(await item.getType(type));
      }
      apply(null);
    } catch {
      setMessage({ tone: "danger", text: "Der Browser gibt die Zwischenablage nicht frei. Drücke Ctrl+V oder Cmd+V oder lade eine Datei hoch." });
    }
  }

  return (
    <section className="max-w-xl" aria-label="Logo">
      <h2 className="text-xl font-semibold tracking-tight">Logo</h2>
      <p className="mt-1 text-sm text-muted">Lade ein Bild hoch, ziehe es hierher oder füge es mit Ctrl+V oder Cmd+V ein. PNG, JPG, WebP oder SVG bis 4 MB. Ein weisser Hintergrund wird entfernt.</p>
      <div aria-busy={busy}
        className={`mt-4 overflow-hidden rounded-2xl border ${over ? "border-ink outline-3 outline-gold" : "border-line"} ${busy ? "opacity-60" : ""}`}
        onDragOver={(event) => { event.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)}
        onDrop={(event) => { event.preventDefault(); setOver(false); apply([...event.dataTransfer.files].find((file) => isImage(file.type))); }}>
        {children}
      </div>
      <input ref={input} type="file" accept=".png,.jpg,.jpeg,.webp,.svg" className="sr-only" tabIndex={-1} aria-label="Logo: Datei wählen"
        onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) apply(file); }} />
      <div className="mt-4 flex flex-wrap gap-3">
        <Button disabled={busy} onClick={() => input.current?.click()}><Upload size={17} aria-hidden /> {busy ? "Speichert …" : "Logo hochladen"}</Button>
        <Button variant="secondary" disabled={busy} onClick={() => void pasteFromButton()}><ClipboardPaste size={17} aria-hidden /> Einfügen</Button>
        {custom && (
          <Button variant="ghost" disabled={busy} onClick={() => void send({ method: "DELETE" }, "Das Standardlogo gilt wieder.")}>Standardlogo verwenden</Button>
        )}
      </div>
      {message && <div className="mt-4"><Notice tone={message.tone}>{message.text}</Notice></div>}
    </section>
  );
}
