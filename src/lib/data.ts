import "server-only";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { withOverrides } from "@/lib/domain/pricing";
import { createClient } from "@/lib/supabase/server";
import {
  catalogItemSchema, discountsSchema, noTerms, priceBasisSchema, priceOverridesSchema, projectConfigSchema, projectStatuses, settingsSchema, type OfferTerms, type PriceBasis, type ProjectStatus,
} from "@/lib/domain/types";

export const fileKinds = ["grundriss", "bestand", "einbauten", "druckmotiv", "vermessung"] as const;
export type FileKind = (typeof fileKinds)[number];

export const requireUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/anmelden");
  const { data: profile, error } = await supabase
    .from("profiles").select("id, email, full_name, role").eq("id", data.claims.sub).maybeSingle();
  if (error) throw new Error("Profil konnte nicht geladen werden", { cause: error });
  if (!profile) redirect("/anmelden");
  return {
    supabase,
    user: {
      id: profile.id as string,
      email: profile.email as string,
      name: profile.full_name as string,
      isAdmin: profile.role === "admin",
    },
  };
});

/** Für Benutzer ohne Rolle sieht die Verwaltung aus, als gäbe es sie nicht. */
export async function requireAdmin() {
  const session = await requireUser();
  if (!session.user.isAdmin) notFound();
  return session;
}

export const getPriceBasis = cache(async (): Promise<PriceBasis> => {
  const { supabase } = await requireUser();
  const [catalog, settings] = await Promise.all([
    supabase.from("catalog_items").select("*").order("group").order("sort_order"),
    supabase.from("settings").select("*").single(),
  ]);
  if (catalog.error || settings.error) {
    throw new Error("Katalog konnte nicht geladen werden", { cause: catalog.error ?? settings.error });
  }
  return { catalog: z.array(catalogItemSchema).parse(catalog.data), settings: settingsSchema.parse(settings.data) };
});

const projectSchema = z.object({
  id: z.string(),
  owner_id: z.string(),
  title: z.string(),
  status: z.enum(projectStatuses),
  config: projectConfigSchema,
  price_snapshot: priceBasisSchema.nullable(),
  price_overrides: priceOverridesSchema,
  discounts: discountsSchema,
  cash_discount: z.coerce.number(),
  requested_at: z.string().nullable(),
  released_at: z.string().nullable(),
  offer_number: z.string().nullable(),
  version: z.number(),
  created_at: z.string(),
  updated_at: z.string(),
});

/**
 * Entwürfe rechnen mit aktuellen Preisen, freigegebene Offerten mit den abgelegten. Während der Prüfung sehen Admins,
 * was sie freigeben würden, und der Benutzer weiterhin die Preise seiner Anfrage.
 */
export function basisFor(project: Pick<z.infer<typeof projectSchema>, "status" | "price_snapshot" | "price_overrides">, current: PriceBasis, isAdmin: boolean) {
  if (project.status === "angefragt" && isAdmin) return withOverrides(current, project.price_overrides);
  return project.price_snapshot ?? current;
}

/** Rabatt und Skonto sieht der Benutzer erst mit der Freigabe. */
export function termsFor(project: Pick<z.infer<typeof projectSchema>, "status" | "discounts" | "cash_discount">, isAdmin: boolean): OfferTerms {
  if (project.status === "angefragt" && !isAdmin) return noTerms;
  return { discounts: project.discounts, cashDiscount: project.cash_discount };
}

export type ProjectFile = { id: string; kind: FileKind; name: string; mime_type: string; room_id: string | null; url: string | null };

export async function getProject(id: string) {
  const { supabase, user } = await requireUser();
  if (!z.uuid().safeParse(id).success) notFound();
  const { data, error } = await supabase.from("projects").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("Projekt konnte nicht geladen werden", { cause: error });
  if (!data) notFound();
  const project = projectSchema.parse(data);
  const basis = basisFor(project, await getPriceBasis(), user.isAdmin);
  return { project, basis, terms: termsFor(project, user.isAdmin), user };
}

export async function getProjectFiles(projectId: string): Promise<ProjectFile[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("project_files").select("id, kind, name, mime_type, room_id, path").eq("project_id", projectId).order("created_at");
  if (error) throw new Error("Dateien konnten nicht geladen werden", { cause: error });
  if (data.length === 0) return [];
  const { data: signed } = await supabase.storage.from("projektdateien").createSignedUrls(data.map((f) => f.path), 3600);
  const urls = new Map(signed?.map((s) => [s.path, s.signedUrl]));
  return data.map(({ path, ...file }) => ({ ...file, url: urls.get(path) ?? null }));
}

export async function listProjects(scope: "own" | "all", statuses?: ProjectStatus[]) {
  const { supabase, user } = scope === "all" ? await requireAdmin() : await requireUser();
  let query = supabase
    .from("projects")
    .select("id, title, status, updated_at, config, price_snapshot, price_overrides, discounts, cash_discount, requested_at, released_at, offer_number, owner:profiles(email, full_name)")
    .order("updated_at", { ascending: false })
    .limit(500);
  if (scope === "own") query = query.eq("owner_id", user.id);
  if (statuses) query = query.in("status", statuses);
  const { data, error } = await query;
  if (error) throw new Error("Projekte konnten nicht geladen werden", { cause: error });
  const row = projectSchema.omit({ owner_id: true, version: true, created_at: true })
    .extend({ owner: z.object({ email: z.string(), full_name: z.string() }).nullable() });
  // Ein einzelnes unlesbares Projekt darf nicht die ganze Liste sperren.
  return data.flatMap((entry) => {
    const parsed = row.safeParse(entry);
    if (!parsed.success) console.error("Projekt nicht lesbar:", entry.id, parsed.error.issues[0]?.path.join("."));
    return parsed.success ? [parsed.data] : [];
  });
}

export async function countOpenRequests() {
  const { supabase } = await requireAdmin();
  const { count, error } = await supabase.from("projects").select("id", { count: "exact", head: true }).eq("status", "angefragt");
  if (error) throw new Error("Offertanfragen konnten nicht gezählt werden", { cause: error });
  return count ?? 0;
}

/** Zeitpunkt der letzten E-Mail an den Kunden seit der Freigabe. */
export async function getReleaseMail(projectId: string, releasedAt: string) {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("mail_log").select("created_at").eq("project_id", projectId).eq("kind", "freigabe").gte("created_at", releasedAt)
    .order("created_at", { ascending: false }).limit(1).maybeSingle();
  if (error) throw new Error("Mailprotokoll konnte nicht geladen werden", { cause: error });
  return data ? (data.created_at as string) : null;
}

export type Branding = { url: string; width: number; height: number } | null;

/** Hochgeladenes Logo, auch vor der Anmeldung lesbar. Bei einem Fehler gilt das mitgelieferte. */
export const getBranding = cache(async (): Promise<Branding> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("branding").select("logo_path, logo_width, logo_height").maybeSingle();
  if (error) console.error("Logo nicht lesbar:", error.message);
  if (!data?.logo_path) return null;
  return { url: supabase.storage.from("firma").getPublicUrl(data.logo_path).data.publicUrl, width: data.logo_width, height: data.logo_height };
});
