import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { beforeAll, describe, expect, it } from "vitest";

// Läuft gegen die lokale Supabase-Umgebung und prüft die Zugriffsregeln an der App vorbei.
const url = process.env.SUPABASE_URL ?? "";
const publishable = process.env.SUPABASE_PUBLISHABLE_KEY ?? "";
const secret = process.env.SUPABASE_SECRET_KEY ?? "";
const local = /^http:\/\/(127\.0\.0\.1|localhost):/.test(url);

const options = { auth: { persistSession: false, autoRefreshToken: false } };

describe.skipIf(!local || !secret)("Zugriffsregeln", () => {
  let anna: SupabaseClient, beat: SupabaseClient, admin: SupabaseClient, anon: SupabaseClient, service: SupabaseClient;
  let annaId: string, adminId: string, project: string;

  async function person(name: string) {
    const email = `${name}-${crypto.randomUUID()}@example.test`;
    const { data, error } = await service.auth.admin.createUser({ email, password: "lokaler-test-123", email_confirm: true });
    if (error) throw error;
    const client = createClient(url, publishable, options);
    const signedIn = await client.auth.signInWithPassword({ email, password: "lokaler-test-123" });
    if (signedIn.error) throw signedIn.error;
    return { client, id: data.user.id };
  }

  beforeAll(async () => {
    service = createClient(url, secret, options);
    anon = createClient(url, publishable, options);
    ({ client: anna, id: annaId } = await person("anna"));
    ({ client: beat } = await person("beat"));
    ({ client: admin, id: adminId } = await person("admin"));
    const promoted = await service.from("profiles").update({ role: "admin" }).eq("id", adminId);
    if (promoted.error) throw promoted.error;
    const created = await anna.from("projects").insert({ title: "Annas Projekt", config: { v: 1 } }).select("id").single();
    if (created.error) throw created.error;
    project = created.data.id;
  }, 30_000);

  it("zeigt ohne Anmeldung nichts", async () => {
    for (const table of ["profiles", "projects", "project_files", "catalog_items", "settings"]) {
      const { data, error } = await anon.from(table).select("*");
      expect(error ?? data).not.toEqual(expect.arrayContaining([expect.anything()]));
      expect(error).not.toBeNull();
    }
  });

  it("erlaubt ohne Anmeldung nur das Lebenszeichen", async () => {
    const { data, error } = await anon.rpc("heartbeat");
    expect(error).toBeNull();
    expect(Date.parse(data)).not.toBeNaN();
  });

  it("zeigt das Logo allen und lässt es nur Admins ändern", async () => {
    expect((await anon.from("branding").select("logo_path")).data).toHaveLength(1);
    const values = { logo_path: null, logo_width: null, logo_height: null };
    expect((await anon.from("branding").update(values).eq("id", true)).error?.code).toBe("42501");
    expect((await anna.from("branding").update(values).eq("id", true).select()).data).toEqual([]);
    expect((await admin.from("branding").update({ logo_path: "https://example.test/x.png" }).eq("id", true)).error?.code).toBe("23514");
    const file = new Blob(["x"], { type: "image/png" });
    for (const client of [anon, anna]) expect((await client.storage.from("firma").upload(`logo-${crypto.randomUUID()}.png`, file)).error).not.toBeNull();
  });

  it("trennt die Projekte der Benutzer", async () => {
    expect((await beat.from("projects").select("id").eq("id", project)).data).toEqual([]);
    expect((await beat.from("projects").update({ title: "x" }).eq("id", project).select()).data).toEqual([]);
    expect((await beat.from("projects").delete().eq("id", project).select()).data).toEqual([]);
    expect((await admin.from("projects").select("id").eq("id", project)).data).toHaveLength(1);
  });

  it("verhindert fremde Besitzer und gefälschte Preise", async () => {
    expect((await beat.from("projects").insert({ title: "x", config: {}, owner_id: annaId })).error?.code).toBe("42501");
    expect((await anna.from("projects").update({ price_snapshot: {} }).eq("id", project)).error?.code).toBe("42501");
    expect((await anna.from("projects").update({ version: 99 }).eq("id", project)).error?.code).toBe("42501");
  });

  it("lässt nur Admins Rollen, Katalog und Einstellungen ändern", async () => {
    expect((await anna.from("profiles").update({ role: "admin" }).eq("id", annaId)).error?.code).toBe("42501");
    expect((await anna.from("catalog_items").update({ price: 1 }).eq("code", "matt").select()).data).toEqual([]);
    expect((await anna.from("catalog_items").insert({ code: "gratis", group: "light", label: "x", unit: "stk" })).error?.code).toBe("42501");
    expect((await anna.from("settings").update({ vat_rate: 0 }).eq("id", true).select()).data).toEqual([]);
    expect((await admin.from("catalog_items").update({ sort_order: 10 }).eq("code", "matt").select()).data).toHaveLength(1);
    expect((await admin.from("catalog_items").delete().eq("code", "matt")).error?.code).toBe("42501");
  });

  it("sortiert eine Gruppe nur vollständig und nur für Admins", async () => {
    const read = async () => (await admin.from("catalog_items").select("id").eq("group", "surface").order("sort_order")).data!.map((row) => row.id as string);
    const order = (client: SupabaseClient, item_ids: string[]) => client.rpc("reorder_catalog", { item_group: "surface", item_ids });
    const original = await read();
    const reversed = original.toReversed();
    expect((await order(anon, reversed)).error?.code).toBe("42501");
    expect((await order(anna, reversed)).error?.code).toBe("42501");
    expect((await order(admin, reversed.slice(1))).error?.code).toBe("23514");
    expect((await order(admin, [...reversed, reversed[0]])).error?.code).toBe("23514");
    expect((await order(admin, reversed)).error).toBeNull();
    expect(await read()).toEqual(reversed);
    await order(admin, original);
    expect(await read()).toEqual(original);
  });

  it("zeigt Benutzern nur das eigene Profil", async () => {
    expect((await anna.from("profiles").select("id")).data).toEqual([{ id: annaId }]);
    expect((await admin.from("profiles").select("id")).data!.length).toBeGreaterThan(2);
  });

  it("erlaubt nur vorgesehene Statuswechsel und friert Preise ein", async () => {
    const status = (client: SupabaseClient, value: string) =>
      client.from("projects").update({ status: value }).eq("id", project).select("status, price_snapshot, version").single();
    expect((await status(anna, "offeriert")).error?.code).toBe("42501");
    const requested = await status(anna, "angefragt");
    expect(requested.data!.price_snapshot.catalog.length).toBeGreaterThan(30);
    expect(requested.data!.price_snapshot.settings).toMatchObject({ vat_rate: 8.1 });
    expect((await anna.from("projects").update({ title: "nachträglich" }).eq("id", project)).error?.code).toBe("42501");
    expect((await anna.from("projects").delete().eq("id", project).select()).data).toEqual([]);
    expect((await status(anna, "entwurf")).data!.price_snapshot).toBeNull();
    await status(anna, "angefragt");
    expect((await status(admin, "angenommen")).error?.code).toBe("42501"); // zuerst freigeben
    expect((await status(admin, "offeriert")).data!.status).toBe("offeriert");
    expect((await status(anna, "entwurf")).error?.code).toBe("42501");
    await status(admin, "angefragt");
    await status(admin, "entwurf");
  });

  it("legt bei der Freigabe die dann gültigen Preise ab und sperrt die Offerte", async () => {
    const change = (client: SupabaseClient, values: object) =>
      client.from("projects").update(values).eq("id", project).select("price_snapshot, price_overrides, discounts, cash_discount, requested_at, released_at, offer_number").single();
    const { data: item } = await service.from("catalog_items")
      .insert({ code: `test-${crypto.randomUUID().slice(0, 8)}`, group: "extra", label: "Testposition", unit: "stk", price: 10, active: false, placeholder: true }).select("id, code").single();
    const setPrice = (price: number) => service.from("catalog_items").update({ price }).eq("id", item!.id);
    const stored = (row: { price_snapshot: { catalog: { code: string; price: number; placeholder: boolean }[] } }, code: string) => row.price_snapshot.catalog.find((c) => c.code === code);
    try {
      expect((await change(anna, { price_overrides: { matt: 1 } })).error?.code).toBe("42501");
      const requested = (await change(anna, { status: "angefragt" })).data!;
      expect(requested).toMatchObject({ released_at: null, price_overrides: {} });
      expect(requested.requested_at).not.toBeNull();
      expect((await change(anna, { price_overrides: { matt: 1 } })).error?.code).toBe("42501");
      expect((await change(admin, { price_overrides: { matt: -1 } })).error?.code).toBe("23514");
      expect((await change(admin, { price_overrides: { matt: "gratis" } })).error?.code).toBe("23514");
      expect((await change(admin, { config: { v: 1, geprueft: true } })).error).toBeNull();
      for (const values of [{ discounts: { matt: 5 } }, { cash_discount: 2 }]) expect((await change(anna, values)).error?.code).toBe("42501");
      for (const values of [{ discounts: { matt: 101 } }, { discounts: { matt: "alles" } }, { cash_discount: 101 }]) expect((await change(admin, values)).error?.code).toBe("23514");

      await setPrice(20);
      const released = (await change(admin, { status: "offeriert", price_overrides: { matt: 77.5 }, discounts: { matt: 100 }, cash_discount: 2 })).data!;
      expect(released.released_at).not.toBeNull();
      expect(released.offer_number).toMatch(/^\d{2}_\d{3,}$/);
      expect(released).toMatchObject({ discounts: { matt: 100 }, cash_discount: 2 });
      expect((await change(admin, { offer_number: "26_001" })).error?.code).toBe("42501");
      expect(stored(released, item!.code)).toMatchObject({ price: 20, placeholder: true });
      expect(stored(released, "matt")).toMatchObject({ price: 77.5, placeholder: false });

      await setPrice(30);
      const read = await anna.from("projects").select("price_snapshot").eq("id", project).single();
      expect(stored(read.data!, item!.code)?.price).toBe(20);
      for (const values of [{ title: "x" }, { config: { v: 1 } }, { price_overrides: {} }, { discounts: {} }, { cash_discount: 0 }, { status: "entwurf" }]) {
        expect((await change(admin, values)).error?.code).toBe("42501");
      }
      expect((await change(admin, { status: "angefragt" })).data!.released_at).toBeNull();
      const again = (await change(admin, { status: "offeriert" })).data!;
      expect(stored(again, item!.code)?.price).toBe(30);
      expect(again.offer_number).toBe(released.offer_number);
    } finally {
      await change(admin, { status: "angefragt" });
      await change(admin, { status: "entwurf" });
      await service.from("catalog_items").delete().eq("id", item!.id);
    }
  });

  it("gibt Empfänger nur dem Server und begrenzt die Mails", async () => {
    for (const client of [anon, anna, admin]) expect((await client.rpc("claim_request_mail", { pid: project })).error?.code).toBe("42501");
    const claim = async () => ((await service.rpc("claim_request_mail", { pid: project })).data as { email: string }[]).map((row) => row.email);
    const status = (value: string) => anna.from("projects").update({ status: value }).eq("id", project);
    expect(await claim()).toEqual([]); // Entwurf
    await status("angefragt");
    const adminEmail = (await admin.from("profiles").select("email").eq("id", adminId).single()).data!.email;
    const [first, second] = await Promise.all([claim(), claim()]);
    expect([first, second].filter((emails) => emails.includes(adminEmail))).toHaveLength(1);
    expect([first, second].some((emails) => emails.length === 0)).toBe(true);
    expect((await anna.from("mail_log").select("id")).data).toEqual([]);
    expect((await anna.from("mail_log").insert({ project_id: project, owner_id: annaId, kind: "freigabe" })).error?.code).toBe("42501");
    expect((await admin.from("mail_log").select("id").eq("project_id", project)).data).toHaveLength(1);
    await status("entwurf");
  });

  it("begrenzt Auswertungen von Fotos", async () => {
    const book = (client: SupabaseClient) => client.rpc("book_photo_measurement", { pid: project });
    expect((await book(anon)).error?.code).toBe("42501");
    expect((await book(beat)).error?.code).toBe("42501");
    expect((await anna.from("photo_measurements").insert({ user_id: annaId, project_id: project })).error?.code).toBe("42501");
    const bookings = await Promise.all(Array.from({ length: 12 }, () => book(anna)));
    expect(bookings.filter(({ error }) => !error)).toHaveLength(10);
    expect(bookings.find(({ error }) => error)?.error?.code).toBe("23514");
    expect((await anna.from("photo_measurements").delete().eq("user_id", annaId)).error?.code).toBe("42501");
    expect((await beat.from("photo_measurements").select("id")).data).toEqual([]);
    await service.from("photo_measurements").delete().eq("user_id", annaId);
  });

  it("ordnet Fotos zum Vermessen einem Raum zu", async () => {
    const row = (kind: string) => ({ project_id: project, kind, path: `${project}/${kind}/${crypto.randomUUID()}.jpg`, name: "a.jpg", size: 4, mime_type: "image/jpeg" });
    expect((await anna.from("project_files").insert(row("vermessung"))).error?.code).toBe("23514");
    expect((await anna.from("project_files").insert({ ...row("bestand"), room_id: crypto.randomUUID() })).error?.code).toBe("23514");
    expect((await anna.from("project_files").insert({ ...row("vermessung"), room_id: crypto.randomUUID() })).error).toBeNull();
  });

  it("schützt Dateien über das Projekt", async () => {
    const path = `${project}/bestand/${crypto.randomUUID()}.png`;
    const image = new Blob([new Uint8Array([137, 80, 78, 71])], { type: "image/png" });
    const row = { project_id: project, kind: "bestand", path, name: "a.png", size: 4, mime_type: "image/png" };
    const bucket = (client: SupabaseClient) => client.storage.from("projektdateien");

    expect((await beat.from("project_files").insert(row)).error?.code).toBe("42501");
    expect((await bucket(anna).upload(path, image)).error).not.toBeNull(); // noch nicht erfasst
    expect((await anna.from("project_files").insert(row)).error).toBeNull();
    expect((await bucket(beat).upload(path, image)).error).not.toBeNull();
    expect((await bucket(anna).upload(path, image)).error).toBeNull();
    expect((await bucket(beat).download(path)).error).not.toBeNull();
    expect((await bucket(anna).download(path)).error).toBeNull();
    expect((await bucket(beat).remove([path])).data).toEqual([]);
    expect((await bucket(anna).remove([path])).data).toHaveLength(1);
  });
});
