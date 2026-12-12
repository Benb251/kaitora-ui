import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react';
import { useGame } from '../state/gameStore';
import { GameButton } from '../components/GameButton';
import { AmbientParticles } from '../components/AmbientParticles';
import { sfx } from '../audio/sfx';
import { TitleHeroVfx } from './TitleHeroVfx';
import './titleScreenFx.css';

type SpriteState = 'normal' | 'hover' | 'pressed';

const MENU_ITEMS: { id: string; label: string; action: 'continue' | 'new' | 'maps' | 'settings' | 'exit' }[] = [
  { id: 'continue', label: 'TIẾP TỤC', action: 'continue' },
  { id: 'new', label: 'GAME MỚI', action: 'new' },
  { id: 'maps', label: 'TÙY CHỌN', action: 'maps' },
  { id: 'settings', label: 'CÀI ĐẶT', action: 'settings' },
  { id: 'exit', label: 'THOÁT', action: 'exit' },
];

const CONFIRM_DELAY_MS = 175;

const spriteUrl = (active: boolean, state: SpriteState) =>
  `/assets/frames_buttons/btn_menu_${active ? 'active' : 'teal'}_${state}.png`;

const vars = (values: Record<string, string | number>) => values as CSSProperties;
const clamp = (n: number) => Math.max(-1, Math.min(1, n));

const LOGO_EMBERS = [
  [21.4, 64.2, 2.3, -18, 48, 4.3, -1.7],
  [73.8, 55.6, 3.8, 24, 74, 5.1, -3.9],
  [46.1, 76.4, 2.7, -11, 59, 3.8, -0.6],
  [61.7, 68.3, 4.2, 17, 86, 5.7, -4.6],
  [32.9, 53.1, 3.1, -26, 63, 4.8, -2.4],
  [80.3, 72.8, 2.1, 9, 44, 3.6, -2.9],
  [53.6, 59.4, 4.5, -15, 92, 6.2, -5.1],
  [26.5, 77.2, 3.5, 21, 70, 5.3, -0.9],
  [67.2, 52.7, 2.5, -8, 54, 4.1, -3.2],
  [40.8, 66.9, 3.9, 29, 81, 5.9, -4.2],
  [18.7, 57.8, 2.0, -22, 46, 3.9, -1.2],
  [76.1, 62.5, 3.3, 13, 68, 4.7, -3.6],
  [57.9, 74.1, 2.8, -31, 77, 5.5, -2.1],
  [36.2, 60.7, 4.1, 6, 88, 6.1, -5.4],
].map(([x, y, size, dx, rise, duration, delay], i) => (
  <i
    key={i}
    style={vars({
      '--x': `${x}%`,
      '--y': `${y}%`,
      '--size': `${size}px`,
      '--dx': `${dx}px`,
      '--rise': `${rise}px`,
      '--duration': `${duration}s`,
      '--delay': `${delay}s`,
    })}
  />
));

