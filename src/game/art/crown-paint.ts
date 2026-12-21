import { paint } from "./skykeep-paint";
import { terrainPainting } from "./terrain";
import type { Texture } from "three";
import type { Level } from "@/game/levels";
import { CROWN, CROWN_KICKS } from "@/game/content/crown";
import { produced } from "@/game/production";
import { dressedBay, reflectedGlass, sunPane } from "./royal-paint";

type Brush = CanvasRenderingContext2D;

function fill(c: Brush, color: string, path: string) {
  c.fillStyle = color;
  c.fill(new Path2D(path));
}

function band(c: Brush, y: number, height: number, color: string) {
  c.fillStyle = color;
  c.fillRect(0, y, 512, height);
}

function quarterTurns(c: Brush, draw: () => void) {
  c.save();
  for (let i = 0; i < 4; i++) {
    draw();
    c.translate(512, 0);
    c.rotate(Math.PI / 2);
  }
  c.restore();
}

// Recut the Keep's ashlar into shadowed arcades. One chart fits a whole bay.
// All reveals, even the black recesses, are entirely flush with the solid.
function arcade(c: Brush, stone: HTMLCanvasElement) {
  c.drawImage(stone, 0, 0, 512, 512);
  band(c, 0, 512, "#54406d65");
  for (const x of [128, 384]) {
    c.save();
    c.translate(x, 0);
    fill(c, "#857088", "M-95 523V226Q-94 143 0 102Q94 143 95 226V523Z");
    fill(c, "#fff0c8", "M-92 512V230Q-92 152 0 111Q92 152 92 230V512Z");
    fill(c, "#cfa473", "M-79 512V230Q-79 159 0 126Q79 159 79 230V512Z");
    fill(c, "#4b3c5b", "M-68 512V230Q-68 166 0 136Q68 166 68 230V512Z");
    fill(c, "#314768", "M-55 512V235Q-55 174 0 151Q55 174 55 235V512Z");
    fill(c, "#476584", "M-55 512V235Q-55 177 0 151V512Z");
    fill(c, "#6995a1", "M-31 412V242Q-31 210 0 185Q31 210 31 242V412Z");
    fill(c, "#84c1bd", "M-16 336V246Q-16 222 0 208Q16 222 16 246V336Z");
    fill(c, "#dce6d2", "M-10 313V245L0 220V313Z");
    fill(c, "#ab6647", "M-24 102L0 77L24 102L17 138H-17Z");
    fill(c, "#ffdb89", "M-21 101L0 82L21 101L14 123H-14Z");
    fill(c, "#fff0be", "M-21 101L0 82L0 108L-14 123Z");
    c.restore();
  }
  band(c, 0, 12, "#fff2c9");
  band(c, 12, 5, "#cc8850");
  band(c, 17, 36, "#1b4051");
  band(c, 21, 3, "#61b6ae");
  for (const x of [22, 490]) {
    c.save();
    c.translate(x, 35);
    fill(c, "#80daba", "M-13 0L0 -8L13 0L0 8Z");
    c.restore();
  }
  band(c, 53, 3, "#b68461");
  band(c, 56, 4, "#fff2ce");
  band(c, 60, 7, "#64486684");
  const shade = c.createLinearGradient(0, 245, 0, 512);
  shade.addColorStop(0, "#33244800");
  shade.addColorStop(1, "#362455d4");
  c.fillStyle = shade;
  c.fillRect(0, 245, 512, 267);
}

// A compass rose cut into the terrace, concentric with the existing crest
// halo. Only the actual collectible floats above the plane or casts a shadow.
function compass(c: Brush, level: Level, wreath: boolean) {
  const { min, max } = level.solids[CROWN.summit], crest = level.stars[0];
  c.save();
  c.scale(512 / (max[0] - min[0]), 512 / (max[2] - min[2]));
  c.translate(crest.x - min[0], crest.z - min[2]);
  for (const [r, ink] of [[3.06, "#74505a"], [3, "#f4b75c"], [2.94, "#fff4c9"],
    [2.89, "#255061"], [2.52, "#b6754f"], [2.44, "#ffe191"], [2.38, "#347178"],
    [1.7, "#ffdf8b"], [1.62, "#214559"], [1.34, "#4c8d8b"]] as const) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.fillStyle = ink;
    c.fill();
  }
  for (let i = 0; i < 48; i++) {
    c.rotate(Math.PI / 24);
    if (wreath && (i + 1) % 6 !== 0) continue;
    c.fillStyle = i % 4 === 3 ? "#ffebae" : "#7cb9ab";
    c.fillRect(-0.033, -2.82, 0.066, i % 4 === 3 ? 0.24 : 0.13);
  }
  // The whole laurel fits between the sapphire lip and the inner
  // fillet. Leave every main compass point, the route home and
  // the central seat for the crest exactly where they were.
  if (wreath) for (let i = 0; i < 8; i++) {
    c.save();
    c.rotate(Math.PI / 8 + i * Math.PI / 4);
    fill(c, "#f2d494", "M0 -2.84L.12 -2.7L0 -2.56L-.12 -2.7Z");
    fill(c, "#52847a", "M0 -2.79L.074 -2.7L0 -2.61L-.074 -2.7Z");
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      for (let j = 0; j < 2; j++) {
        c.rotate(0.041 + j * 0.092);
        fill(c, "#97c9a6", "M.02 -2.68Q.11 -2.87 .39 -2.81Q.28 -2.67 .02 -2.68Z");
        fill(c, "#508f83", "M.02 -2.68Q.11 -2.57 .35 -2.55Q.27 -2.71 .02 -2.68Z");
        fill(c, "#f6d599", "M0 -2.68L.38 -2.81L.16 -2.7Z");
      }
      c.restore();
    }
    c.restore();
  }
  for (const radius of [2.42, 3.86]) {
    c.rotate(Math.PI / 4);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      fill(c, "#493752", "M-.51 -.56L0 -" + radius + "L.51 -.56L0 0Z");
      fill(c, "#ffdf84", "M-.43 -.51L0 -" + (radius - 0.36) + "L.43 -.51L0 0Z");
      fill(c, "#bc7642", "M0 0V-" + (radius - 0.36) + "L.43 -.51Z");
    }
  }
  c.restore();
}

