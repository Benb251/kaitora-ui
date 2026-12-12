import React, { useEffect, useRef } from 'react';
import './ambientEmbers.css';

interface AmbientParticlesProps {
  mode?: 'gold' | 'sakura' | 'embers';
  count?: number;
}

export const AmbientParticles: React.FC<AmbientParticlesProps> = ({ mode = 'gold', count = 34 }) => {
  if (mode === 'embers') return <AmbientEmbers count={count} />;
  return <CanvasParticles mode={mode} count={count} />;
};

// Distribute embers across the whole stage from the first frame, including after a menu rerender.
const AmbientEmbers = React.memo(function AmbientEmbers({ count }: { count: number }) {
  return (
    <div className="ambient-embers" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const duration = 20 + (i * 17) % 34;
        const style = {
          left: `${((i + 1) * 61.8034) % 100}%`,
          width: 7 + (i * 7) % 14,
          animationDuration: `${duration}s`,
          animationDelay: `${-((i * 0.41421 + 0.37) % 1) * duration}s`,
          '--drift': `${(i * 37) % 121 - 60}px`,
          '--intensity': 0.34 + ((i * 13) % 38) / 100,
        } as React.CSSProperties;
        return <i key={i} style={style} />;
      })}
    </div>
  );
});

const CanvasParticles = ({ mode, count }: { mode: 'gold' | 'sakura'; count: number }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 1920;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    const particles = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: mode === 'sakura' ? 3.5 + Math.random() * 4.5 : 1.5 + Math.random() * 3.2,
      vx: mode === 'sakura' ? -0.45 - Math.random() * 0.7 : (Math.random() - 0.5) * 0.45,
      vy: mode === 'sakura' ? 0.5 + Math.random() * 0.85 : -0.25 - Math.random() * 0.65,
      alpha: 0.2 + Math.random() * 0.55,
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let tick = 0;
    const render = () => {
      tick += 0.016;
      ctx.clearRect(0, 0, W, H);
      for (const p of particles) {
        p.x += p.vx + Math.sin(tick + p.phase) * 0.25;
        p.y += p.vy;
        if (p.y < -20) p.y = H + 20;
        if (p.y > H + 20) p.y = -20;
        if (p.x < -20) p.x = W + 20;
        if (p.x > W + 20) p.x = -20;

        const flicker = 0.65 + 0.35 * Math.sin(tick * 2.2 + p.phase);
        const a = p.alpha * flicker;

        ctx.save();
        ctx.translate(p.x, p.y);
        if (mode === 'sakura') {
          ctx.rotate(tick * 0.7 + p.phase);
          ctx.fillStyle = `rgba(255, 192, 214, ${a.toFixed(3)})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 2.4);
          g.addColorStop(0, `rgba(255, 240, 196, ${a.toFixed(3)})`);
          g.addColorStop(0.55, `rgba(222, 178, 92, ${(a * 0.5).toFixed(3)})`);
          g.addColorStop(1, 'rgba(222, 178, 92, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [mode, count]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'absolute',
        inset: 0,
        width: 1920,
        height: 1080,
        pointerEvents: 'none',
        zIndex: 15,
      }}
    />
  );
};
