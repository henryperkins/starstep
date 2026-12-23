import type { TouchName } from "@/game/input";

// A single silhouette for Pip's cap, ear and muzzle, in profile. Keep the
// negative space between the limbs wide enough to read in the Controls table.
function PipHead({ transform }: { transform: string }) {
  return (
    <g transform={transform}>
      <circle cx="-1" cy="-10" r="2.3" />
      <path d="M-7-3q1-6 6-6 7 0 9 6Q0 0-7-3Z" />
      <path d="M-10-5q8 7 17 4l3 2q-1 6-10 6-9-1-10-12Z" />
    </g>
  );
}

// Share the actual in-play glyphs with the legend. The scarf and motion
// marks take the accent color in play and print in solid ink in the legend.
const icons = {
  jump: (
    <>
      <PipHead transform="translate(30 16) rotate(-12)" />
      <path d="M24 24q13 3 20-10c2-4 8-2 6 3-2 6-7 10-12 13l-2 5 8-2q4-1 6 3l4 9q1 4-4 5l-7-9-11 5-7-2-5 8-11 3q-5-1-3-5l9-5 5-10 2-5-6 1-6 5c-4 2-7-2-4-5l6-6q3-2 12-1Z" />
      <path className="touch-ink" d="M23 23C14 23 13 17 3 19l4-4-3-4c12-2 12 8 19 10ZM51 5l2-5 2 5 5 2-5 2-2 5-2-5-5-2Z" />
      <path d="M32 49q2 7 13 10l-10-1-3 4-3-4-8 1q8-3 11-10Z" />
    </>
  ),
  attack: (
    <>
      <PipHead transform="translate(43 30) rotate(16)" />
      <path d="M34 29q2 8 11 11l14 4q5 2 1 7l-18-3-17-8-12-1-9-8q-3-5 2-6l10 6 6-1-11-9q-3-5 2-6l9 5Z" />
      <path className="touch-ink" d="M34 26C31 17 21 17 21 7l6 3 5-2q-1 6 5 14Z" />
      <path d="M1 42h16l7 4Zm10 7 17-1 11 6Z" />
    </>
  ),
  crouch: (
    <>
      <PipHead transform="translate(45 28) rotate(12)" />
      <path d="M35 26q0 9 9 11l3 11 8 3q5 5-2 6l-11-3-6-12-9 4-2 3 8 1q6 3 1 7H14q-5-1-2-6l6-10q-4-11 17-15Z" />
      <path d="M16 41Q2 40 4 20q13 4 12 15Z" />
      <path className="touch-ink" d="m12 5 14 7L40 5v7l-14 9-14-9Z" />
    </>
  ),
  camReset: (
    <>
      <path fillRule="evenodd" d="M10 26a5 5 0 0 1 5-5h7l4-6h12l4 6h7a5 5 0 0 1 5 5v17a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5Zm22-2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z" />
      <circle cx="32" cy="34" r="6" />
      <path className="touch-ink" d="M5 22C12 2 36-2 52 11l4-5 3 14-15-2 5-4C35 4 16 6 5 22Z" />
    </>
  ),
  interact: (
    <path d="M17 57V40h6v11h23V23a11 11 0 0 0-22 0v1h-7v-1a18 18 0 0 1 36 0v34ZM4 29h24v-9l13 12-13 12v-9H4Z" />
  ),
  locked: (
    <path fillRule="evenodd" d="M17 26v-7a15 15 0 0 1 30 0v7h2a4 4 0 0 1 4 4v23a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4V30a4 4 0 0 1 4-4Zm6 0h18v-7a9 9 0 0 0-18 0Zm6 16-1 7h8l-1-7a5 5 0 1 0-6 0Z" />
  ),
  pause: <path d="M14 12h13v40H14zm23 0h13v40H37z" />,
  talk: (
    <path fillRule="evenodd" d="M15 9h34a9 9 0 0 1 9 9v18a9 9 0 0 1-9 9H33L18 57V45h-3a9 9 0 0 1-9-9V18a9 9 0 0 1 9-9Zm1 10v5h32v-5Zm0 11v5h21v-5Z" />
  ),
};

const glyphs = {
  ...icons,
  leap: (
    <>
      <g transform="translate(6 0) scale(.82)">{icons.jump}</g>
      <path className="touch-ink" d="M15 54 32 45 49 54v7l-17-9-17 9Z" />
    </>
  ),
  pound: (
    <>
      <g transform="translate(7 -3) scale(.8)">{icons.crouch}</g>
      <path className="touch-ink" d="m13 44 19 10 19-10v8L32 62 13 52Z" />
    </>
  ),
  long: (
    <>
      <g transform="translate(0 6) scale(.8)">{icons.jump}</g>
      <path className="touch-ink" d="m47 16 15 16-15 16v-9l7-7-7-7ZM2 21h17l-6 5Z" />
    </>
  ),
  back: (
    <>
      <g transform="translate(10 12) scale(.72) rotate(-60 32 32)">{icons.jump}</g>
      <path className="touch-ink" d="M57 42C65 13 35-8 12 11L7 5 4 24l20-3-7-5C38 1 57 19 57 42Z" />
    </>
  ),
  pullUp: (
    <>
      <g transform="translate(8 18) scale(.72)">{icons.jump}</g>
      <path className="touch-ink" d="M16 10 32 1 48 10v6L32 7 16 16ZM9 17h46v4H9Z" />
    </>
  ),
  kick: (
    <>
      <g transform="translate(10 -1) scale(.72)">{icons.jump}</g>
      <path className="touch-ink" d="M3 8h5v48H3ZM14 47h32v-9l15 13-15 13v-9H14Z" />
    </>
  ),
  letGo: (
    <>
      <g transform="translate(10 -2) scale(.68)">{icons.crouch}</g>
      <path className="touch-ink" d="M28 39h8v11h12L32 63 16 50h12Z" />
    </>
  ),
};

export function TouchIcon({ name }: { name: TouchName | "locked" | keyof typeof glyphs }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" fill="currentColor" className="touch-icon" data-icon={name}>
      {glyphs[name]}
    </svg>
  );
}