// Read the direction of the climb on narrow screens where the two side
// faces disappear at rest. Keep the leading blue and the gold coins distinct.
function lancet(c: Brush, stone: HTMLCanvasElement, light: boolean) {
  c.drawImage(stone, 0, 0, 256, 512);
  band(c, 0, 512, "#30254a83");
  const pane = "M42 432V173Q42 109 128 50Q214 109 214 173V432Z";
  const outline = new Path2D(pane);
  c.lineJoin = "round";
  for (const [w, ink] of [[40, "#43385c"], [34, "#ceb996"], [22, "#977580"], [14, "#fff0b4"], [9, "#232645"]] as const) {
    c.lineWidth = w;
    c.strokeStyle = ink;
    c.stroke(outline);
  }
  c.save();
  c.clip(outline);
  const dawn = c.createLinearGradient(0, 64, 0, 440);
  dawn.addColorStop(0, "#ffdda0");
  dawn.addColorStop(0.44, "#d68679");
  dawn.addColorStop(0.74, "#68548c");
  dawn.addColorStop(1, "#315789");
  c.fillStyle = dawn;
  c.fillRect(0, 0, 256, 512);
  fill(c, "#ffe8a57a", "M128 53L168 268L127 248L84 268Z");
  fill(c, "#fce5df85", "M20 258Q43 219 65 228Q100 199 137 263ZM160 184Q179 152 212 153Q237 137 243 199Z");
  fill(c, "#22284e99", "M43 435V303L81 270L118 306L150 273L225 335V436Z");
  fill(c, "#30566a", "M42 435V359L71 328L99 360L162 309L222 372V436Z");
  for (const x of [81, 175]) {
    c.fillStyle = "#332c56a6";
    c.fillRect(x, 0, 3, 435);
  }
  for (const y of [178, 315]) {
    band(c, y, 3, "#332c56a6");
    band(c, y + 3, 1.5, "#ffdfa78a");
  }
  for (const y of [395, 347, 299, 251, 203, 155]) {
    c.save();
    c.translate(128, y);
    fill(c, "#272747", "M-30 12L0 -14L30 12V22L0 2L-30 22Z");
    fill(c, "#a1ead5", "M-27 14L0 -9L27 14V17L0 -2L-27 17Z");
    c.restore();
  }
  c.restore();
  if (light) sunPane(c);
  band(c, 460, 6, "#b19d83");
  band(c, 466, 4, "#5d424a");
  band(c, 470, 35, "#334051");
  band(c, 505, 7, "#796072");
}

// Pale floors remain the highest-value large shapes. Dark joints and the
// broken border keep the takeoff edge visible through glare and in grayscale.
function paving(c: Brush, stone: HTMLCanvasElement) {
  c.drawImage(stone, 0, 0, 512, 512);
  for (let row = 0; row < 6; row++) {
    for (let i = -1; i < 4; i++) {
      const x = i * 128 + (row % 2) * 64, y = row * 86;
      c.fillStyle = ["#b2957533", "#fffce22e", "#f1c0811a", "#aa806115"][(row * 3 + i + 1) % 4];
      c.fillRect(x, y, 128, 86);
      c.fillStyle = "#71536b55";
      c.fillRect(x, y, 128, 1.7);
      c.fillRect(x, y, 1.6, 86);
      c.fillStyle = "#fffae5b0";
      c.fillRect(x + 2, y + 2, 126, 2);
    }
  }
  quarterTurns(c, () => {
    band(c, 0, 6, "#604358");
    band(c, 6, 8, "#ffdf97");
    band(c, 14, 2, "#fff9d6");
    band(c, 16, 7, "#306372");
    band(c, 23, 2, "#be7a41");
    fill(c, "#36767b", "M0 0L76 14L33 33L14 76Z");
    fill(c, "#6d4848", "M0 0L64 14L25 25L14 64Z");
    fill(c, "#ffe19b", "M3 3L54 14L22 22L14 54Z");
    fill(c, "#b57249", "M25 25L69 36L35 40L36 69Z");
    fill(c, "#ffeb99", "M32 32L54 37L36 39L37 54Z");
  });
}

