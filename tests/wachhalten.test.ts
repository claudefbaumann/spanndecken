import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const rpc = vi.hoisted(() => vi.fn());
vi.mock("@supabase/supabase-js", () => ({ createClient: () => ({ rpc }) }));

import { GET } from "@/app/api/wachhalten/route";

const call = (authorization?: string) =>
  GET(new Request("http://localhost/api/wachhalten", { headers: authorization ? { authorization } : {} }));

describe("Datenbank wach halten", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    rpc.mockReset();
  });

  function configure(secret: string) {
    vi.stubEnv("SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "test");
    vi.stubEnv("CRON_SECRET", secret);
  }

  it("weist Aufrufe ohne gültiges Geheimnis ab", async () => {
    configure("geheim");
    expect((await call()).status).toBe(401);
    expect((await call("Bearer falsch")).status).toBe(401);
    configure("");
    expect((await call("Bearer ")).status).toBe(401);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("fragt die Datenbank ab", async () => {
    configure("geheim");
    rpc.mockResolvedValue({ data: "2026-12-28T00:00:00Z", error: null });
    expect((await call("Bearer geheim")).status).toBe(200);
    expect(rpc).toHaveBeenCalledExactlyOnceWith("heartbeat");
  });

  it("meldet eine Störung", async () => {
    configure("geheim");
    vi.spyOn(console, "error").mockImplementation(() => {});
    rpc.mockResolvedValue({ data: null, error: { message: "pausiert" } });
    expect((await call("Bearer geheim")).status).toBe(503);
  });
});
