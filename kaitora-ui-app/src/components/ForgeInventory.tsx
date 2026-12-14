import { useEffect, useMemo, useState } from 'react';
import type { InventoryItem, ItemCategory } from '../data/gameData';
import { ItemTooltip, itemTooltipPosition } from './ItemTooltip';
import { sfx } from '../audio/sfx';
import './forgeInventory.css';

const tabs: { id: 'all' | ItemCategory; label: string }[] = [
  { id: 'all', label: 'TẤT CẢ' }, { id: 'weapon', label: 'TRANG BỊ' },
  { id: 'accessory', label: 'TRANG SỨC' }, { id: 'other', label: 'KHÁC' },
];

export function ForgeInventory({ inventory, selected, onSelect }: {
  inventory: InventoryItem[]; selected: InventoryItem; onSelect: (id: string) => void;
}) {
  const [tab, setTab] = useState<'all' | ItemCategory>('all');
  const [descending, setDescending] = useState(true);
  const [tip, setTip] = useState<{ item: InventoryItem; pos: { x: number; y: number } } | null>(null);
  const items = useMemo(() => inventory.filter(i => tab === 'all' || i.category === tab)
    .sort((a, b) => descending ? b.level - a.level : a.level - b.level), [inventory, tab, descending]);
  useEffect(() => {
    if (items.length && !items.some(i => i.id === selected.id)) onSelect(items[0].id);
  }, [items, selected.id, onSelect]);
  const showTip = (item: InventoryItem, element: HTMLButtonElement) =>
    setTip({ item, pos: itemTooltipPosition(element) });

  return <>
    <section className="forge-bag" aria-label="Túi đồ cường hóa">
      <div className="forge-bag-tabs" role="group" aria-label="Lọc vật phẩm">
        {tabs.map(t => <button type="button" key={t.id} aria-pressed={tab === t.id}
          onClick={() => { sfx.tab(); setTab(t.id); setTip(null); }}>{t.label}</button>)}
      </div>
      <div className="forge-bag-grid" aria-label="Các ô vật phẩm">
        {Array.from({ length: 24 }, (_, index) => {
          const item = index < 10 ? items[index] : undefined;
          const active = item?.id === selected.id;
          return <button type="button" key={item?.id ?? index} data-item={item?.id}
            className={`forge-bag-slot${active ? ' is-selected' : ''}${!item && index >= 10 ? ' is-locked' : ''}`}
            disabled={!item} aria-pressed={item ? active : undefined}
            aria-label={item ? `${item.name}, cấp +${item.level}` : index >= 10 ? 'Ô chưa mở khóa' : 'Ô trống'}
            onMouseEnter={e => { if (item) { sfx.hover(); showTip(item, e.currentTarget); } }}
            onMouseLeave={() => setTip(null)} onFocus={e => item && showTip(item, e.currentTarget)}
            onBlur={() => setTip(null)} onKeyDown={e => { if (e.key === 'Escape') setTip(null); }}
            onClick={() => { if (item) { sfx.click(); onSelect(item.id); setTip(null); } }}>
            {item ? <>
              <img className="forge-bag-rarity" src={`/assets/frames_buttons/slot_inv_rarity_${item.rarity}.png`} alt="" />
              <img className={`forge-bag-icon${['mikaela_blade', 'spirit_staff'].includes(item.id) ? ' is-tall' : ''}`} src={item.icon} alt="" />
              <span className="forge-bag-level">+{item.level}</span>
              {active && <i className="forge-bag-jade" aria-hidden="true" />}
            </> : <img className={index >= 10 ? 'forge-bag-lock' : 'forge-bag-empty'} src={index >= 10 ? '/assets/icons/icon_padlock.png' : '/assets/frames_buttons/slot_inv_empty.png'} alt="" />}
          </button>;
        })}
      </div>
      <footer className="forge-bag-footer">
        <span aria-live="polite">{items.length ? <><b>{inventory.length}</b> / 100 <small>{tab === 'all' ? 'vật phẩm' : '· ' + items.length + ' phù hợp'}</small></> : 'Chưa có vật phẩm'}</span>
        <button type="button" aria-label={`Sắp xếp cấp ${descending ? 'tăng' : 'giảm'} dần`} onClick={() => { sfx.click(); setDescending(v => !v); setTip(null); }}>CẤP ĐỘ <span aria-hidden="true">{descending ? '↓' : '↑'}</span></button>
      </footer>
    </section>
    <ItemTooltip item={inventory.find(i => i.id === tip?.item.id) ?? null} pos={tip?.pos ?? null} hint="Chọn để đưa vào lò rèn · Esc để đóng" />
  </>;
}
