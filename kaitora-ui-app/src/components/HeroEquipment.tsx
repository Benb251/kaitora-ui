import { useState } from 'react';
import { useGame } from '../state/gameStore';
import { sfx } from '../audio/sfx';
import { ItemTooltip, itemTooltipPosition } from './ItemTooltip';
import './heroEquipment.css';

const EQUIP_SLOTS_POS = [
  { x: 966, y: 184, label: 'Quan Miện' },
  { x: 1068, y: 332, label: 'Hộ Phù' },
  { x: 1126, y: 484, label: 'Vũ Khí' },
  { x: 1146, y: 636, label: 'Thánh Vật' },
  { x: 1126, y: 786, label: 'Túi Linh Vật' },
];

export function HeroEquipment() {
  const { selectedHero, inventory, navigate, setSelectedEnhanceItemId } = useGame();
  const [tip, setTip] = useState<{ index: number; pos: { x: number; y: number } } | null>(null);
  const gear = selectedHero.equippedItemIds.map(id => inventory.find(item => item.id === id));
  const showTip = (index: number, slot: HTMLButtonElement) => {
    setTip(gear[index] ? { index, pos: itemTooltipPosition(slot) } : null);
  };

  return (
    <>
      <div className="hero-equipment" role="group" aria-label="Trang bị">
        <svg className="equipment-thread" viewBox="0 0 240 610" aria-hidden="true">
          <path d="M8 4 Q70 75 110 152 Q149 227 168 304 Q188 382 188 456 Q188 531 168 606" />
          <path className="equipment-knots" d="M65 68l6 9-1 10-7-7z M143 218l6 9-2 10-6-8z M179 368l5 9-4 10-5-9z M184 518l4 10-6 9-4-10z" />
        </svg>
        {EQUIP_SLOTS_POS.map(({ x, y, label }, index) => {
          const item = gear[index];
          return (
            <button
              key={label}
              className="character-equipment"
              type="button"
              aria-label={item ? label + ' · ' + item.name + ' +' + item.level : label + ' · Trống'}
              disabled={!item}
              title={!item ? label + ' · Trống' : undefined}
              data-rarity={item?.rarity}
              data-item={item?.id}
              style={{ left: x - 62, top: y - 62 }}
              onMouseEnter={event => {
                if (!item) return;
                sfx.hover();
                showTip(index, event.currentTarget);
              }}
              onMouseLeave={() => setTip(null)}
              onFocus={event => showTip(index, event.currentTarget)}
              onBlur={() => setTip(null)}
              onClick={() => {
                if (!item) return;
                sfx.click();
                setSelectedEnhanceItemId(item.id);
                navigate('enhance', false);
              }}
            >
              <span className="equipment-bezel" aria-hidden="true">
                <span className="equipment-face">
                  <img className="equipment-icon" src={item?.icon ?? '/assets/icons/icon_pouch_placeholder.png'} alt="" />
                </span>
                {item && <span className="equipment-flare" />}
                {item && <span className="equipment-rank">+{item.level}</span>}
              </span>
            </button>
          );
        })}
      </div>
      <ItemTooltip item={tip ? gear[tip.index] ?? null : null} pos={tip?.pos ?? null}
        hint="Nhấn để chuyển sang Cường Hóa trang bị này" />
    </>
  );
}
