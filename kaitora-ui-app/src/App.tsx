import React, { useEffect, useState } from 'react';
import { GameProvider, useGame } from './state/gameStore';
import { ScreenId } from './data/gameData';
import { TitleScreen } from './screens/TitleScreen';
import { LoadingScreen } from './screens/LoadingScreen';
import { CharacterCreatorScreen } from './screens/CharacterCreatorScreen';
import { CharacterScreen } from './screens/CharacterScreen';
import { EnhancementScreen } from './screens/EnhancementScreen';
import { SkillTreeScreen } from './screens/SkillTreeScreen';
import { MapSelectScreen } from './screens/MapSelectScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { CombatScreen } from './screens/CombatScreen';
import { GameButton } from './components/GameButton';
import { sfx } from './audio/sfx';

const showQaDock = new URLSearchParams(window.location.search).get('qa') === '1';

const QA_SCREENS: { id: ScreenId; label: string }[] = [
  { id: 'title', label: 'Title' },
  { id: 'loading', label: 'Loading' },
  { id: 'creator', label: 'Tùy chỉnh' },
  { id: 'character', label: 'Nhân vật' },
  { id: 'enhance', label: 'Cường hóa' },
  { id: 'skilltree', label: 'Kỹ năng' },
  { id: 'mapselect', label: 'Bản đồ' },
  { id: 'combat', label: 'Combat HUD' },
  { id: 'settings', label: 'Cài đặt' },
];

const StageContent: React.FC = () => {
  const {
    screen,
    navigate,
    goBack,
    showSafeArea,
    setShowSafeArea,
    muted,
    toggleMute,
    helpModal,
    closeHelp,
    toasts,
  } = useGame();

  // Only a direct loading preview should pause, never later trips through this screen.
  const [previewLoad, setPreviewLoad] = useState(() => screen === 'loading');
  useEffect(() => {
    if (screen !== 'loading') setPreviewLoad(false);
  }, [screen]);

  const [scale, setScale] = useState(1);

  useEffect(() => {
    const updateScale = () => {
      const sw = window.innerWidth / 1920;
      const sh = window.innerHeight / 1080;
      setScale(Math.min(sw, sh));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (helpModal) closeHelp();
        else if (screen !== 'title' && screen !== 'loading' && screen !== 'combat') goBack();
      } else if (e.key === 'F1') {
        e.preventDefault();
        setShowSafeArea((v) => !v);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, helpModal, closeHelp, goBack, setShowSafeArea]);

  return (
    <div className="viewport-shell">
      <div className="game-stage" style={{ transform: `translate(-50%, -50%) scale(${scale})` }}>
        {/* Active Screen */}
        {screen === 'title' && <TitleScreen />}
        {screen === 'loading' && <LoadingScreen preview={previewLoad} />}
        {screen === 'creator' && <CharacterCreatorScreen />}
        {screen === 'character' && <CharacterScreen />}
        {screen === 'enhance' && <EnhancementScreen />}
        {screen === 'skilltree' && <SkillTreeScreen />}
        {screen === 'mapselect' && <MapSelectScreen />}
        {screen === 'combat' && <CombatScreen />}
        {screen === 'settings' && <SettingsScreen />}

        {/* Subtle QA Quick Switcher & Safe-Area Toggle */}
        {showQaDock && (
          <div className="qa-dock" title="Thanh chuyển nhanh màn hình cho QA & Duyệt UI">
            {QA_SCREENS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={screen === item.id ? 'active' : ''}
                onClick={() => {
                  sfx.tab();
                  navigate(item.id, false);
                }}
              >
                {item.label}
              </button>
            ))}
            <span className="qa-sep" />
            <button
              type="button"
              className={showSafeArea ? 'active' : ''}
              onClick={() => setShowSafeArea((v) => !v)}
              title="Bật/tắt khung Safe-Area 16:9 (F1)"
            >
              Safe-Area
            </button>
            <button type="button" onClick={toggleMute} title="Bật/tắt âm thanh SFX">
              {muted ? 'SFX: OFF' : 'SFX: ON'}
            </button>
          </div>
        )}

        {/* Live Toast Stack */}
        {toasts.length > 0 && (
          <div className="toast-stack">
            {toasts.map((t) => (
              <div key={t.id} className={`toast-item ${t.kind}`}>
                {t.text}
              </div>
            ))}
          </div>
        )}

        {/* Contextual Help Modal */}
        {helpModal && (
          <div className="modal-backdrop" onClick={closeHelp}>
            <div className="modal-card" onClick={(e) => e.stopPropagation()}>
              <h3 className="modal-title">{helpModal.title}</h3>
              <p className="modal-body">{helpModal.body}</p>
              <GameButton variant="gold_confirm" width={220} height={58} fontSize={21} onClick={closeHelp}>
                ĐÃ HIỂU
              </GameButton>
            </div>
          </div>
        )}

        {/* 16:9 & Console Overscan Safe-Area Guide */}
        {showSafeArea && (
          <div className="safe-area-overlay">
            <div className="safe-area-action">
              <span className="safe-area-label">HUD Action Safe (95% · 1920×1080 / Ref 2560×1440)</span>
            </div>
            <div className="safe-area-title">
              <span className="safe-area-label" style={{ color: '#F5D993', top: 'auto', bottom: 4 }}>
                Console TV Title Safe (90%)
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const App: React.FC = () => (
  <GameProvider>
    <StageContent />
  </GameProvider>
);

export default App;
