import { useId } from 'react';

const silk = [
  'M188 78 Q227 117 279 123 M279 123 Q314 105 345 48 M345 48 Q333 99 360 130',
  'M279 123 Q310 111 335 89 Q340 67 345 48 M306 110 Q321 112 341 104 M318 95 Q328 98 337 94',
  'M174 127 Q151 204 79 237 M174 127 Q167 211 111 252 M79 237 Q94 235 111 252 M104 224 Q121 224 131 235 M130 203 Q146 207 149 214',
  'M368 145 Q402 179 447 104 M368 145 Q411 198 454 234 M447 104 Q432 178 454 234 M393 168 Q415 175 440 153 M409 187 Q429 191 445 187',
  'M454 234 Q468 275 489 247 M454 234 Q465 295 446 350 M489 247 Q465 279 446 350',
  'M82 247 Q109 318 28 363 M82 247 Q120 331 155 326 M28 363 Q94 352 155 326 M62 354 Q85 330 102 309 M88 346 Q102 335 119 324',
  'M355 286 Q369 339 421 370 M355 286 Q366 350 389 371 M355 286 Q350 332 372 370 M360 321 Q369 324 379 325 M365 344 Q380 348 397 350',
];
const sparks = [
  [187, 79],
  [319, 96],
  [342, 106],
  [151, 206],
  [104, 224],
  [414, 182],
  [445, 187],
  [466, 275],
  [102, 309],
  [63, 354],
  [382, 349],
  [415, 366],
];

/** Coordinates match the 498 x 508 spider island art at stage (1321, 291). */
export function SpiderLight() {
  const id = useId().replace(/:/g, '');
  return (
    <g aria-hidden="true" pointerEvents="none">
      <defs>
        <radialGradient id={`${id}-mist`}>
          <stop stopColor="currentColor" stopOpacity=".28" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g fill={`url(#${id}-mist)`}>
        <ellipse cx="89" cy="347" rx="85" ry="29" />
        <ellipse cx="389" cy="348" rx="64" ry="36" />
        <ellipse cx="236" cy="258" rx="44" ry="32" />
      </g>
      <g fill="none" stroke="currentColor" strokeWidth=".9" strokeLinecap="round" className="spirit-glow">
        {silk.map((d, i) => (
          <path key={d} d={d} opacity={i < 2 ? 0.7 : 0.5} />
        ))}
      </g>
      <g className="spirit-pulse spirit-glow" fill="var(--core)">
        <ellipse cx="222" cy="255" rx="5.6" ry="9" transform="rotate(-24 222 255)" />
        <ellipse cx="248" cy="256" rx="7.5" ry="8.5" transform="rotate(28 248 256)" />
      </g>
      {sparks.map(([x, y], i) => (
        <g key={`${x}-${y}`} transform={`translate(${x} ${y})`}>
          <path
            className="spirit-twinkle spirit-glow"
            style={{ animationDelay: `${-i * 0.63}s`, transformOrigin: '0px 0px' }}
            d="M-3 0 Q0 -1 0 -4 Q1 -1 3 0 Q1 1 0 4 Q-1 1 -3 0"
            fill="var(--core)"
          />
        </g>
      ))}
    </g>
  );
}
