import type { CatalogItem, Room } from "@/lib/domain/types";

export function RoomSummary({ rooms, catalog }: { rooms: Room[]; catalog: CatalogItem[] }) {
  const label = (code: string) => catalog.find((item) => item.code === code)?.label;
  return (
    <ul className="space-y-1 text-sm">
      {rooms.map((room) => (
        <li key={room.id}>
          <strong className="font-medium">{room.name}:</strong> Raumhöhe {room.heightCm} cm, Abhängehöhe {label(room.height)}, {label(room.surface)},{" "}
          {room.color === "wunschfarbe" ? `Wunschfarbe ${room.customHex}` : label(room.color)}
          {room.estimated && ", Masse geschätzt"}
        </li>
      ))}
    </ul>
  );
}
