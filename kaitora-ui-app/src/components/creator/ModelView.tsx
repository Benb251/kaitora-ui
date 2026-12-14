import { useEffect, useRef, useState } from 'react';
import type { Appearance } from './appearance';
import type { startStage } from './stage';

interface Props {
  id: string;
  look: Appearance;
  view: string;
  onStatus?: (ready: boolean) => void;
}
export function ModelView({ id, look, view, onStatus }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<ReturnType<typeof startStage> | null>(null);
  const currentView = useRef(view);
  currentView.current = view;
  const [state,setState] = useState('loading');
  const [retry,setRetry] = useState(0);
  const preview = view === 'roster';
  useEffect(() => {
    let disposed = false;
    const el = canvas.current!;
    setState('loading'); onStatus?.(false);
    const fail = () => { if (!disposed) { setState('error'); onStatus?.(false); } };
    import('./stage').then(({ startStage }) => {
      if (disposed) return;
      stage.current = startStage(el, id, status => {
        if (disposed) return;
        setState(status); onStatus?.(status === 'ready');
      });
      stage.current.focus(currentView.current, true);
      setState('model');
    }).catch(fail);
    return () => { disposed = true; stage.current?.dispose(); stage.current = null; };
  }, [id, retry, onStatus]);
  useEffect(() => { stage.current?.update(look); }, [look, state]);
  useEffect(() => { stage.current?.focus(view); }, [view, state]);
  return <div className={preview ? 'custom-preview' : 'creator-model'} data-status={state}>
    <canvas ref={canvas} role="img" aria-label="Mô hình nhân vật 3D · góc nhìn cố định" />
    {!preview && state!=='ready' && <div className="creator-loading" role="status">
      {state==='error' ? <button onClick={()=>setRetry(n=>n+1)}>Chưa tải được mô hình · Thử lại</button> : 'Đang tải mô hình…'}
    </div>}
  </div>;
}
