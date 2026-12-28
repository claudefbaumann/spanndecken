import { describe, expect, it, vi } from "vitest";
import { roomMetrics } from "@/lib/domain/geometry";
import { applyProposal, measurementRequestSchema, toProposal, type Estimate } from "@/lib/domain/photo";
import { newRoom } from "@/lib/domain/project";
import { roomSchema, type CatalogItem } from "@/lib/domain/types";

vi.mock("server-only", () => ({}));
import { POST } from "@/app/api/projekte/[id]/vermessung/route";

const lamp = (code: string, patch: Partial<CatalogItem> = {}): CatalogItem => ({
  id: code, code, group: "light", label: code, unit: "stk", price: 1, placeholder: false, active: true, system: false, sort_order: 0, meta: {}, ...patch,
});
const catalog = [lamp("spot"), lamp("alt", { active: false }), lamp("profil", { unit: "m" })];
const estimate: Estimate = {
  usable: true, problem: null, shape: "rect", width_cm: 512.4, depth_cm: 398.6, cut_width_cm: null, cut_depth_cm: null, points_cm: [],
  height_cm: 250, uncertainty_percent: 10, reasoning: "Tür", lamps: [], tips: [],
};
const proposalOf = (patch: Partial<Estimate>) => {
  const result = toProposal({ ...estimate, ...patch }, catalog);
  if (!result.usable) throw new Error(result.problem);
  return result.proposal;
};

describe("Vorschlag aus Fotos", () => {
  it("rundet Masse auf Zentimeter", () => {
    expect(proposalOf({}).shape).toMatchObject({ kind: "rect", width: 512, depth: 399 });
  });

  it("weist unbrauchbare Schätzungen ab", () => {
    const bad: Partial<Estimate>[] = [
      { usable: false, problem: null }, { width_cm: null }, { width_cm: -5 }, { width_cm: 1e9 },
      { shape: "l", cut_width_cm: 600, cut_depth_cm: 100 }, { shape: "free", points_cm: [{ x: 0, y: 0 }, { x: 100, y: 0 }] },
      { shape: "free", points_cm: [{ x: 0, y: 0 }, { x: 400, y: 400 }, { x: 400, y: 0 }, { x: 0, y: 400 }] },
    ];
    for (const patch of bad) expect(toProposal({ ...estimate, ...patch }, catalog), JSON.stringify(patch)).toMatchObject({ usable: false, problem: expect.stringMatching(/\S/) });
  });

  it("übernimmt nur bekannte, zählbare Leuchten und plausible Höhen", () => {
    const proposal = proposalOf({ height_cm: 40, lamps: [{ code: "spot", count: 4 }, { code: "alt", count: 1 }, { code: "profil", count: 2 }, { code: "x", count: 1 }] });
    expect(proposal.lamps).toEqual({ spot: 4 });
    expect(proposal.heightCm).toBeNull();
  });

  it("ändert den Raum erst beim Übernehmen und kennzeichnet ihn", () => {
    const room = { ...newRoom(catalog, "Raum 1"), areaOverride: 99, quantities: { spot: 2, profil: 3 } };
    const changed = { ...room, ...applyProposal(room, { ...proposalOf({}), heightCm: null, lamps: { spot: 0 } }) };
    expect(changed).toMatchObject({ estimated: true, heightCm: room.heightCm, areaOverride: null, quantities: { profil: 3 } });
    expect(roomMetrics(changed).area).toBeCloseTo(20.43, 2);
  });

  it("liest Projekte, die vor dieser Funktion gespeichert wurden", () => {
    const { estimated, ...old } = newRoom(catalog, "Raum 1");
    expect(estimated).toBe(false);
    expect(roomSchema.parse({ ...old, surface: "matt", color: "weiss", height: "h25" }).estimated).toBe(false);
  });

  it("verlangt nur bei Fotos ein Referenzmass", () => {
    const id = crypto.randomUUID();
    const valid = (request: object) => measurementRequestSchema.safeParse({ references: [], consent: true, ...request }).success;
    expect(valid({ source: "photos", roomId: id })).toBe(false);
    expect(valid({ source: "plan", fileId: id, roomName: "" })).toBe(true);
    expect(valid({ source: "plan", fileId: id, roomName: "", consent: false })).toBe(false);
  });

  it("ist ohne Schlüssel ausgeschaltet", async () => {
    vi.stubEnv("ANTHROPIC_API_KEY", "");
    const response = await POST(new Request("http://localhost", { method: "POST" }), { params: Promise.resolve({ id: crypto.randomUUID() }) });
    expect(response.status).toBe(404);
    vi.unstubAllEnvs();
  });
});
