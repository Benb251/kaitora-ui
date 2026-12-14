// A sun wheel tracing the outline of the jewel in Kagetsura's hands.
export function SunWheel() {
  return (
    <svg viewBox="-460 -460 920 920" className="kts-wheel" aria-hidden="true" stroke="currentColor" fill="none">
      <defs>
        <g id="kts-sector">
          <path d="M0-451L12-420L0-395L-12-420Z M-7-420L0-432L7-420L0-406Z M-36-420L-16-411L0-380L16-411L36-420" />
          <path d="M0-382Q25-335 75-366Q34-378 50-388Q70-394 80-366Q88-347 119-354"/>
          <path transform="scale(-1 1)" d="M0-382Q25-335 75-366Q34-378 50-388Q70-394 80-366Q88-347 119-354"/>
        </g>
      </defs>
      <circle r="420" strokeWidth="2"/><circle r="414"/><circle r="404" strokeWidth="6" strokeDasharray="1.5 8"/>
      <circle r="391"/><circle r="342" strokeWidth="3"/><circle r="334"/>
      {Array.from({ length: 10 }, (_, i) => <use href="#kts-sector" transform={`rotate(${i*36})`} key={i} strokeWidth="2.5" />)}
    </svg>
  );
}

const glyphs = {
  continue: 'M8 5L25 16L8 27L12 16Z M18 5L29 16L18 27',
  new: 'M16 2L20 12L30 16L20 20L16 30L12 20L2 16L12 12Z M16 11V21 M11 16H21 M4 5L9 9 M23 23L28 27 M4 27L9 23 M23 9L28 5',
  maps: 'M2 8L11 4L21 8L30 4V24L21 28L11 24L2 28Z M11 4V24 M21 8V28 M4 19L7 14L9 17 M13 14L17 19L19 17 M24 12L26 10L28 12L26 14Z',
  settings: 'M13 2H19L20 6L24 8L28 7L31 12L28 15V18L31 21L28 26L23 25L20 27L19 30H13L12 27L9 25L4 26L1 21L4 18V15L1 12L4 7L8 8L12 6Z M22 16A6 6 0 1 0 10 16A6 6 0 1 0 22 16Z',
  exit: 'M17 10V4H4V28H17V22 M11 16H30L23 9 M30 16L23 23',
};

export function MenuGlyph({ action }: { action: keyof typeof glyphs }) {
  return <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
    <path d={glyphs[action]} />
  </svg>;
}
