type Brush = CanvasRenderingContext2D;

function shape(c: Brush, color: string, path: string, line = 0, lead = "#302641") {
  const p = new Path2D(path);
  c.fillStyle = color;
  c.fill(p);
  if (line) {
    c.strokeStyle = lead;
    c.lineWidth = line;
    c.stroke(p);
  }
}

function round(c: Brush, r: number, ink: string) {
  c.fillStyle = ink;
  c.beginPath();
  c.arc(0, 0, r, 0, 2 * Math.PI);
  c.fill();
}

// The two pale through-stones sit over the physical cuts of vaultFace.
// Keep the cool interior quieter than the warm scallops and the next coin.
export function dressedBay(c: Brush, stone: HTMLCanvasElement) {
  c.drawImage(stone, 0, 0, 512, 512);
  c.fillStyle = "#876d8358";
  c.fillRect(0, 0, 512, 512);
  const shade = c.createLinearGradient(0, 0, 0, 512);
  shade.addColorStop(0, "#43345983");
  shade.addColorStop(0.17, "#46255306");
  shade.addColorStop(0.74, "#684d6740");
  shade.addColorStop(1, "#42304b87");
  c.fillStyle = shade;
  c.fillRect(0, 0, 512, 512);
  for (const x of [128, 384]) {
    c.save();
    c.translate(x, 0);
    // Voussoirs, impost and a cool inside bevel, with a single worn edge.
    shape(c, "#61455f", "M-101 476V214Q-101 116 0 64Q101 116 101 214V476Z");
    shape(c, "#ffdeb5", "M-98 473V214Q-98 120 0 68Q98 120 98 214V473Z");
    shape(c, "#bca0a2", "M-93 474V214Q-93 124 0 72Q93 124 93 214V474Z");
    for (const s of [-1, 1]) {
      c.save();
      c.scale(s, 1);
      for (let i = 1; i <= 4; i++) {
        const t = i / 4, u = 2 * t - t * t;
        const y = 68 + 104 * t + 42 * t * t;
        c.fillStyle = "#76556a";
        c.beginPath();
        c.moveTo(98 * u, y);
        c.lineTo(80 * u, 84 + 56 * t + 74 * t * t);
        c.lineTo(99 * u, y + 3.2);
        c.fill();
      }
      for (const v of [202, 237, 288, 339, 390, 441]) {
        c.fillStyle = "#795d77";
        c.fillRect(80, v, 18, 3);
        c.fillStyle = "#fbe2b8";
        c.fillRect(80, v + 3, 18, 1.4);
      }
      c.restore();
    }
    shape(c, "#594366", "M-81 474V214Q-81 111 0 83Q81 111 81 214V474Z");
    shape(c, "#8a717e", "M-81 474V214Q-81 111 0 83V474Z");
    shape(c, "#282844", "M-63 453V214Q-63 127 0 105Q63 127 63 214V453Z");
    shape(c, "#254261", "M-56 450V216Q-56 134 0 116Q56 134 56 216V450Z");
    for (const side of [1, -1]) {
      c.save();
      c.scale(side, 1);
      shape(c, "#396685", "M6 425V241Q6 210 29 190Q51 206 51 241V425Z");
      shape(c, "#6095a5", "M13 390V242Q13 218 29 203L27 362Z");
      shape(c, "#315679", "M6 349L50 322V423H6Z");
      shape(c, "#5f536e", "M-14 86L0 63L14 86L10 113H-10Z");
      shape(c, "#ffd596", "M-11 86L0 68L11 86L8 103H-8Z");
      c.fillStyle = "#685074";
      c.fillRect(76, 202, 29, 15);
      c.fillStyle = "#fae4cc";
      c.fillRect(76, 202, 29, 4);
      c.restore();
    }
    shape(c, "#b4d7c0", "M-19 162L0 130L19 162L0 184Z");
    shape(c, "#416181", "M-11 162L0 143L11 162L0 174Z");
    shape(c, "#baa0a4", "M-81 474L-63 453H63L81 474Z");
    c.fillStyle = "#705269";
    c.fillRect(-111, 474, 222, 11);
    c.fillStyle = "#efceb7";
    c.fillRect(-111, 474, 222, 4);
    c.restore();
  }
  for (const [y, h, color] of [[0, 43, "#174459"], [42, 7, "#fad29e"], [49, 9, "#4b375e"]] as const) {
    c.fillStyle = color;
    c.fillRect(0, y, 512, h);
  }
}