export const TitleScreen: React.FC = () => {
  const { navigate, pushToast } = useGame();
  const staticPreview = new URLSearchParams(window.location.search).get('titlePreview') === 'original';

  const [focusedIdx, setFocusedIdx] = useState(0);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [pressedIdx, setPressedIdx] = useState<number | null>(null);
  const [hits, setHits] = useState<number[]>(() => MENU_ITEMS.map(() => 0));
  const [impact, setImpact] = useState<{ index: number; serial: number } | null>(null);
  const [reducedMotion, setReducedMotion] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [confirmExit, setConfirmExit] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const slotRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusedRef = useRef(0);
  const confirmExitRef = useRef(false);
  const confirmingRef = useRef(false);
  const reducedMotionRef = useRef(false);
  const serialRef = useRef(0);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const impactTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const motionRef = useRef({
    x: 0,
    y: 0,
    mx: 0,
    my: 0,
    slot: -1,
    previousSlot: -1,
    writtenX: 0,
    writtenY: 0,
    writtenMX: 0,
    writtenMY: 0,
    raf: 0,
  });

  confirmExitRef.current = confirmExit;

  const choose = useCallback((idx: number, playSound = true) => {
    if (focusedRef.current !== idx && playSound) sfx.hover();
    focusedRef.current = idx;
    setFocusedIdx(idx);
  }, []);

  const flushMotion = useCallback(() => {
    const m = motionRef.current;
    m.raf = 0;
    if (m.x !== m.writtenX || m.y !== m.writtenY) {
      stageRef.current?.style.setProperty('--px', String(m.x));
      stageRef.current?.style.setProperty('--py', String(m.y));
      m.writtenX = m.x;
      m.writtenY = m.y;
    }
    if (m.previousSlot !== m.slot && m.previousSlot >= 0) {
      const prev = slotRefs.current[m.previousSlot];
      prev?.style.setProperty('--mx', '0px');
      prev?.style.setProperty('--my', '0px');
    }
    if (m.slot >= 0 && (m.slot !== m.previousSlot || m.mx !== m.writtenMX || m.my !== m.writtenMY)) {
      const target = slotRefs.current[m.slot];
      target?.style.setProperty('--mx', `${m.mx}px`);
      target?.style.setProperty('--my', `${m.my}px`);
    }
    m.previousSlot = m.slot;
    m.writtenMX = m.mx;
    m.writtenMY = m.my;
  }, []);

  const scheduleMotion = useCallback(() => {
    if (!motionRef.current.raf) {
      motionRef.current.raf = requestAnimationFrame(flushMotion);
    }
  }, [flushMotion]);

  const resetMotion = useCallback(() => {
    const m = motionRef.current;
    cancelAnimationFrame(m.raf);
    Object.assign(m, { x: 0, y: 0, mx: 0, my: 0, slot: -1 });
    flushMotion();
  }, [flushMotion]);

  const resetSlotMotion = useCallback(
    (idx: number) => {
      const m = motionRef.current;
      if (m.slot !== idx) return;
      Object.assign(m, { slot: -1, mx: 0, my: 0 });
      scheduleMotion();
    },
    [scheduleMotion]
  );

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || reducedMotionRef.current || confirmExitRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const m = motionRef.current;
    m.x = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1);
    m.y = clamp(((e.clientY - rect.top) / rect.height) * 2 - 1);

    const slot = (e.target as HTMLElement).closest<HTMLButtonElement>('.kts-slot');
    m.slot = slot ? slotRefs.current.indexOf(slot) : -1;
    if (slot && m.slot >= 0) {
      const box = slot.getBoundingClientRect();
      m.mx = clamp(((e.clientX - box.left) / box.width) * 2 - 1) * 4;
      m.my = clamp(((e.clientY - box.top) / box.height) * 2 - 1) * 4;
    } else {
      m.mx = 0;
      m.my = 0;
    }
    scheduleMotion();
  };

  const triggerMenuAction = useCallback(
    (idx: number) => {
      if (confirmingRef.current || confirmExitRef.current) return;
      const action = MENU_ITEMS[idx].action;

      choose(idx, false);
      setHoveredIdx(null);
      setPressedIdx(null);
      sfx.click();

      const nextSerial = ++serialRef.current;
      setHits((prev) => prev.map((count, i) => (i === idx ? count + 1 : count)));
      setImpact({ index: idx, serial: nextSerial });
      clearTimeout(impactTimerRef.current);
      impactTimerRef.current = setTimeout(() => {
        setImpact(null);
      }, 360);

      if (action === 'exit') {
        setConfirmExit(true);
        return;
      }

      confirmingRef.current = true;
      clearTimeout(navTimerRef.current);
      navTimerRef.current = setTimeout(() => {
        if (action === 'continue') navigate('character', true);
        else if (action === 'new') navigate('creator', true);
        else if (action === 'maps') navigate('mapselect', false);
        else if (action === 'settings') navigate('settings', false);
      }, CONFIRM_DELAY_MS);
    },
    [choose, navigate]
  );

  // Preload all 6 menu button sprites & clean up timers/rAF on unmount
  useLayoutEffect(() => {
    const preloaded: HTMLImageElement[] = [];
    for (const active of [true, false]) {
      for (const state of ['normal', 'hover', 'pressed'] as const) {
        const img = new Image();
        img.src = spriteUrl(active, state);
        preloaded.push(img);
      }
    }
    return () => {
      cancelAnimationFrame(motionRef.current.raf);
      motionRef.current.raf = 0;
      clearTimeout(navTimerRef.current);
      clearTimeout(impactTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedMotionRef.current = query.matches;
      setReducedMotion(query.matches);
      if (query.matches) resetMotion();
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, [resetMotion]);

  useEffect(() => {
    const release = () => setPressedIdx(null);
    const onBlur = () => {
      release();
      setHoveredIdx(null);
      resetMotion();
    };

    const onKey = (e: KeyboardEvent) => {
      if (confirmExitRef.current) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          sfx.back();
          setConfirmExit(false);
        }
        return;
      }
      if (confirmingRef.current) return;

      const target = e.target as HTMLElement | null;
      if (
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        e.isComposing ||
        target?.closest('textarea,[contenteditable="true"],input,select')
      ) {
        return;
      }

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        resetMotion();
        setHoveredIdx(null);
        const next = (focusedRef.current + 1) % MENU_ITEMS.length;
        choose(next);
        slotRefs.current[next]?.focus({ preventScroll: true });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        resetMotion();
        setHoveredIdx(null);
        const next = (focusedRef.current - 1 + MENU_ITEMS.length) % MENU_ITEMS.length;
        choose(next);
        slotRefs.current[next]?.focus({ preventScroll: true });
      } else if (e.key === 'Enter' && !target?.closest('.qa-dock')) {
        e.preventDefault();
        if (!e.repeat) triggerMenuAction(focusedRef.current);
      }
    };

    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', release);
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', onBlur);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', release);
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', onBlur);
      window.removeEventListener('blur', onBlur);
    };
  }, [choose, resetMotion, triggerMenuAction]);

  return (
    <div
      ref={stageRef}
      className="screen-root"
      data-title-preview={staticPreview ? 'original' : 'flow'}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => {
        resetMotion();
        setHoveredIdx(null);
        setPressedIdx(null);
      }}
    >
      <div className="kts-scene" aria-hidden="true">
        <img
          className="kts-background"
          src="/assets/characters_maps/bg_title_citadel.png"
          alt=""
          draggable={false}
        />
        <div className="kts-sunlight" />
        <div className="kts-atmosphere">
          <div className="kts-god-rays kts-god-rays-near" />
          <div className="kts-god-rays kts-god-rays-far" />
        </div>
        <div className="kts-hero-parallax">
          <div className="kts-hero-shadow" />
          <div className="kts-hero-breath">
            <img
              className="kts-hero-image"
              src="/assets/title_keyframes/title_kagetsura_idle_character.webp"
              alt=""
              draggable={false}
            />
            <TitleHeroVfx />
          </div>
        </div>
        {!staticPreview && !reducedMotion && (
          <div className="kts-foreground">
            <AmbientParticles mode="embers" count={36} />
          </div>
        )}
      </div>

      {/* Left Column: Logo A (Imperial Forged) */}
      <div className="kts-logo" aria-label="KAITORA">
        <div className="kts-logo-intro">
          <div className="kts-logo-idle">
            <img
              className="kts-logo-image"
              src="/assets/branding/kaitora_logo.png"
              alt="KAITORA"
              draggable={false}
            />
            <span className="kts-logo-warm" aria-hidden="true" />
            <span className="kts-logo-jade" aria-hidden="true" />
            <span className="kts-logo-sheen" aria-hidden="true" />
            <span className="kts-embers" aria-hidden="true">
              {LOGO_EMBERS}
            </span>
          </div>
        </div>
      </div>

      {/* Left Column: Button C (Cinematic 3D) Menu */}
      <nav
        className="kts-menu"
        aria-label="Menu chính"
        style={vars({ '--selected': focusedIdx })}
      >
        <span className="kts-cursor" aria-hidden="true">
          <i />
          <i />
        </span>
        {MENU_ITEMS.map((item, idx) => {
          const isActive = focusedIdx === idx;
          const spriteState: SpriteState =
            pressedIdx === idx ? 'pressed' : hoveredIdx === idx ? 'hover' : 'normal';
          return (
            <button
              key={item.id}
              type="button"
              ref={(node) => {
                slotRefs.current[idx] = node;
              }}
              className="kts-slot"
              aria-current={isActive ? true : undefined}
              tabIndex={isActive ? 0 : -1}
              data-active={isActive}
              style={vars({ '--i': idx })}
              onPointerEnter={() => {
                setHoveredIdx(idx);
                choose(idx);
              }}
              onPointerLeave={() => {
                resetSlotMotion(idx);
                setHoveredIdx(null);
                setPressedIdx(null);
              }}
              onPointerDown={(e) => {
                if (e.button === 0) setPressedIdx(idx);
              }}
              onPointerCancel={() => setPressedIdx(null)}
              onFocus={() => choose(idx)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  if (e.repeat) e.preventDefault();
                  else setPressedIdx(idx);
                }
              }}
              onBlur={() => setPressedIdx(null)}
              onClick={() => triggerMenuAction(idx)}
            >
              <span className="kts-entry">
                <span className="kts-magnet">
                  <span className="kts-face">
                    <span
                      className="kts-recoil"
                      data-hit={impact?.index === idx}
                      data-pulse={hits[idx] % 2 ? 'odd' : 'even'}
                    >
                      <img
                        className="kts-sprite kts-teal"
                        src={spriteUrl(false, spriteState)}
                        alt=""
                        draggable={false}
                      />
                      <img
                        className="kts-sprite kts-active"
                        src={spriteUrl(true, spriteState)}
                        alt=""
                        draggable={false}
                      />
                      <span className="kts-glint" aria-hidden="true" />
                      <span className="kts-label">{item.label}</span>
                      {impact?.index === idx && (
                        <span className="kts-impact" key={impact.serial} aria-hidden="true">
                          {Array.from({ length: 10 }, (_, i) => (
                            <i key={i} style={vars({ '--i': i })} />
                          ))}
                        </span>
                      )}
                    </span>
                  </span>
                </span>
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bottom Left Version */}
      <div
        style={{
          position: 'absolute',
          left: 44,
          bottom: 30,
          zIndex: 25,
          fontSize: 16,
          lineHeight: 1.38,
          color: '#EFE5D2',
          textShadow: '0 2px 6px rgba(0,0,0,0.85)',
        }}
      >
        <div>Ver. 1.6.0</div>
        <div>DLC Ver. 2.0</div>
      </div>

      {/* Bottom Right Platform Icons */}
      <img
        src="/assets/branding/platform_icons.png"
        alt="PC / PlayStation / Xbox"
        style={{
          position: 'absolute',
          right: 44,
          bottom: 30,
          height: 50,
          width: 'auto',
          zIndex: 25,
          opacity: 0.92,
          filter: 'drop-shadow(0 2px 8px rgba(0,0,0,0.75))',
        }}
      />

      {/* Confirm Exit Modal */}
      {confirmExit && (
        <div className="modal-backdrop" onClick={() => setConfirmExit(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">THOÁT KHỎI KAITORA?</h3>
            <p className="modal-body">
              Tiến trình nâng cấp nhân vật, trang bị và cài đặt hiện tại vẫn được giữ nguyên trong phiên làm việc.
              Bạn có chắc chắn muốn rời Ảnh Giới?
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 24 }}>
              <GameButton variant="dark_secondary" width={210} height={58} fontSize={21} onClick={() => setConfirmExit(false)}>
                HỦY BỎ
              </GameButton>
              <GameButton
                variant="gold_confirm"
                width={210}
                height={58}
                fontSize={21}
                onClick={() => {
                  sfx.back();
                  setConfirmExit(false);
                  pushToast('Phiên demo KAITORA vẫn mở — nhấn TIẾP TỤC để vào sảnh nhân vật.', 'info');
                }}
              >
                XÁC NHẬN
              </GameButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
