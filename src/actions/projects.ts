"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { fileKinds, getPriceBasis, getProject, requireUser } from "@/lib/data";
import { findIssues, newConfig } from "@/lib/domain/project";
import { projectConfigSchema, projectStatuses } from "@/lib/domain/types";
import { mailRequest } from "@/lib/mail";

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string; conflict?: boolean };

const failed = { ok: false, error: "Das hat nicht geklappt. Bitte versuche es nochmals." } as const;
const id = z.uuid();
const title = z.string().trim().min(1, "Projektname angeben").max(120);

export async function createProject() {
  const { supabase, user } = await requireUser();
  const { catalog } = await getPriceBasis();
  const { data, error } = await supabase
    .from("projects").insert({ title: "Neues Projekt", config: newConfig(catalog, user.email) }).select("id").single();
  if (error) throw new Error("Projekt konnte nicht angelegt werden", { cause: error });
  redirect(`/projekte/${data.id}`);
}

const saveInput = z.object({ id, version: z.number().int(), title, config: projectConfigSchema });

export async function saveProject(input: z.input<typeof saveInput>): Promise<Result<{ version: number }>> {
  const parsed = saveInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Einige Eingaben sind ungültig und wurden nicht gespeichert." };
  const { supabase } = await requireUser();
  const { id: projectId, version, ...values } = parsed.data;
  const { data, error } = await supabase
    .from("projects").update(values).eq("id", projectId).eq("version", version).select("version").maybeSingle();
  if (error) return failed;
  if (!data) {
    return { ok: false, conflict: true, error: "Das Projekt wurde inzwischen an anderer Stelle geändert. Lade die Seite neu, um weiterzuarbeiten." };
  }
  return { ok: true, version: data.version };
}

export async function duplicateProject(projectId: string): Promise<Result> {
  const { supabase } = await requireUser();
  const { project } = await getProject(projectId);
  const config = { ...project.config, rooms: project.config.rooms.map((room) => ({ ...room, id: crypto.randomUUID() })) };
  const { error } = await supabase.from("projects").insert({ title: `Kopie von ${project.title}`.slice(0, 120), config });
  if (error) return failed;
  revalidatePath("/projekte");
  return { ok: true };
}

export async function deleteProject(projectId: string): Promise<Result> {
  const { supabase, user } = await requireUser();
  const { project } = await getProject(projectId);
  if (project.status !== "entwurf" && !user.isAdmin) return { ok: false, error: "Ziehe die Anfrage zuerst zurück." };
  const files = await supabase.from("project_files").select("path").eq("project_id", project.id);
  if (files.error) return failed;
  if (files.data.length > 0) {
    const { error } = await supabase.storage.from("projektdateien").remove(files.data.map((file) => file.path));
    if (error) return failed;
  }
  const { error } = await supabase.from("projects").delete().eq("id", project.id);
  if (error) return failed;
  revalidatePath("/projekte");
  revalidatePath("/admin");
  return { ok: true };
}

export async function changeStatus(projectId: string, status: string): Promise<Result> {
  const target = z.enum(projectStatuses).safeParse(status);
  if (!target.success) return failed;
  const { supabase, user } = await requireUser();
  const { project } = await getProject(projectId);
  if (target.data === "angefragt" && findIssues(project.config).length > 0) {
    return { ok: false, error: "Es fehlen noch Angaben für die Anfrage." };
  }
  if (project.status === "angefragt" && target.data === "offeriert") return failed; // nur über die geprüfte Freigabe
  const { data, error } = await supabase
    .from("projects").update({ status: target.data }).eq("id", project.id).eq("version", project.version).select("id").maybeSingle();
  if (error || !data) {
    return { ok: false, error: user.isAdmin ? failed.error : "Der Status hat sich inzwischen geändert. Lade die Seite neu." };
  }
  if (project.status === "entwurf") await mailRequest(project);
  revalidatePath("/projekte", "layout");
  revalidatePath("/admin", "layout");
  return { ok: true };
}

const extensions: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif", "application/pdf": "pdf",
};
const fileInput = z.object({
  projectId: id,
  kind: z.enum(fileKinds),
  roomId: z.uuid().nullable().default(null),
  name: z.string().trim().min(1).max(200),
  size: z.number().int().min(1).max(10 * 1024 * 1024),
  mimeType: z.string().refine((type) => type in extensions),
}).refine((file) => (file.kind === "vermessung") === (file.roomId !== null));

/** Erfasst die Datei und gibt eine kurzlebige Adresse zurück, an die der Browser sie direkt hochlädt. */
export async function prepareUpload(input: z.input<typeof fileInput>): Promise<Result<{ fileId: string; uploadUrl: string }>> {
  const parsed = fileInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Nur Bilder (JPG, PNG, WebP, HEIC) oder PDF bis 10 MB sind möglich." };
  const { projectId, kind, roomId, name, size, mimeType } = parsed.data;
  if (kind === "druckmotiv" && !["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
    return { ok: false, error: "Das Druckmotiv muss ein JPG, PNG oder WebP sein." };
  }
  if (kind === "vermessung" && mimeType !== "image/jpeg") return { ok: false, error: "Für die Vermessung sind nur JPG-Fotos möglich." };
  const { supabase } = await requireUser();
  const path = `${projectId}/${kind}/${crypto.randomUUID()}.${extensions[mimeType]}`;
  const { data: file, error } = await supabase
    .from("project_files").insert({ project_id: projectId, kind, room_id: roomId, name, size, mime_type: mimeType, path }).select("id").single();
  if (error) return error.code === "23514" ? { ok: false, error: "Höchstens 40 Dateien pro Projekt." } : failed;
  const signed = await supabase.storage.from("projektdateien").createSignedUploadUrl(path);
  if (signed.error) {
    await supabase.from("project_files").delete().eq("id", file.id);
    return failed;
  }
  return { ok: true, fileId: file.id, uploadUrl: signed.data.signedUrl };
}

export async function deleteFile(fileId: string): Promise<Result> {
  if (!id.safeParse(fileId).success) return failed;
  const { supabase } = await requireUser();
  const { data: file } = await supabase.from("project_files").select("path").eq("id", fileId).maybeSingle();
  if (!file) return failed;
  const removed = await supabase.storage.from("projektdateien").remove([file.path]);
  if (removed.error) return failed;
  const { error } = await supabase.from("project_files").delete().eq("id", fileId);
  return error ? failed : { ok: true };
}
