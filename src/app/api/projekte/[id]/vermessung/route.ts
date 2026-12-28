import { z } from "zod";
import { photoMeasurementEnabled } from "@/lib/env";
import { maxPhotos, measurementRequestSchema } from "@/lib/domain/photo";
import { catalogItemSchema } from "@/lib/domain/types";
import { measureFromPhotos } from "@/lib/photo-measurement";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 300;

const fail = (status: number, error: string) => Response.json({ error }, { status });
const unavailable = "Die Auswertung hat nicht geklappt. Versuche es später nochmals oder gib die Masse von Hand ein.";

/** Eigene Route statt Server Action: Eine lange Auswertung würde sonst das automatische Speichern aufhalten. */
export async function POST(request: Request, { params }: RouteContext<"/api/projekte/[id]/vermessung">) {
  if (!photoMeasurementEnabled()) return fail(404, "Diese Funktion ist nicht eingerichtet.");
  // Andere Websites können diesen Inhaltstyp nicht ohne Freigabe senden.
  if (!request.headers.get("content-type")?.startsWith("application/json")) return fail(415, "Ungültige Anfrage.");

  const supabase = await createClient();
  const { data: session } = await supabase.auth.getClaims();
  if (!session?.claims) return fail(401, "Deine Sitzung ist abgelaufen. Melde dich neu an.");

  const projectId = z.uuid().safeParse((await params).id);
  const input = measurementRequestSchema.safeParse(await request.json().catch(() => null));
  if (!projectId.success || !input.success) return fail(400, "Es fehlen Angaben zum Referenzmass oder die Zustimmung.");
  const { roomId, references } = input.data;

  const [files, items] = await Promise.all([
    supabase.from("project_files").select("path").eq("project_id", projectId.data).eq("kind", "vermessung").eq("room_id", roomId)
      .order("created_at").limit(maxPhotos),
    supabase.from("catalog_items").select("*").order("sort_order"),
  ]);
  if (files.error || items.error) return fail(503, unavailable);
  if (files.data.length === 0) return fail(400, "Lade zuerst mindestens ein Foto hoch.");

  const photos: string[] = [];
  for (const { path } of files.data) {
    const { data } = await supabase.storage.from("projektdateien").download(path);
    if (!data) return fail(503, "Ein Foto konnte nicht gelesen werden. Lösche es und lade es neu hoch.");
    photos.push(Buffer.from(await data.arrayBuffer()).toString("base64"));
  }

  const booked = await supabase.rpc("book_photo_measurement", { pid: projectId.data });
  if (booked.error?.code === "23514") return fail(429, "Für heute sind keine weiteren Auswertungen möglich. Gib die Masse von Hand ein.");
  if (booked.error) return fail(booked.error.code === "42501" ? 403 : 503, unavailable);

  try {
    return Response.json(await measureFromPhotos({ photos, references, catalog: z.array(catalogItemSchema).parse(items.data) }));
  } catch (error) {
    // Nur die Art des Fehlers, keine Inhalte der Anfrage.
    console.error("Vermessung aus Fotos fehlgeschlagen:", error instanceof Error ? `${error.name}: ${error.message.slice(0, 300)}` : "unbekannt");
    return fail(502, unavailable);
  }
}
