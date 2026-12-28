import { isValidShape } from "./geometry";
import type { CatalogItem, ProjectConfig, Room } from "./types";

export const steps = [
  { id: "raum", label: "Raum" },
  { id: "decke", label: "Decke" },
  { id: "licht", label: "Licht" },
  { id: "extras", label: "Extras" },
  { id: "standort", label: "Standort" },
  { id: "dateien", label: "Dateien" },
  { id: "kontakt", label: "Kontakt" },
] as const;
export type StepId = (typeof steps)[number]["id"];

const firstActive = (catalog: CatalogItem[], group: CatalogItem["group"]) =>
  catalog.filter((item) => item.group === group && item.active).sort((a, b) => a.sort_order - b.sort_order)[0]?.code ?? "";

export function newRoom(catalog: CatalogItem[], name: string): Room {
  return {
    id: crypto.randomUUID(),
    name,
    shape: { kind: "rect", width: 500, depth: 400, cutWidth: 200, cutDepth: 150, points: [] },
    estimated: false,
    areaOverride: null,
    perimeterOverride: null,
    extraCorners: 0,
    heightCm: 250,
    height: firstActive(catalog, "height"),
    surface: firstActive(catalog, "surface"),
    color: firstActive(catalog, "color"),
    customHex: "#8fa6b2",
    perforation: false,
    print: false,
    quantities: {},
  };
}

export function newConfig(catalog: CatalogItem[], email = ""): ProjectConfig {
  return {
    v: 1,
    site: { street: "", zip: "", city: "", floor: 0, parking: null, trips: 1 },
    rooms: [newRoom(catalog, "Raum 1")],
    contact: { lastName: "", firstName: "", phone: "", email, note: "", via: null },
  };
}

export const isValidZip = (zip: string) => /^[1-9]\d{3}$/.test(zip.trim());
export const isValidEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
export const isValidPhone = (phone: string) => /^\+?[\d\s()/.-]{9,}$/.test(phone.trim());

export type Issue = { step: StepId; field: string; message: string; roomId?: string };

/** Alles, was für eine Anfrage noch fehlt. */
export function findIssues(config: ProjectConfig): Issue[] {
  const issues: Issue[] = [];
  for (const room of config.rooms) {
    const where = config.rooms.length > 1 ? ` (${room.name})` : "";
    if (!isValidShape(room.shape)) issues.push({ step: "raum", field: "shape", roomId: room.id, message: `Raumform prüfen${where}` });
    if (!room.surface) issues.push({ step: "decke", field: "surface", roomId: room.id, message: `Oberfläche wählen${where}` });
  }
  if (!isValidZip(config.site.zip)) issues.push({ step: "standort", field: "zip", message: "Vierstellige PLZ angeben" });
  if (!config.contact.lastName.trim()) issues.push({ step: "kontakt", field: "lastName", message: "Name angeben" });
  if (!isValidPhone(config.contact.phone)) issues.push({ step: "kontakt", field: "phone", message: "Gültige Telefonnummer angeben" });
  if (!isValidEmail(config.contact.email)) issues.push({ step: "kontakt", field: "email", message: "Gültige E-Mail-Adresse angeben" });
  return issues;
}
