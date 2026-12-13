import React from 'react';
import { InventoryItem } from '../data/gameData';

interface ItemTooltipProps {
  item: InventoryItem | null;
  pos: { x: number; y: number } | null;
  hint?: string;
}

// The tooltip lives inside the scaled game stage. Anchor it to the slot in stage units.
export function itemTooltipPosition(slot: HTMLElement) {
  const screen = slot.closest<HTMLElement>('.screen-root')!;
  const stage = screen.getBoundingClientRect();
  const rect = slot.getBoundingClientRect();
  const scale = screen.offsetWidth / stage.width;
  const right = (rect.right - stage.left) * scale + 12;
  const left = (rect.left - stage.left) * scale - 12 - 340;
  return {
    x: right + 340 + 16 <= screen.offsetWidth ? right : left,
    y: Math.max(16, Math.min((rect.top - stage.top) * scale, screen.offsetHeight - 370)),
  };
}

const RARITY_LABELS: Record<InventoryItem['rarity'], { text: string; color: string }> = {
  epic: { text: 'SỬ THI', color: '#E384A2' },
  rare: { text: 'HIẾM', color: '#7CC6DF' },
  jade: { text: 'LINH NGỌC', color: '#72D4A6' },
};

export const ItemTooltip: React.FC<ItemTooltipProps> = ({ item, pos, hint }) => {
  if (!item || !pos) return null;
  const r = RARITY_LABELS[item.rarity];

  return (
    <div className="item-tooltip" style={{ left: pos.x, top: pos.y }}>
      <div className="item-tooltip-head">
        <div className="item-tooltip-thumb">
          <img src={item.icon} alt={item.name} />
        </div>
        <div>
          <div className="item-tooltip-name">
            +{item.level} {item.name}
          </div>
          <div className="item-tooltip-type">
            {item.typeLabel} · <span style={{ color: r.color, fontWeight: 700 }}>{r.text}</span>
          </div>
        </div>
      </div>

      <div className="item-tooltip-stats">
        <span style={{ color: '#D9C6A3' }}>Tấn công</span>
        <strong style={{ color: '#FFF8E6' }}>{item.attack}</strong>
        <span style={{ color: '#D9C6A3' }}>Chí mạng</span>
        <strong style={{ color: '#FFF8E6' }}>{item.critRate}%</strong>
        <span style={{ color: '#D9C6A3' }}>Tốc đánh</span>
        <strong style={{ color: '#FFF8E6' }}>{item.attackSpeed}</strong>
      </div>

      <div className="item-tooltip-bonus">✦ {item.bonusStat}</div>
      <div className="item-tooltip-lore">{item.lore}</div>
      {hint && (
        <div style={{ marginTop: 8, fontSize: 12, color: '#F5D993', letterSpacing: 0.5 }}>{hint}</div>
      )}
    </div>
  );
};
