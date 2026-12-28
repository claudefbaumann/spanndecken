import "server-only";
import sharp from "sharp";

export class LogoError extends Error {}

const formats = ["png", "jpeg", "webp", "svg"];
/** Ab dieser Deckkraft (von 255) zählt ein Bildpunkt zum Logo; darunter liegt Rauschen von JPG-Dateien. */
const visible = 20;

/**
 * Zeichnet das Logo neu: weisser Hintergrund wird durchsichtig, leerer Rand fällt weg, Ergebnis ist immer ein PNG.
 * So gelangt keine fremde Datei in den öffentlichen Speicher.
 */
export async function prepareLogo(input: Buffer) {
  const options = { limitInputPixels: 50_000_000 };
  const meta = await sharp(input, options).metadata().catch(() => null);
  if (!meta?.format || !formats.includes(meta.format)) throw new LogoError("Diese Datei ist kein lesbares Bild. Verwende PNG, JPG, WebP oder SVG.");

  const vector = meta.format === "svg";
  const { data, info } = await sharp(input, { ...options, ...(vector && { density: Math.min(600, Math.max(72, (72 * 1600) / (meta.width || 1600))) }) })
    .rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .toColourspace("srgb").ensureAlpha().raw().toBuffer({ resolveWithObject: true })
    .catch(() => { throw new LogoError("Dieses Bild konnte nicht gelesen werden. Versuche es mit einer PNG-Datei."); });
  const { width, height } = info;

  if (hasWhiteBackground(data, width, height)) {
    for (let i = 0; i < data.length; i += 4) {
      // Rechnet Weiss aus der Farbe heraus: Auf weissem Grund sieht das Ergebnis gleich aus wie vorher.
      const alpha = 255 - Math.min(data[i], data[i + 1], data[i + 2]);
      if (alpha < visible) { data[i + 3] = 0; continue; }
      for (let c = 0; c < 3; c++) data[i + c] = Math.round(255 - ((255 - data[i + c]) * 255) / alpha);
      data[i + 3] = alpha;
    }
  }

  let left = width, top = height, right = -1, bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < visible) continue;
      if (x < left) left = x;
      if (x > right) right = x;
      if (y < top) top = y;
      if (y > bottom) bottom = y;
    }
  }
  if (right < 0) throw new LogoError("Auf diesem Bild ist kein Logo zu erkennen.");

  const result = await sharp(data, { raw: { width, height, channels: 4 } })
    .extract({ left, top, width: right - left + 1, height: bottom - top + 1 })
    .resize({ width: 1000, height: 500, fit: "inside", withoutEnlargement: true })
    .png({ compressionLevel: 9 }).toBuffer({ resolveWithObject: true });
  return { png: result.data, width: result.info.width, height: result.info.height };
}

/** Deckender, fast weisser Rand rundum. */
function hasWhiteBackground(data: Buffer, width: number, height: number) {
  const white = (x: number, y: number) => {
    const i = (y * width + x) * 4;
    return data[i + 3] > 250 && Math.min(data[i], data[i + 1], data[i + 2]) > 240;
  };
  for (let x = 0; x < width; x++) if (!white(x, 0) || !white(x, height - 1)) return false;
  for (let y = 0; y < height; y++) if (!white(0, y) || !white(width - 1, y)) return false;
  return true;
}
