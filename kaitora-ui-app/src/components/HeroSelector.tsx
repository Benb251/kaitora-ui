import { useGame } from '../state/gameStore';
import { sfx } from '../audio/sfx';
import './heroSelector.css';

export function HeroSelector({ previous, onSelect }: { previous: string | null; onSelect: (id: string) => void }) {
  const { heroes, selectedHero, pushToast } = useGame();
  // Keep the DOM nodes stationary. Re-inserting a keyed button cancels its CSS transition.
  const slots = [selectedHero, ...heroes.filter(hero => hero.id !== selectedHero.id)];
  return (
    <div className="hero-selector" data-changed={previous || undefined} role="group" aria-label="Chọn nhân vật">
      {heroes.map(hero => {
        const slot = slots.findIndex(entry => entry.id === hero.id);
        return (
          <button
            key={hero.id}
            type="button"
            className="character-avatar"
            data-slot={slot}
            tabIndex={slot === 0 ? 0 : -1}
            aria-keyshortcuts="ArrowUp ArrowDown Home End"
            onKeyDown={event => {
              const last = slots.length - 1;
              let next: number;
              switch (event.key) {
                case 'ArrowDown': next = slot === last ? 0 : slot + 1; break;
                case 'ArrowUp': next = slot === 0 ? last : slot - 1; break;
                case 'Home': next = 0; break;
                case 'End': next = last; break;
                default: return;
              }
              event.preventDefault();
              event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-slot="${next}"]`)?.focus({ preventScroll: true });
            }}
            data-returning={hero.id === previous || undefined}
            data-id={hero.id}
            aria-pressed={slot === 0}
            title={`${hero.name} (Lv.${hero.level}) — ${hero.titleRole}`}
            onClick={() => {
              if (slot === 0) return;
              sfx.click();
              onSelect(hero.id);
            }}
          >
            <span className="avatar-frame">
              <img src={hero.avatar} alt={hero.name} />
              <svg className="avatar-metalwork" viewBox="0 0 152 152" aria-hidden="true" focusable="false">
                <path className="avatar-edge" d="M76 2 150 76 76 150 2 76Z" />
                <path className="avatar-inner-edge" d="M76 7 145 76 76 145 7 76Z" />
                <path className="avatar-corners" d="m64 14 12-12 12 12M138 64l12 12-12 12M88 138l-12 12-12-12M14 88 2 76l12-12" />
                <path className="avatar-edge-light" pathLength="100" d="M76 2 150 76 76 150 2 76Z" />
                <path className="avatar-glint avatar-glint-top" d="M76 1v12m-4-6h8" />
                <path className="avatar-glint avatar-glint-side" d="M142 71v10m-4-5h8" />
              </svg>
            </span>
          </button>
        );
      })}
      <button
        className="character-locked" type="button"
        title="Anh hùng bí ẩn — Mở khóa tại Chương IV"
        onClick={() => {
          sfx.error();
          pushToast('Nhân vật thứ 5 sẽ mở khóa sau khi chinh phục Tàng Ty Viện!', 'warn');
        }}
      >
        <img src="/assets/characters_maps/avatar_hero_locked.png" alt="Nhân vật chưa mở khóa" />
      </button>
    </div>
  );
}
