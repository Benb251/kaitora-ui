import React, { useEffect, useRef } from 'react';

interface AmbientParticlesProps {
  mode?: 'gold' | 'sakura' | 'embers';
  count?: number;
}

export const AmbientParticles: React.FC<AmbientParticlesProps> = ({ mode = 'gold', count = 34 }) => {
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
        } else if (mode === 'embers') {
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.r * 2.6);
          g.addColorStop(0, `rgba(255, 224, 150, ${a.toFixed(3)})`);
          g.addColorStop(0.5, `rgba(235, 112, 54, ${(a * 0.6).toFixed(3)})`);
          g.addColorStop(1, 'rgba(235, 112, 54, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, p.r * 2.6, 0, Math.PI * 2);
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
