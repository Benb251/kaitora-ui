import { useEffect, useState } from 'react';
import { useGame } from '../state/gameStore';
import { REALMS, type FactionId } from '../data/gameData';
import { ScreenHeader } from '../components/ScreenHeader';
import { GameButton } from '../components/GameButton';
import { RealmCards, WorldIslands } from '../components/map/RealmViews';
import { sfx } from '../audio/sfx';
import './mapSelect.css';

const currencies = { gold: 'Vàng', crystal: 'Pha lê linh hồn', shard: 'Mảnh Ảnh Giới' } as const;
const rewardTypes = Object.keys(currencies) as (keyof typeof currencies)[];
const modes = [
  {
    id: 'cards',
    label: 'Thẻ vùng đất',
    icon: 'M8 4h12v20H8z M5 6 1 8l4 15m18-17 4 2-4 15M14 9l3 5-3 5-3-5z',
  },
  { id: 'world', label: 'Bản đồ thế giới', icon: 'M2 7l8-4 8 4 8-4v18l-8 4-8-4-8 4z M10 3v18M18 7v18' },
] as const;

export function MapSelectScreen() {
  const { selectedRealm, setSelectedRealm, navigate, helpModal } = useGame();
  const [mode, setMode] = useState<'cards' | 'world'>(() =>
    new URLSearchParams(window.location.search).get('view') === 'world' ? 'world' : 'cards',
  );
  const current = REALMS.find((r) => r.id === selectedRealm) ?? REALMS[1];
  const index = REALMS.indexOf(current);
  const enter = () => navigate('combat', true);

  function switchMode(id: typeof mode) {
    if (mode === id) return;
    sfx.tab();
    setMode(id);
  }

  function select(id: FactionId) {
    if (id === current.id) return;
    sfx.tab();
    setSelectedRealm(id);
  }

  function cycle(step: number) {
    select(REALMS[(index + step + REALMS.length) % REALMS.length].id);
  }

  useEffect(() => {
    if (helpModal) return;
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.metaKey || event.ctrlKey || event.defaultPrevented) return;
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      if (event.repeat) return;
      const step = event.key === 'ArrowLeft' ? -1 : 1;
      cycle(step);
      if (document.activeElement?.matches('.map-region')) {
        const regions = document.querySelectorAll<HTMLButtonElement>('.map-region');
        regions[(index + step + regions.length) % regions.length]?.focus({ preventScroll: true });
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, helpModal, setSelectedRealm]);

  return (
    <div className="screen-root map-select" data-mode={mode} data-realm={current.id}>
      <div className="map-scenery" aria-hidden="true">
        <img className="screen-bg" src="/assets/characters_maps/bg_map_select_shrine.png" alt="" />
        <img className="screen-bg" src="/assets/characters_maps/bg_world_map_islands.png" alt="" />
      </div>
      <ScreenHeader
        title="BẢN ĐỒ"
        helpTitle="CHỌN VÙNG ĐẤT"
        helpBody="Chọn thẻ hoặc vuốt ngang để đổi vùng. Trên bản đồ thế giới, chọn một hòn đảo để xem thông tin. Bạn cũng có thể dùng phím ← và →. Nhấn Vào trận hoặc nhấp đúp vào đảo để bắt đầu. Cấp đề xuất chỉ để tham khảo."
      />
      <div className="map-modes" role="group" aria-label="Chế độ hiển thị">
        {modes.map(({ id, label, icon }) => (
          <button
            type="button"
            key={id}
            aria-pressed={mode === id}
            onPointerUp={(event) => {
              // A fling can suppress the browser's next synthetic click.
              if (event.pointerType !== 'touch' || !event.isPrimary) return;
              const hit = document.elementFromPoint(event.clientX, event.clientY);
              if (event.currentTarget.contains(hit)) switchMode(id);
            }}
            onClick={() => switchMode(id)}
          >
            <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
              <path d={icon} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
            </svg>
            {label}
          </button>
        ))}
      </div>
      {mode === 'cards' ? (
        <RealmCards activeIndex={index} select={select} cycle={cycle} />
      ) : (
        <WorldIslands active={current} select={select} enter={enter} />
      )}
      <div className="map-motes" aria-hidden="true">
        {Array.from({ length: 22 }, (_, i) => (
          <i
            key={i}
            style={{
              left: ((i * 37) % 101) + '%',
              animationDelay: -((i * 7.34) % 18) + 's',
              animationDuration: 12 + (i % 8) + 's',
            }}
          />
        ))}
      </div>
      <footer className="map-footer">
        <div className="map-encounter" key={current.id} aria-live="polite" aria-atomic="true">
          <div>
            <span>Cấp đề xuất</span>
            <b>{current.recommendedLv}</b>
          </div>
          <div>
            <span>Thủ lĩnh</span>
            <strong>{current.bossName}</strong>
          </div>
        </div>
        <div className="map-enter">
          <GameButton variant="cta_primary" width={414} height={100} fontSize={32} onClick={enter}>
            VÀO TRẬN
          </GameButton>
        </div>
        <div className="map-loot">
          <span>Thưởng chiến thắng</span>
          <div key={current.id}>
            {rewardTypes.map((type) => (
              <b key={type} title={currencies[type]}>
                <img src={'/assets/icons/icon_currency_' + type + '.png'} alt={currencies[type]} />
                {current.rewards[type].toLocaleString('vi-VN')}
              </b>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
