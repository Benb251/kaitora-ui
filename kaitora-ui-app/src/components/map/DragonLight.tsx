import type { FactionId } from '../../data/gameData';
import { useEffect, useRef, type ReactNode } from 'react';
import { makeRenderer } from './dragonRenderer';

export function MapLight({ id,world = false, children }: {id:FactionId; world?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let renderer: ReturnType<typeof makeRenderer>,
      raf = 0;
    const tick = (now: number) => {
      if (!renderer) return;
      renderer.draw(reduce.matches ? 2.4 : now * 0.001);
      if (!reduce.matches) raf = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) tick(performance.now());
    };
    const start = () => {
      renderer = makeRenderer(canvas, world,id);
      if (renderer) {
        sync();
        canvas.dataset.lit = 'true';
      }
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      renderer?.dispose();
      renderer = undefined;
      delete canvas.dataset.lit;
    };
    const lost = (e: Event) => {
      e.preventDefault();
      stop();
    };
    start();
    canvas.addEventListener('webglcontextlost', lost);
    canvas.addEventListener('webglcontextrestored', start);
    reduce.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      stop();
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', start);
      reduce.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [world,id]);
  return (
    <>
      <canvas
        className="map-light"
        width={world ? 562 : 617}
        height={world ? 594 : 802}
        aria-hidden="true"
        ref={ref}
      />
      {children}
    </>
  );
}
