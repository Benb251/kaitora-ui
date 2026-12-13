import { useEffect, useRef, useState } from 'react';

interface PortraitProps {
  id: string;
  name: string;
}

async function loadLayer(file: string) {
  const layer = new Image();
  layer.src = '/assets/portrait_layers/akihiro/' + file + '.png';
  await layer.decode();
  return layer;
}

// The keyed parent gives each selection a fresh entrance and canvas.
export function HeroPortrait({ id, name }: PortraitProps) {
  const base = '/assets/portrait_layers/' + id + '/pose';
  const poster = useRef<HTMLImageElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const [active, setActive] = useState(false);
  const [motion, setMotion] = useState(() => !matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => {
      setActive(false);
      setMotion(!reduce.matches);
    };
    reduce.addEventListener('change', update);
    return () => reduce.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const image = poster.current;
    const canvas = surface.current;
    if (!motion || !image || !canvas) return;
    let dispose: (() => void) | undefined;
    const abort = new AbortController();
    const lost = () => setActive(false);
    canvas.addEventListener('webglcontextlost', lost);
    Promise.all([
      import('./portraitStage'),
      fetch(base + '.depth', { signal: abort.signal }).then(r => {
        if (!r.ok) throw new Error('Missing portrait depth');
        return r.arrayBuffer();
      }),
      id === 'akihiro'
        ? Promise.all([loadLayer('body'), loadLayer('hem'), loadLayer('cord')])
        : image.decode().then(() => [image]),
    ]).then(([stage, depth, layers]) => {
      if (abort.signal.aborted) return;
      dispose = stage.startPortrait(canvas, layers, id, new Uint8Array(depth));
      setActive(Boolean(dispose));
    }).catch(() => {
      if (!abort.signal.aborted) setActive(false);
    });
    return () => {
      abort.abort();
      canvas.removeEventListener('webglcontextlost', lost);
      dispose?.();
    };
  }, [base, id, motion]);

  return (
    <div className="character-portrait" data-hero={id} data-live={motion && active} role="img" aria-label={name}>
      <img ref={poster} src={base + '.webp'} alt="" draggable={false} />
      {motion && <canvas ref={surface} aria-hidden="true" />}
    </div>
  );
}
