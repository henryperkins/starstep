import { dies } from "@/game/art/courier-marks";
import { STAMPS, type Stamp } from "@/game/courier-moves";

export function MovementDie({ id }: { id: Stamp }) {
  const { shape, line, head } = dies[id];
  return (
    <svg viewBox="0 0 64 64" fill="currentColor" focusable="false">
      {head && <circle cx={head[0]} cy={head[1]} r="6.1" />}
      <path d={shape} />
      {line && <path d={line} stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="5.9" fill="none" />}
    </svg>
  );
}

// Folded silk and a brass wing like the ones on the seal. The opposite
// wing uses the same drawing so the two hinges stay level as text wraps.
function Wing() {
  return (
    <svg viewBox="0 0 130 92" fill="#fcc34a" stroke="#723913" strokeWidth="2.4" strokeLinejoin="round" focusable="false">
      <path fill="#0c4248" stroke="#5a341a" strokeWidth="5" d="M4 50C41 74 62 39 113 61L88 70L100 88C53 69 39 103 3 65Z"/>
      <path fill="#16676c" stroke="#ffdf73" d="M4 50C41 74 62 39 113 61L88 70L100 88C53 69 39 103 3 65Z"/>
      <path fill="#0b3540" stroke="none" d="M7 57Q47 76 100 59L77 69L88 80C60 69 38 94 7 67Z"/>
      <path fill="#fdd573" d="M3 31C51 26 82 30 103 43Q77 71 37 67Q12 65 3 55Z"/>
      <path fill="#c97a22" stroke="none" d="M7 49Q49 68 97 44Q60 73 10 59Z"/>
      <path fill="#fff3a5" d="M4 28C40 28 78 31 117 18C106 48 61 61 11 51Z"/>
      <path stroke="none" d="M11 39Q50 44 110 26Q89 53 11 49Z"/>
      <path fill="#c88028" stroke="none" d="M6 38Q50 51 91 39Q39 59 6 46Z"/>
      <path fill="#ffeb93" d="M6 25C33 14 74 25 126 3C115 38 59 46 5 41Z"/>
      <path stroke="none" d="M9 30C55 23 78 34 120 10C102 37 58 42 9 40Z"/>
      <path fill="#fffcde" stroke="none" d="M8 26Q60 20 82 18Q63 27 8 30Z"/>
      <path fill="#b36a1e" stroke="none" d="M7 34Q59 41 93 29Q57 45 7 39Z"/>
      <path fill="#ffeb99" d="M8 23Q32 14 62 23L47 32L51 40L34 43L34 51L23 53L17 61L4 57Z"/>
      <path fill="#ffb12f" stroke="none" d="M8 28L50 24L31 33L42 38L22 40L31 46L11 54Z"/>
      <path fill="#fff2aa" d="M9 28L22 40L9 57L1 40Z"/>
      <path fill="#d4482a" strokeWidth="1.5" d="M9 34L15 41L9 50L4 41Z"/>
      <path stroke="#ffefba" strokeWidth="1.6" d="M8 40L10 37"/>
    </svg>
  );
}

function Shower() {
  return (
    <svg className="award-sparks" viewBox="0 0 180 213" strokeLinejoin="round" focusable="false">
      <g fill="#fffceb" stroke="#f9ac24" strokeWidth="1.8">
        <path d="M82 21Q83 42 98 44Q83 46 82 67Q79 46 64 44Q79 42 82 21Z"/>
        <path d="M139 99Q140 112 150 114Q140 116 139 130Q137 116 127 114Q137 112 139 99Z"/>
        <path d="M30 162L33 174L43 176L33 179L30 192L27 179L18 176L27 174Z"/>
        <circle cx="32" cy="76" r="3.8"/><circle cx="165" cy="81" r="3.5"/>
        <circle cx="87" cy="161" r="3"/><circle cx="130" cy="28" r="2.8"/>
      </g>
      <path fill="#ffdb5e" stroke="#aa5a18" strokeWidth="1.3"
        d="M27 15L17 29L24 34L33 21Z M66 107L80 118L81 108L67 101Z M151 51L137 58L143 65L155 63Z M154 166L149 183L158 187L160 172Z M6 131L20 139L23 132L13 124Z"/>
      <path fill="#187174" stroke="#ffe59a" strokeWidth="1.6"
        d="M36 94L44 110L51 104L44 89Z M111 82L126 93L130 84L116 77Z M74 188L78 205L86 203L83 190Z M160 8L152 23L163 22L168 11Z"/>
    </svg>
  );
}

export function Graduation({ still }: { still: boolean }) {
  return (
    <>
      {["left", "right"].map(side => (
        <span key={side} className={"award-wing award-" + side}>
          <Wing />
          {!still && <Shower />}
        </span>
      ))}
      <span className="award-chain">
        {STAMPS.map((id, i) => (
          <span key={id} style={{ top: (16 - (i - 4) ** 2) * 2 + "%", animationDelay: i * 85 + 80 + "ms" }}>
            <MovementDie id={id} />
          </span>
        ))}
      </span>
    </>
  );
}