const seals = [
  // A crown above four witnesses of the ascent.
  [128, 103, "#685182", "M-15 -7L-6 -2L0 -14L6 -2L15 -7L10 9H-10ZM-10 12H10V15H-10Z"],
  [72, 188, "#236263", "M-12 10Q-15 -15 14 -14Q13 12 -8 11L6 -6Z"],
  [184, 188, "#365884", "M0 -14A14 14 0 1 0 .01 -14ZM0 -8A8 8 0 1 1 -.01 -8ZM-19 9L17 -7L4 3Z"],
  [72, 329, "#70415c", "M0 -15L4 -1L10 -7Q16 4 7 12L0 15L-10 10Q-16 5 -10 -5L-7 1Z"],
  [184, 329, "#315071", "M-15 -8H-9V-3H-5V-12H5V-3H9V-8H15V13H4V5Q0 -2 -4 5V13H-15Z"],
] as const;

export function sunPane(c: Brush) {
  c.save();
  c.lineJoin = "round";
  c.clip(new Path2D("M42 432V173Q42 109 128 50Q214 109 214 173V432Z"));
  const dawn = c.createLinearGradient(0, 48, 0, 432);
  dawn.addColorStop(0, "#292654");
  dawn.addColorStop(0.36, "#76528b");
  dawn.addColorStop(0.7, "#d58376");
  dawn.addColorStop(1, "#315989");
  c.fillStyle = dawn;
  c.fillRect(0, 0, 256, 432);
  // Broken streaks of sunrise in the lead. Small lozenges are subordinate
  // to the continuous upward path through the clear part of the glass.
  for (const side of [1, -1]) {
    c.save();
    c.translate(128, 254);
    c.scale(side, 1);
    shape(c, "#e2837c", "M0 0L-26 -184L-81 -143Z", 2.8);
    shape(c, "#efae85", "M0 0L-114 -123L-106 -76Z", 2.8);
    shape(c, "#56558e", "M0 0L-102 -58L-105 11Z", 3);
    shape(c, "#f8c982", "M0 0L-107 26V65Z", 3);
    shape(c, "#c06973", "M0 0L-97 94V140Z", 3);
    shape(c, "#315772", "M0 0L-48 177L-1 205Z", 3);
    shape(c, "#162f55", "M-91 109L-38 135L0 98V190H-91Z", 3);
    shape(c, "#4c8095", "M-91 145L-59 110L-19 172L-91 187Z", 3);
    c.restore();
  }
  for (const [x, y, enamel, path] of seals) {
    c.save();
    c.translate(x, y);
    round(c, 24, "#2b2346");
    round(c, 21, "#eeb67d");
    round(c, 18, enamel);
    shape(c, "#ffdf91", path);
    c.restore();
  }
  c.save();
  c.translate(128, 257);
  round(c, 46, "#392346");
  round(c, 42, "#ffcd80");
  round(c, 37, "#30537a");
  for (const side of [-1, 1]) {
    c.save();
    c.scale(side, 1);
    for (let i = 0; i < 3; i++) {
      c.save();
      c.translate(17, 11);
      c.rotate(-i * 0.339);
      shape(c, i === 1 ? "#db8849" : "#ffca67", "M0 0Q37 4 65 -23Q58 12 11 15Z", 3.8);
      shape(c, "#1e5664", "M13 8L51 -7L24 9Z");
      c.restore();
    }
    c.restore();
  }
  shape(c, "#ffdc74", "M0 -30L8 -10L30 0L8 10L0 30L-8 10L-30 0L-8 -10Z", 4);
  shape(c, "#fff4cb", "M0 -21V0H-21L-6 -6ZM0 21V0H21L6 6Z");
  c.restore();
  for (const y of [398, 355, 312, 160]) {
    c.save();
    c.translate(128, y);
    shape(c, "#bdf8de", "M-28 12L0 -11L28 12V20L0 -1L-28 20Z", 5);
    c.restore();
  }
  c.restore();
}

// The last third of each side is lit by the glass. Keep all three
// contact diamonds, their dark borders and the gold lip completely intact.
export function reflectedGlass(c: Brush, right: boolean) {
  c.save();
  if (right) {
    c.translate(512, 0);
    c.scale(-1, 1);
  }
  c.beginPath();
  c.rect(353, 12, 159, 500);
  c.clip();
  for (const [y, ink] of [[11, "#ffe1a371"], [97, "#b379df5d"], [202, "#fff09c64"],
    [282, "#dd745658"], [355, "#81ead157"]] as const) {
    const light = c.createLinearGradient(352, 0, 512, 0);
    light.addColorStop(0, ink.slice(0, 7) + "00");
    light.addColorStop(1, ink);
    c.fillStyle = light;
    c.fill(new Path2D("M512 " + y + "l-160 84v65l160 -61Z"));
  }
  c.restore();
  for (const x of [0, 512]) {
    c.save();
    c.translate(x, 13);
    if (x) c.scale(-1, 1);
    shape(c, "#382f4e", "M0 0H118L76 14L51 15L25 36L14 68L0 91Z");
    shape(c, "#be8470", "M4 3H101L44 10L10 34Z");
    shape(c, "#ffdfa1", "M5 3H55L15 12L8 27Z");
    c.restore();
  }
}
