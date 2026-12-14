import { sfx } from '../audio/sfx';
import { useGame } from '../state/gameStore';
import { GameButton } from './GameButton';
import './characterActions.css';

const shortcuts = [
  ['enhance', 'Cường hóa', 'enhance'],
  ['creator', 'Tùy chỉnh', 'face'],
  ['mapselect', 'Chọn bản đồ', 'map'],
] as const;

export function CharacterActions() {
  const { navigate } = useGame();
  return (
    <nav className="character-actions" aria-label="Thao tác nhân vật">
      {shortcuts.map(([screen, label, icon]) => (
        <button type="button" className="character-shortcut" key={screen}
          onMouseEnter={() => sfx.hover()} onClick={() => { sfx.click(); navigate(screen); }}>
          {icon === 'face' ? <span className="shortcut-face" /> : (
            <svg width="34" height="34" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round">
              {icon === 'enhance' ? <path d="M4 4l6 1 11 12-4 4L5 10zM14 24l10-10m-5 5 8 8m-3 1 4-4M23 2l1.5 5L29 8.5 24.5 10 23 15l-1.5-5L17 8.5 21.5 7Z" />
                : <path d="M3 8l9-4 8 4 9-4v20l-9 4-8-4-9 4ZM12 4v20m8-16v20M6 21l3-6m14 4 3-6" />}
            </svg>
          )}
          {label}
        </button>
      ))}
      <GameButton variant="menu_teal" width={216} height={65} fontSize={22} onClick={() => navigate('combat', true)}>
        VÀO TRẬN
      </GameButton>
    </nav>
  );
}
