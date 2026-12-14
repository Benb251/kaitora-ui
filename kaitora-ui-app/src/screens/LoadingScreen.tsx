import { useCallback, useEffect, useRef, useState } from 'react';
import { useGame } from '../state/gameStore';
import { LOADING_TIPS, REALMS } from '../data/gameData';
import './loadingScreen.css';

export function LoadingScreen({ preview = false }: { preview?: boolean }) {
  const { loadingTarget, selectedRealm, navigate } = useGame();
  const realm = REALMS.find(item => item.id === (loadingTarget === 'combat' ? selectedRealm : 'deer')) ?? REALMS[0];
  const [progress, setProgress] = useState(preview ? 65 : 0);
  const [tipIdx] = useState(() => Math.floor(Math.random() * LOADING_TIPS.length));
  const finished = useRef(false);
  const raf = useRef(0);
  const timer = useRef(0);
  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    cancelAnimationFrame(raf.current);
    window.clearTimeout(timer.current);
    navigate(loadingTarget, false);
  }, [loadingTarget, navigate]);

  useEffect(() => {
    finished.current = false;
    const start = performance.now();
    setProgress(preview ? 65 : 0);
    const step = (now: number) => {
      if (finished.current) return;
      const t = Math.max(0, Math.min(1, (now - start) / 1650));
      const value = t < 0.72 ? t / 0.72 * 78 : 78 + (t - 0.72) / 0.28 * 22;
      setProgress(Math.round(value));
      if (t < 1) raf.current = requestAnimationFrame(step);
      else timer.current = window.setTimeout(finish, 180);
    };
    if (!preview) raf.current = requestAnimationFrame(step);
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.code === 'Space' || event.code === 'Enter') {
        event.preventDefault();
        finish();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      finished.current = true;
      cancelAnimationFrame(raf.current);
      window.clearTimeout(timer.current);
      window.removeEventListener('keydown', onKey);
    };
  }, [finish, preview]);

  return (
    <div className="screen-root arrival-loading" onClick={finish}>
      <img className="screen-bg loading-landscape" src={realm.arenaBg} alt="" />
      <div className="loading-ink" aria-hidden="true" />
      <img className="loading-logo" src="/assets/branding/kaitora_logo.png" alt="KAITORA" />
      <div className="loading-motes" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ left: `${8 + (i * 29) % 85}%`, top: `${18 + (i * 17) % 55}%`, animationDelay: `${-i * 1.3}s` }} />)}
      </div>
      <section className="loading-content" aria-label="Đang chuyển màn hình">
        <p className="loading-eyebrow"><span />HÀNH TRÌNH QUA ẢNH GIỚI<span /></p>
        <h1>{realm.name}</h1>
        <p className="loading-caption">{realm.lore}</p>
        <div className="loading-meter" role="progressbar" aria-label="Tiến trình tải" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
          <div className="loading-meter-track"><div className="loading-meter-fill" style={{ width: `${progress}%` }} /></div>
          <img className="loading-meter-frame" src="/assets/hud/loading_bar_frame_empty.png" alt="" />
          <span className="loading-meter-value">{progress}<small>%</small></span>
        </div>
        <p className="loading-tip">{LOADING_TIPS[tipIdx]}</p>
        <button className="loading-skip" type="button" onClick={finish}>Nhấn <kbd>SPACE</kbd> hoặc chạm để tiếp tục <span>›</span></button>
      </section>
    </div>
  );
}
