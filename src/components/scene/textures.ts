import * as THREE from "three";

function canvasTexture(width: number, height: number, draw: (context: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext("2d")!);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

/** Holzboden, 2 m × 2 m pro Kachel. Dient nur als neutraler Massstab. */
export function floorTexture() {
  return canvasTexture(1024, 1024, (c) => {
    const row = 128;
    const tones = ["#b99a74", "#b29169", "#c0a27d", "#ab8b64", "#b8966d"];
    for (let y = 0; y < 8; y++) {
      const offset = [0, 380, 700, 210][y % 4];
      for (let x = -1; x < 2; x++) {
        c.fillStyle = tones[(y * 3 + x + 5) % tones.length];
        c.fillRect(x * 1024 + offset, y * row, 1024, row);
      }
      c.fillStyle = tones[(y * 2 + 1) % tones.length];
      c.fillRect(offset + 340, y * row, 420, row);
      for (let i = 0; i < 16; i++) {
        c.fillStyle = `rgba(80,52,24,${0.03 + (i % 4) * 0.012})`;
        c.fillRect(0, y * row + ((i * 37) % row), 1024, 1 + (i % 3));
      }
      c.fillStyle = "rgba(60,38,16,.35)";
      c.fillRect(0, y * row, 1024, 2);
      c.fillRect(offset + 340, y * row, 2, row);
      c.fillRect(offset + 760, y * row, 2, row);
    }
  });
}

/** Lochmuster, 24 cm × 24 cm pro Kachel. Zur Sichtbarkeit gröber als echte Mikroperforation. */
export function perforationTexture() {
  const texture = canvasTexture(256, 256, (c) => {
    c.clearRect(0, 0, 256, 256);
    c.fillStyle = "rgba(20,24,24,.75)";
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      c.beginPath();
      c.arc(x * 32 + 16, y * 32 + 16, 4, 0, Math.PI * 2);
      c.fill();
    }
  });
  texture.repeat.set(1 / 0.24, 1 / 0.24);
  return texture;
}

/** Beispielmotiv für bedruckte Decken, bis ein eigenes Bild hochgeladen ist. */
export function sampleMotif() {
  return canvasTexture(1024, 1024, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 1024);
    sky.addColorStop(0, "#4f8fc4");
    sky.addColorStop(1, "#b9d8ea");
    c.fillStyle = sky;
    c.fillRect(0, 0, 1024, 1024);
    for (const [x, y, size] of [[220, 260, 150], [700, 180, 110], [560, 620, 190], [150, 780, 120], [880, 830, 130]]) {
      for (let i = 0; i < 9; i++) {
        const px = x + Math.cos(i * 2.4) * size * 0.75, py = y + Math.sin(i * 2.4) * size * 0.28, r = size * (0.45 + (i % 3) * 0.12);
        const cloud = c.createRadialGradient(px, py, 0, px, py, r);
        cloud.addColorStop(0, "rgba(255,255,255,.55)");
        cloud.addColorStop(1, "rgba(255,255,255,0)");
        c.fillStyle = cloud;
        c.fillRect(px - r, py - r, r * 2, r * 2);
      }
    }
  });
}
