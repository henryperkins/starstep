// Faceted brass, ink and sea glass, redrawn at three sizes for the
// title, crest receipt and in-play counters. Decorative marks use no
// text or focus targets. The neighbouring labels carry their meaning.
function Flight() {
  return (
    <g stroke="#183a45" strokeWidth="2.4" strokeLinejoin="round">
      <path fill="#ee9e39" d="M-15 11Q-55 13-80-13L-58-10Q-75-19-86-38Q-64-24-41-24Q-24-24-11-12Z" />
      <path fill="#ffe794" d="M-15-2Q-65-7-86-38Q-56-23-38-25Q-20-24-12-12Z" />
      <path fill="#fff6c8" stroke="none" d="M-78-32Q-43-19-21-16Q-15-16-14-12Q-42-10-78-32Z" />
      <path fill="#167773" d="M-22-8Q-43-12-52-18Q-24-20-22-8Z" />
      <path fill="#ffe794" d="M-16 0Q-41 0-61-10Q-47 5-18 8ZM-17 9Q-37 10-50 5Q-35 19-15 17Z" />
      <path fill="#fdf4c0" stroke="none" d="M-72-10L-43-3L-55-2ZM-54 9L-46 14L-34 18L-46 12Z" />
    </g>
  );
}

export function GildedCrest({ className = "", pending = false }: { className?: string; pending?: boolean }) {
  return (
    <svg viewBox="-92 -42 184 74" className={className} aria-hidden focusable="false">
      <Flight />
      <g transform="scale(-1 1)"><Flight /></g>
      <circle r="25" cy="-3" fill="#c17735" stroke="#14313d" strokeWidth="3" />
      <circle r="21" cy="-4" fill="#143348" stroke="#ffe597" strokeWidth="4" />
      <circle r="17" cy="-4" fill="#126960" stroke="#4ac3ac" strokeWidth="1.8" />
      <g transform="translate(0 -4)">
        <path fill="#ffba43" stroke="#132f41" strokeWidth="2.6" d="M0-27L6-6L22 0L6 6L0 26L-6 6L-22 0L-6-6Z" />
        <path fill="#ffef9f" d="M0-23L5-5L0 0L-5-5ZM18 0L5 5L0 0L5-5ZM-18 0L-5 5L0 0L-5-5Z" />
        <path fill="#fffde8" d="M0-23V0L-5-5ZM-18 0H0L-5-5ZM18 0H0L5-5ZM0 22V0L5 5Z" />
        <path fill="#ffd356" d="M0-6L5 0L0 6L-5 0Z" />
      </g>
      {pending && <g transform="translate(21 12)">
        <circle r="11.5" stroke="#ffeca0" strokeWidth="2" fill="#182944" />
        <path d="M0-6V0L5 3" stroke="#ffeca0" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </g>}
    </svg>
  );
}

export function CrestGlyph({ size = 14 }: { size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false">
    <path fill="#ec8e27" stroke="#5a391c" strokeWidth="1.9" strokeLinejoin="round"
      d="M12 1 15.4 8.7 23 12 15.4 15.3 12 23 8.6 15.3 1 12 8.6 8.7Z" />
    <path fill="#ffe472" d="M12 3V12L9.4 9.5ZM3.4 12H12L9.4 9.5ZM12 21V12L14.6 14.5ZM20.6 12H12L14.6 9.5Z" />
  </svg>;
}

export function CoinGlyph() {
  return <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden focusable="false">
    <circle cx="12" cy="12" r="10.5" fill="#f09829" stroke="#693a22" strokeWidth="1.8" />
    <circle cx="11.4" cy="11.5" r="8" fill="#ffcf4e" stroke="#fff8ba" strokeWidth="1.6" />
    <path fill="#7d401b" d="M8 9L11 6H14V18H10.8V10H8Z" />
  </svg>;
}

export function PlayGem() {
  return <svg width="26" height="26" viewBox="0 0 26 26" aria-hidden focusable="false">
    <path fill="#ffe49a" stroke="#6f251f" strokeWidth="3.5" strokeLinejoin="round" d="M6 3 22 13 6 23Z" />
    <path fill="#fffadb" d="M7 5 18 12 7 14Z" />
    <path fill="#fbbb47" d="M7 14 19 13 7 21Z" />
  </svg>;
}

// Keep the eight health cells and meter semantics. Leave an outlined
// socket when a heart is spent, so the count survives desaturation.
export function EnamelHeart({ full }: { full: boolean }) {
  return <svg aria-hidden focusable="false" viewBox="0 0 20 19" className="enamel-life">
    <path d="M10 5C5 -2 1 2 1 6C1 10 5 14 10 18C15 14 19 10 19 6C19 1 14 -1 10 5Z"
      stroke={full ? "#6e1c25" : "#72573e"} strokeWidth="1.8" fill={full ? "#d83324" : "#fff6dd"} />
    {full && <g>
      <path fill="#f5704c" d="M2 7Q2 -2 10 6Q16 -1 18 5L9 10Z" />
      <path fill="#98202d" d="M4 10L10 13L18 7Q16 12 10 16Z" />
      <path d="M3.3 6.6Q4 3.1 6.4 4.6" stroke="#fff4bb" strokeLinecap="round" strokeWidth="1.8" fill="none" />
    </g>}
  </svg>;
}

export function RankFlag({ active }: { active: boolean }) {
  return <svg className="rank-pennant" aria-hidden viewBox="0 0 20 20" width="14" height="14">
    <path stroke="#55332b" strokeWidth="2" d="M3 2V18M1 18H8" strokeLinecap="round" />
    <path fill={active ? "#ffc448" : "#19756b"} stroke="#183f46" strokeWidth="1.4" strokeLinejoin="round" d="M4 2L19 4L15 8L19 13L4 12Z" />
    <path fill={active ? "#243743" : "#fff0ab"} d="M9 4L10 6L13 7L10 8L9 11L8 8L5 7L8 6Z" />
  </svg>;
}

export function RedFacet() {
  return <svg aria-hidden width="16" height="16" viewBox="0 0 22 22">
    <path stroke="#65162a" strokeWidth="1.4" fill="#c22d30" d="M11 1L18 4L21 11L18 18L11 21L4 18L1 11L4 4Z" />
    <path fill="#fc8153" d="M2 11L5 5L11 2L17 5L20 11L11 6Z" />
    <path fill="#902237" d="M3 13L11 16L19 13L17 18L11 20L5 18Z" />
    <path fill="#ffedc5" d="M11 4L16 11L11 18L6 11Z" />
    <path fill="#d8432d" d="M11 8L13.4 11L11 14L8.6 11Z" />
  </svg>;
}
