import { useId } from 'react';
import type { FactionId } from '../../data/gameData';
import { SpiderLight } from './SpiderLight';
import './realmLight.css';

// Fade each turn behind the illustration, leaving the title strip clear.
const cardWind = [
  'M111 171 C-4 221 26 287 82 326 M158 432 C9 491 27 586 87 632',
  'M441 194 C552 262 495 320 383 388 M465 487 C588 636 320 645 340 793',
];
const cardWisps =
  'M113 156 C-54 248 76 295 97 367 M71 208 Q-15 275 82 300 M151 438 C-3 468 14 560 60 594 M72 482 Q-17 536 82 627 M450 176 C522 224 563 295 388 381 M465 202 Q584 271 449 347 M455 484 C610 588 379 662 338 750 M474 471 C568 605 446 645 311 718';

function Ribbons({ paths, wisps, taper = false }: { paths: string[]; wisps: string; taper?: boolean }) {
  const id = useId();
  return (
    <g fill="none" stroke={taper ? 'url(#' + id + '-taper)' : 'currentColor'} strokeLinecap="round">
      <defs>
        {taper && (
          <linearGradient id={id + '-taper'} x1="0" x2="0" y1="0" y2="1">
            {[0, 0.24, 0.64, 1].map((v, i) => (
              <stop key={v} offset={v} stopColor="currentColor" stopOpacity={[0, 0.8, 1, 0][i]} />
            ))}
          </linearGradient>
        )}
        <g id={id}>
          {paths.map((d) => (
            <path d={d} key={d} pathLength="100" />
          ))}
        </g>
      </defs>
      <use href={'#' + id} strokeWidth="28" opacity=".59" className="spirit-bloom" />
      <use href={'#' + id} strokeWidth="10" opacity=".47" className="spirit-haze" />
      <path d={wisps} strokeWidth="1.4" opacity=".78" />
      <use href={'#' + id} strokeWidth="5" opacity=".85" />
      <use href={'#' + id} strokeWidth="1.7" className="spirit-core" />
      <use
        href={'#' + id}
        strokeWidth="3"
        strokeDasharray="11 89"
        strokeDashoffset="-26"
        className="spirit-trace spirit-core"
      />
    </g>
  );
}

function Sparks({ points }: { points: number[][] }) {
  return (
    <g fill="var(--core)" className="spirit-glow">
      {points.map(([x, y, r], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ') scale(' + r + ')'}>
          <path
            className="spirit-twinkle"
            style={{ animationDelay: -i * 0.71 + 's' }}
            d="M0 -1 Q.08 -.11 .8 0 Q.08 .11 0 1 Q-.08 .11 -.8 0 Q-.08 -.11 0 -1"
          />
        </g>
      ))}
    </g>
  );
}

const cardStars = [
  [33, 231, 4],
  [23, 310, 3],
  [61, 329, 6],
  [55, 477, 3],
  [22, 524, 6],
  [50, 605, 4],
  [86, 642, 3],
  [483, 228, 5],
  [518, 267, 3],
  [505, 310, 6],
  [472, 373, 3],
  [518, 513, 6],
  [536, 582, 4],
  [486, 633, 5],
  [407, 697, 3],
  [369, 747, 4],
];

const crestTips = {
  deer: [
    [145, 29, 7],
    [414, 29, 8],
  ],
  dragon: [
    [14, 36, 12],
    [536, 36, 13],
  ],
  spider: [
    [67, 76, 8],
    [486, 78, 8],
  ],
};
export function RealmLight({ id }: { id: FactionId }) {
  const mask = useId();
  return (
    <svg viewBox="0 0 550 746" preserveAspectRatio="none" className="realm-light" aria-hidden="true">
      <defs>
        <linearGradient id={mask} x1="0" y1="0" x2="0" y2="1">
          {[0, 0.12, 0.26, 0.4, 0.52, 0.66, 0.82, 0.9, 1].map((stop, i) => (
            <stop
              key={i}
              offset={stop}
              stopColor="white"
              stopOpacity={[0, 0.8, 1, 0, 0, 1, 1, 0.65, 0][i]}
            />
          ))}
        </linearGradient>
        <mask id={mask + '-turns'} maskUnits="userSpaceOnUse" x="-20" y="150" width="600" height="645">
          <rect x="-20" y="150" width="600" height="645" fill={'url(#' + mask + ')'} />
        </mask>
      </defs>
      <g mask={'url(#' + mask + '-turns)'}>
        <Ribbons paths={cardWind} wisps={cardWisps} />
      </g>
      <Sparks points={[...cardStars, ...crestTips[id]]} />
    </svg>
  );
}

