import { createHash, timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { supabaseKey, supabaseUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

const hash = (value: string) => createHash("sha256").update(value).digest();

/** Vom Zeitplan in vercel.json aufgerufen; Vercel sendet CRON_SECRET als Bearer-Token mit. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const sent = request.headers.get("authorization") ?? "";
  if (!secret || !timingSafeEqual(hash(sent), hash(`Bearer ${secret}`))) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const supabase = createClient(supabaseUrl(), supabaseKey(), { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await supabase.rpc("heartbeat");
  if (error) {
    console.error("Supabase antwortet nicht:", error.message);
    return Response.json({ ok: false }, { status: 503 });
  }
  return Response.json({ ok: true, zeit: data });
}
