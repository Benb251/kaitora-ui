import React, { useEffect, useState } from 'react';
import { useGame } from '../state/gameStore';
import { LOADING_TIPS } from '../data/gameData';
import { AmbientParticles } from '../components/AmbientParticles';

export const LoadingScreen: React.FC = () => {
  const { loadingTarget, navigate } = useGame();
  const [progress, setProgress] = useState(0);
  const [tipIdx] = useState(() => Math.floor(Math.random() * LOADING_TIPS.length));

  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const duration = 1650; // smooth snappy 1.65s AAA load feel

    const step = (now: number) => {
      const elapsed = now - start;
      const t = Math.min(1, elapsed / duration);
      // Natural game loading curve (quick burst, brief 75% pause, smooth finish)
      const eased = t < 0.72 ? (t / 0.72) * 0.78 : 0.78 + ((t - 0.72) / 0.28) * 0.22;
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        window.setTimeout(() => navigate(loadingTarget, false), 180);
      }
    };
    raf = requestAnimationFrame(step);

    const onSkip = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        cancelAnimationFrame(raf);
        navigate(loadingTarget, false);
      }
    };
    window.addEventListener('keydown', onSkip);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onSkip);
    };
  }, [loadingTarget, navigate]);

  const barWidth = 1520;
  const barHeight = 76;
  const innerPadX = 52;
  const innerTrackW = barWidth - innerPadX * 2;
  const fillW = Math.max(0, (innerTrackW * progress) / 100);

  return (
    <div
      className="screen-root"
      onClick={() => navigate(loadingTarget, false)}
      style={{ cursor: 'pointer' }}
      title="Nhấn chuột hoặc phím Space để bỏ qua"
    >
      <img className="screen-bg" src="/assets/characters_maps/bg_loading_valley.png" alt="Loading Valley" />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: 'radial-gradient(circle at 50% 45%, rgba(16, 20, 24, 0.08), rgba(10, 12, 16, 0.55))',
        }}
      />
      <AmbientParticles mode="gold" count={32} />

      {/* Center Logo */}
      <img
        src="/assets/branding/kaitora_logo.png"
        alt="KAITORA"
        style={{
          position: 'absolute',
          left: '50%',
          top: 94,
          transform: 'translateX(-50%)',
          width: 720,
          height: 'auto',
          zIndex: 20,
          filter: 'drop-shadow(0 18px 34px rgba(0, 0, 0, 0.65))',
        }}
      />

      {/* Modular Clean Animated Loading Bar */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 138,
          transform: 'translateX(-50%)',
          width: barWidth,
          height: barHeight,
          zIndex: 25,
        }}
      >
        {/* Clean empty dark + gold frame */}
        <img
          src="/assets/hud/loading_bar_frame_empty.png"
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
        />

        {/* Clipped dynamic blue arcane energy fill */}
        <div
          style={{
            position: 'absolute',
            left: innerPadX,
            top: 20,
            height: barHeight - 40,
            width: fillW,
            overflow: 'hidden',
            borderRadius: 2,
          }}
        >
          <img
            src="/assets/hud/loading_bar_fill_energy.png"
            alt=""
            style={{ width: innerTrackW, height: '100%', objectFit: 'cover', display: 'block' }}
          />
        </div>

        {/* Leading-edge glowing spark head */}
        {progress > 2 && (
          <img
            src="/assets/hud/loading_bar_spark_head.png"
            alt=""
            style={{
              position: 'absolute',
              left: innerPadX + fillW,
              top: '50%',
              transform: 'translate(-50%, -50%)',
              width: 220,
              height: 'auto',
              mixBlendMode: 'screen',
              pointerEvents: 'none',
            }}
          />
        )}

        {/* Dynamic Percentage Text */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--k-font-num)',
            fontSize: 22,
            fontWeight: 700,
            letterSpacing: 2,
            color: '#FFFFFF',
            textShadow: '0 0 12px rgba(72, 200, 255, 0.95), 0 2px 5px rgba(0, 0, 0, 0.9)',
            zIndex: 4,
          }}
        >
          {progress}%
        </div>
      </div>

      {/* Rotating Lore Tip */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 58,
          transform: 'translateX(-50%)',
          maxWidth: 1180,
          textAlign: 'center',
          fontSize: 19,
          color: '#F5E9CE',
          textShadow: '0 2px 8px rgba(0, 0, 0, 0.95)',
          zIndex: 25,
          letterSpacing: 0.4,
        }}
      >
        {LOADING_TIPS[tipIdx]}
      </div>
    </div>
  );
};