// Local coordinates are relative to the island's pin, with its label at the bottom.
function DeerLight() {
  return (
    <>
      <g
        className="spirit-pulse spirit-glow"
        transform="translate(246 0)"
        stroke="var(--core)"
        strokeWidth="1.2"
        strokeLinejoin="round"
        strokeLinecap="round"
        fill="currentColor"
        fillOpacity=".28"
      >
        {/* The mirrored contours run from brow to muzzle without a stroke at the seam. */}
        {[-1, 1].map((side) => (
          <g key={side} transform={'scale(' + side + ' 1)'}>
            <path d="M0 171 Q9 167 15 166 Q25 151 41 141 Q35 123 45 108 Q44 127 51 135 Q67 126 75 116 Q65 95 70 78 Q72 92 81 104 Q92 90 95 78 Q76 66 78 51 Q84 64 96 68 Q96 49 85 27 Q111 45 106 82 Q128 72 134 48 Q136 78 103 94 Q96 110 80 126 Q111 122 131 101 Q117 132 66 138 Q39 154 30 174 Q47 159 77 163 Q65 184 34 188 C31 205 17 203 13 225 L10 237 Q7 242 0 242" />
            <path d="M32 183 Q48 170 66 167 Q53 180 32 183 M8 201 Q12 189 28 189 Q22 199 8 201" fill="var(--core)" fillOpacity=".7" />
            <path d="M24 171 Q5 184 7 193 M7 206 L4 227" fill="none" opacity=".7" />
          </g>
        ))}
        <path d="M0 174 L4 182 L0 191 L-4 182 Z M-7 232 Q0 229 7 232 L0 238 Z" fill="var(--core)" fillOpacity=".82" />
      </g>
      <Ribbons
        taper
        paths={[
          'M120 107 C41 82 32 118 120 151 M332 169 C435 139 431 99 370 110',
          'M60 211 Q-68 262 122 308 M411 209 C562 256 546 320 348 386 M64 336 Q-78 424 144 456',
        ]}
        wisps="M74 201 Q-102 262 133 317 M398 212 C525 241 568 332 370 365 M48 345 Q-41 417 137 449"
      />
    </>
  );
}

function DragonLight() {
  return (
    <>
      <g stroke="currentColor" fill="none" className="spirit-glow" transform="translate(251 154)">
        <path
          d="M-174 52 A182 182 0 0 1 -80 -164 M80 -164 A182 182 0 0 1 174 52 M-160 8 A160 160 0 0 1 -68 -145 M68 -145 A160 160 0 0 1 160 8"
          strokeWidth="2"
        />
        <path
          d="M-171 22 A172 172 0 0 1 -84 -150 M84 -150 A172 172 0 0 1 171 22"
          strokeWidth="5"
          strokeDasharray="1 4 2 8"
          className="spirit-pulse"
        />
      </g>
      <Ribbons
        taper
        paths={[
          'M43 193 C-42 295 44 326 191 369 M458 184 C536 279 484 305 324 369',
          'M46 410 Q-5 496 109 533 M443 403 Q483 493 411 532',
        ]}
        wisps="M38 152 C-16 212 16 245 124 283 M29 199 C-4 270 64 262 181 309 M449 190 C554 246 437 295 372 290 M417 259 Q526 240 478 184"
      />
    </>
  );
}
const forestStars = [
  [15, 197, 5],
  [23, 251, 3],
  [76, 328, 4],
  [42, 380, 7],
  [132, 134, 3],
  [341, 31, 5],
  [396, 103, 3],
  [459, 214, 6],
  [498, 299, 6],
  [438, 350, 3],
];
const palaceStars = [
  [30, 99, 7],
  [146, 48, 4],
  [377, 97, 6],
  [455, 122, 3],
  [45, 223, 4],
  [98, 271, 6],
  [180, 193, 5],
  [298, 155, 6],
  [360, 291, 7],
  [477, 237, 6],
  [490, 149, 4],
  [439, 466, 4],
];
export function IslandLight({ id }: { id: FactionId }) {
  return (
    <svg viewBox="0 0 498 508" className="realm-light" aria-hidden="true">
      {id === 'spider' ? (
        <SpiderLight />
      ) : (
        <>
          {id === 'deer' ? <DeerLight /> : <DragonLight />}
          <Sparks points={id === 'deer' ? forestStars : palaceStars} />
        </>
      )}
    </svg>
  );
}