function shuttle(c: Brush, timber: HTMLCanvasElement) {
  c.drawImage(timber, 0, 0, 512, 512);
  quarterTurns(c, () => {
    band(c, 0, 8, "#152f4c");
    band(c, 8, 10, "#80fff1");
    band(c, 18, 6, "#316170");
    fill(c, "#164658", "M14 14H109L92 42H42V92L14 109Z");
    fill(c, "#ffde83", "M20 20H82L73 30H30V73L20 82Z");
  });
  for (let i = 0; i < 2; i++) {
    c.save();
    c.translate(256, 256);
    c.rotate(i * Math.PI);
    fill(c, "#213545", "M-4 -16H91L75 -51L171 0L75 51L91 16H-4Z");
    fill(c, "#99ffdf", "M0 -8H108L98 -29L151 0L98 29L108 8H0Z");
    c.restore();
  }
  fill(c, "#24485a", "M214 256L256 214L298 256L256 298Z");
  fill(c, "#fff2a0", "M230 256L256 230L282 256L256 282Z");
}

// The alternating contacts are built into the faces, with no projecting
// trim in the throat. Coordinates are measured up from the catch floor.
function wall(c: Brush, stone: HTMLCanvasElement, height: number, right: boolean) {
  c.drawImage(stone, 0, 0, 512, 512);
  band(c, 0, 512, "#4d7b9b69");
  for (const [x, w, ink] of [[0, 512, "#2423462e"], [164, 184, "#674049"], [168, 176, "#ffd373"],
    [171, 170, "#2c354e"], [181, 150, "#286672"], [197, 118, "#285164"]] as const) {
    c.fillStyle = ink;
    c.fillRect(x, 0, w, 512);
  }
  for (let y = 30; y < 512; y += 37) {
    c.save();
    c.translate(256, y);
    fill(c, "#52b6b2", "M-48 9L0 -12L48 9V17L0 -3L-48 17Z");
    c.restore();
  }
  for (const [i, contact] of CROWN_KICKS.entries()) {
    if ((i % 2 === 1) !== right) continue;
    c.save();
    c.translate(256, 512 * (1 - contact / height));
    fill(c, "#213143", "M0 -58L58 0L0 58L-58 0Z");
    fill(c, "#fff1a3", "M0 -48L48 0L0 48L-48 0Z");
    fill(c, "#f0a24c", "M48 0L0 48L-48 0Z");
    fill(c, "#213143", "M0 -29L29 0L0 29L-29 0Z");
    fill(c, "#fff2c4", "M0 -19L17 6L0 0L-17 6Z");
    c.restore();
  }
  band(c, 0, 6, "#fff3c4");
  band(c, 6, 5, "#dfa042");
}

export function crownPaint(ramp: Texture, level: Level) {
  const stone = terrainPainting("masonry", ramp);
  const floor = terrainPainting("limestone", ramp);
  const shaft = level.solids[CROWN.left];
  const height = shaft.max[1] - shaft.min[1];
  let cut = produced("arcade"), light = produced("glass");
  let wreath = produced("meridian");
  const rose = (c: Brush) => { paving(c, floor); compass(c, level, wreath); };
  const bay = (c: Brush) => (cut ? dressedBay : arcade)(c, stone);
  const window = (c: Brush) => lancet(c, stone, light);
  const facing = (right: boolean) => (c: Brush) => {
    wall(c, stone, height, right);
    if (light) reflectedGlass(c, right);
  };
  const left = facing(false), right = facing(true);
  const maps = {
    arcade: paint(512, 512, bay),
    paving: paint(512, 512, c => paving(c, floor)),
    summit: paint(512, 512, rose),
    glass: paint(256, 512, window),
    shuttle: paint(512, 512, c => shuttle(c, terrainPainting("pad", ramp))),
    left: paint(512, 512, left),
    right: paint(512, 512, right),
  };
  // Repaint the existing textures only when switching studies.
  function refresh(texture: typeof maps.left, draw: (c: Brush) => void) {
    const tile = texture.image as HTMLCanvasElement;
    // Reset the bitmap and context while preserving this chart's original size.
    const { width } = tile;
    tile.width = width;
    draw(tile.getContext("2d")!);
    texture.needsUpdate = true;
  }
  return {
    maps,
    sync() {
      if (wreath !== produced("meridian")) {
        wreath = !wreath;
        refresh(maps.summit, rose);
      }
      if (light !== produced("glass")) {
        light = !light;
        refresh(maps.left, left);
        refresh(maps.right, right);
        refresh(maps.glass, window);
      }
      if (cut !== produced("arcade")) {
        cut = !cut;
        refresh(maps.arcade, bay);
      }
      return cut;
    },
  };
}
