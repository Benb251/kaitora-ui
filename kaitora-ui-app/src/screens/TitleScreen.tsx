import React, { useEffect, useState } from 'react';
import { useGame } from '../state/gameStore';
import { GameButton } from '../components/GameButton';
import { AmbientParticles } from '../components/AmbientParticles';
import { sfx } from '../audio/sfx';

const MENU_ITEMS: { id: string; label: string; action: 'continue' | 'new' | 'maps' | 'settings' | 'exit' }[] = [
  { id: 'continue', label: 'TIẾP TỤC', action: 'continue' },
  { id: 'new', label: 'GAME MỚI', action: 'new' },
  { id: 'maps', label: 'TÙY CHỌN', action: 'maps' },
  { id: 'settings', label: 'CÀI ĐẶT', action: 'settings' },
  { id: 'exit', label: 'THOÁT', action: 'exit' },
];

// Set to '/assets/title_videos/title_kagetsura.mp4' after placing the VideoGen seamless loop MP4
// inside D:\UI-Game\kaitora-ui-kit\assets\title_videos\
const TITLE_VIDEO_SRC: string | null = null;

export const TitleScreen: React.FC = () => {
  const { navigate, pushToast } = useGame();
  const [focusedIdx, setFocusedIdx] = useState(0);
  const [mouseNorm, setMouseNorm] = useState({ x: 0, y: 0 });
  const [videoReady, setVideoReady] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);

  const handleAction = (action: (typeof MENU_ITEMS)[number]['action']) => {
    if (action === 'continue') navigate('character', true);
    else if (action === 'new') navigate('creator', true);
    else if (action === 'maps') navigate('mapselect', false);
    else if (action === 'settings') navigate('settings', false);
    else if (action === 'exit') setConfirmExit(true);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (confirmExit) {
        if (e.key === 'Escape') {
          e.stopPropagation();
          sfx.back();
          setConfirmExit(false);
        }
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        sfx.hover();
        setFocusedIdx((i) => (i + 1) % MENU_ITEMS.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        sfx.hover();
        setFocusedIdx((i) => (i - 1 + MENU_ITEMS.length) % MENU_ITEMS.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        sfx.click();
        handleAction(MENU_ITEMS[focusedIdx].action);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    setMouseNorm({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
  };

  return (
    <div className="screen-root" onMouseMove={handleMouseMove}>
      {/* Layer 1: Citadel 2D Parallax Backdrop */}
      <img
        src="/assets/characters_maps/bg_title_citadel.png"
        alt="KAITORA Citadel"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          transform: `scale(1.035) translate(${mouseNorm.x * -8}px, ${mouseNorm.y * -5}px)`,
          transition: 'transform 160ms ease-out',
          pointerEvents: 'none',
        }}
      />

      {/* Layer 2: Living 2D Kagetsura + Dragon Egg (exact ui ux 15.png framing + depth parallax) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: videoReady ? 0 : 1,
          transition: 'opacity 360ms ease',
          transform: `translate(${mouseNorm.x * 7}px, ${mouseNorm.y * 4}px)`,
          transitionProperty: 'opacity, transform',
          transitionDuration: '360ms, 180ms',
          pointerEvents: 'none',
          zIndex: 10,
        }}
      >
        <img
          src="/assets/characters_maps/char_spider_queen.png"
          alt="Kagetsura"
          className="anim-breath"
          style={{
            position: 'absolute',
            right: -70,
            bottom: -24,
            height: 920,
            width: 'auto',
            filter: 'drop-shadow(-14px 18px 34px rgba(15, 6, 18, 0.65))',
          }}
        />

        <img
          src="/assets/icons/item_dragon_egg.png"
          alt="Dragon Egg"
          className="anim-float"
          style={{
            position: 'absolute',
            left: 1318,
            top: 392,
            width: 78,
            height: 'auto',
            filter: 'drop-shadow(0 0 22px rgba(255, 224, 148, 0.92))',
          }}
        />
      </div>

      {/* Layer 3: Auto-Activating Seamless VideoGen Loop (when TITLE_VIDEO_SRC is provided) */}
      {TITLE_VIDEO_SRC && (
        <video
          src={TITLE_VIDEO_SRC}
          poster="/assets/title_keyframes/title_kagetsura_1080p.png"
          autoPlay
          loop
          muted
          playsInline
          onCanPlay={() => setVideoReady(true)}
          onError={() => setVideoReady(false)}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: videoReady ? 1 : 0,
            transition: 'opacity 420ms ease',
            pointerEvents: 'none',
            zIndex: 13,
          }}
        />
      )}

      <AmbientParticles mode="embers" count={34} />

      {/* Left Column: KAITORA Logo + 5 Menu Buttons (exact ui ux 15.png layout) */}
      <img
        src="/assets/branding/kaitora_logo.png"
        alt="KAITORA"
        className="title-logo-anim"
        style={{
          position: 'absolute',
          left: 112,
          top: 66,
          width: 615,
          height: 'auto',
          zIndex: 20,
          filter: 'drop-shadow(0 14px 28px rgba(0, 0, 0, 0.72))',
        }}
      />

      <div
        style={{
          position: 'absolute',
          left: 268,
          top: 446,
          zIndex: 25,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        {MENU_ITEMS.map((item, idx) => {
          const isFocused = focusedIdx === idx;
          return (
            <div
              key={item.id}
              className="title-menu-anim"
              onMouseEnter={() => setFocusedIdx(idx)}
              style={{
                animationDelay: `${90 + idx * 50}ms`,
                position: 'relative',
                display: 'flex',
                alignItems: 'center',
                transition: 'transform 160ms var(--k-ease)',
                transform: isFocused ? 'scale(1.05)' : 'scale(1)',
              }}
            >
              {isFocused && (
                <span
                  style={{
                    position: 'absolute',
                    left: -24,
                    width: 11,
                    height: 11,
                    transform: 'rotate(45deg)',
                    background: '#FFE499',
                    border: '1.5px solid #4A2810',
                    boxShadow: '0 0 12px rgba(255, 224, 130, 0.95)',
                  }}
                />
              )}
              <GameButton
                variant={isFocused ? 'menu_active' : 'menu_teal'}
                width={isFocused ? 298 : 268}
                height={isFocused ? 74 : 66}
                fontSize={isFocused ? 26 : 23}
                onClick={() => handleAction(item.action)}
              >
                {item.label}
              </GameButton>
            </div>
          );
        })}
      </div>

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
