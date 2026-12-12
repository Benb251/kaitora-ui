import type { CSSProperties } from 'react';
import './titleHeroVfx.css';

// Pixel centers measured on the 1920 x 1080 alpha plate, in artwork coordinates.
const atPixel = (x: number, y: number): CSSProperties => ({
  left: `${(100 * x) / 1920}%`,
  top: `${(100 * y) / 1080}%`,
});
const egg = atPixel(1358, 445);
const sparks = [
  [-15, -9, 64, 3.2, -1.1], [9, 6, 53, 3.8, -2.9], [-4, 13, 75, 4.1, -2.3],
  [16, -5, 58, 3.6, -0.5], [-11, 4, 49, 2.9, -2.5], [2, -12, 69, 3.9, -1.6],
  [12, 10, 62, 3.3, -2.0],
];

export function TitleHeroVfx() {
  return (
    <>
      <span className="kts-egg-glow" style={egg} />
      <span className="kts-egg-ring" style={egg} />
      <span className="kts-egg-sparks" style={egg}>
        {sparks.map(([x, drift, rise, duration, delay], index) => (
          <i key={index} style={{
            left: x, '--drift': `${drift}px`, '--rise': `${-rise}px`,
            animationDuration: `${duration}s`, animationDelay: `${delay}s`,
          } as CSSProperties} />
        ))}
      </span>
      <span className="kts-pupil" style={atPixel(1297.5, 309.5)} />
      <span className="kts-pupil" style={atPixel(1341.5, 311.5)} />
      <span className="kts-armor-sheen"><i /></span>
    </>
  );
}
