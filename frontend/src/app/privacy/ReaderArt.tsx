/* ── Privacy, drawn: someone reading the notice ───────────────────────────────────────────
   A person at a desk, chin on hand, reads on a laptop drawn in a single light line. Behind them a pale panel
   with a plant in a dark pot. Flat colour and no outlines for the person; fine light lines only for objects.
   Drawn straight on the page (no card), so it sits beside the heading like an editorial spot illustration. */

const INK = "#121216";
const HAIR = "#141418";
const SKIN = "#c0602c";
const SKIN_SHADE = "#9f4c22";
const SWEATER = "#c9e44a";
const SWEATER_SHADE = "#a9c535";
const LENS = "#f3913f";
const LINE = "#ece7de";
const PANEL = "#ece7de";
const POT = "#3a3a40";

export default function ReaderArt() {
  return (
    <figure className="reader-art" aria-hidden>
      <svg viewBox="0 0 400 236" className="reader-art-svg" focusable="false">
        {/* The panel behind, its top edge rising to the right; a plant in a dark pot at its foot */}
        <path d="M262 58 Q262 46 274 44 L366 24 Q374 23 374 31 L374 212 L262 212 Z" fill={PANEL} />
        <path d="M374 31 Q374 24 380 26 L380 212 L374 212 Z" fill="#bdb7ad" />
        <g fill={INK}>
          <path d="M343 186 C341 150 336 118 322 92" stroke={INK} strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d="M346 186 C350 152 358 128 368 112" stroke={INK} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M340 160 C330 150 318 146 302 148" stroke={INK} strokeWidth="2.2" fill="none" strokeLinecap="round" />
          {/* Leaves: pointed, each with a pale midrib */}
          <path d="M322 92 C306 86 298 70 300 54 C314 60 324 74 322 92 Z" />
          <path d="M368 112 C366 94 374 80 372 66 C360 74 354 96 368 112 Z" />
          <path d="M302 148 C288 156 274 154 266 144 C280 136 294 138 302 148 Z" />
          <path d="M336 124 C346 112 362 108 374 112 C366 124 350 130 336 124 Z" />
          <path d="M330 106 C318 104 306 94 304 82 C318 84 328 94 330 106 Z" />
        </g>
        <g stroke={PANEL} strokeWidth="1.1" strokeLinecap="round" fill="none" opacity=".85">
          <path d="M320 88 C312 80 306 70 303 58" />
          <path d="M366 108 C364 96 366 84 370 70" />
          <path d="M298 147 C288 147 278 146 270 144" />
          <path d="M340 122 C350 116 360 113 370 113" />
          <path d="M327 103 C318 99 311 92 307 85" />
        </g>
        <path d="M326 182 L362 182 L358 212 L330 212 Z" fill={POT} />
        <rect x="323" y="178" width="42" height="7" rx="2" fill="#4a4a52" />

        {/* The chair: a dark back behind the person, one light leg below the desk */}
        <rect x="232" y="146" width="50" height="70" rx="12" fill="#1d1d23" />
        <path d="M252 216 L252 230 M236 230 L270 230" stroke={LINE} strokeWidth="1.6" strokeLinecap="round" fill="none" opacity=".7" />

        {/* The person */}
        <path d="M212 128 L222 128 L224 146 L210 146 Z" fill={SKIN_SHADE} />
        {/* Sweater: back and shoulders, a softer shade down the back */}
        <path d="M208 140 C224 136 240 140 250 152 C260 166 264 188 264 214 L178 214 C176 190 180 168 190 154 C195 147 201 142 208 140 Z" fill={SWEATER} />
        <path d="M250 152 C260 166 264 188 264 214 L248 214 C250 192 248 170 242 156 Z" fill={SWEATER_SHADE} />
        <path d="M203 141 C208 147 216 148 224 143" stroke={SWEATER_SHADE} strokeWidth="3" strokeLinecap="round" fill="none" />
        {/* Arm, in front of the body: shoulder down to the elbow on the desk, forearm up to the chin */}
        <path d="M198 160 L162 203 L188 148" stroke={SWEATER_SHADE} strokeWidth="20" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M198 160 L162 203 L188 148" stroke={SWEATER} strokeWidth="15.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M181 152 L194 155" stroke={SWEATER_SHADE} strokeWidth="2.4" strokeLinecap="round" fill="none" />
        {/* Head, three-quarters toward the laptop: chin resting on the hand */}
        <path d="M196 96 C197 86 206 82 216 84 C228 86 234 96 233 110 C232 124 224 134 212 136 C203 137 196 130 194 120 C193 112 194 103 196 96 Z" fill={SKIN} />

        {/* Hair: tight curls over the crown and the back of the head, framing the forehead */}
        <g fill={HAIR}>
          <path d="M195 100 C190 84 202 70 218 70 C236 70 246 84 244 100 C243 112 238 122 230 128 C229 118 228 108 224 100 C216 94 205 95 195 100 Z" />
          <circle cx="198" cy="90" r="7" />
          <circle cx="205" cy="80" r="8" />
          <circle cx="216" cy="74" r="9" />
          <circle cx="228" cy="74" r="8.5" />
          <circle cx="238" cy="81" r="8" />
          <circle cx="244" cy="92" r="7.5" />
          <circle cx="245" cy="104" r="7" />
          <circle cx="241" cy="115" r="6.5" />
          <circle cx="235" cy="124" r="6" />
        </g>
        <g fill="none" stroke="#2e2e36" strokeWidth="1.3" strokeLinecap="round">
          <path d="M202 84 C205 81 209 81 211 84" />
          <path d="M219 76 C222 73 227 74 228 78" />
          <path d="M235 86 C238 84 242 86 242 90" />
          <path d="M238 106 C241 104 244 106 244 109" />
        </g>
        <ellipse cx="229" cy="113" rx="4" ry="6" fill={SKIN_SHADE} />

        {/* Face: brows, calm eyes looking down at the screen, nose, mouth */}
        <g fill="none" strokeLinecap="round">
          <path d="M197.5 100.5 C200 99 203 99 205 100" stroke={HAIR} strokeWidth="1.8" />
          <path d="M211 99.5 C214 98.4 217.5 98.6 220 100" stroke={HAIR} strokeWidth="1.8" />
          <path d="M198.8 108.6 Q201.2 110.6 203.6 108.6" stroke={HAIR} strokeWidth="1.7" />
          <path d="M212.4 108.6 Q215.2 110.8 218 108.6" stroke={HAIR} strokeWidth="1.7" />
          <path d="M206.5 111 C205.5 115 205 117.5 207.6 118.6" stroke={SKIN_SHADE} strokeWidth="1.8" />
          <path d="M203.5 125 C206.5 126.6 210 126.4 212.5 124.4" stroke="#7a3418" strokeWidth="1.7" />
        </g>
        {/* Glasses: two round orange frames, a bridge, an arm back to the ear */}
        <g fill="rgba(255,255,255,.12)" stroke={LENS} strokeWidth="2">
          <circle cx="201.2" cy="108" r="5.6" />
          <circle cx="215.2" cy="108" r="6.4" />
        </g>
        <path d="M206.8 107.4 Q207.8 106.4 208.8 107.4 M221.6 107.2 L227 109.4" stroke={LENS} strokeWidth="2" strokeLinecap="round" fill="none" />

        {/* Hand under the chin, fingers curled */}
        <path d="M186 142 C188 133 196 129 205 131 C210 133 210 139 206 142 C199 146 192 147 186 142 Z" fill={SKIN} />
        <path d="M194 134 C198 133 202 133 205 135 M192 138.5 C196 137.6 200 137.8 203 139" stroke={SKIN_SHADE} strokeWidth="1.2" strokeLinecap="round" fill="none" />

        {/* The laptop: one light line, the lid seen from behind with a lime mark, the base along the desk */}
        <g fill="none" stroke={LINE} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M38 146 L120 146 L148 210 L66 210 Z" />
          <path d="M66 210 L196 210" strokeWidth="2.6" />
        </g>
        <circle cx="94" cy="178" r="4.2" fill={SWEATER} />

        {/* The desk: one long line */}
        <path d="M14 214 L228 214" stroke={LINE} strokeWidth="2" strokeLinecap="round" />
      </svg>
    </figure>
  );
}
