import { useEffect, useRef, useState } from 'react';
import { useGame } from '../state/gameStore';
import { forgePlan } from '../data/forgePlan';
import { ScreenHeader } from '../components/ScreenHeader';
import { GameButton } from '../components/GameButton';
import { AmbientParticles } from '../components/AmbientParticles';
import { ForgeInventory } from '../components/ForgeInventory';
import { ForgeAltar } from '../components/ForgeAltar';
import './EnhancementScreen.css';

const stats = [
  { id: 'attack', label: 'Tấn công', mark: 'M5 4l5 1 11 12-3 3L6 9ZM15 21l7-7M20 19l5 5M23 25l3-3' },
  { id: 'critRate', label: 'Chí mạng', mark: 'M15 2l3 9 9 3-9 4-3 9-3-9-9-4 9-3ZM23 4v5m-2.5-2.5h5' },
  { id: 'attackSpeed', label: 'Tốc đánh', mark: 'M3 10h15l-4-5 13 9-13 10 4-6H3M6 14h10' },
] as const;

export function EnhancementScreen() {
  const { inventory, selectedEnhanceItemId, setSelectedEnhanceItemId, enhanceSelectedItem, crystal } = useGame();
  const [light, setLight] = useState(true);
  const [catalyst, setCatalyst] = useState(false);
  const [success, setSuccess] = useState<{ id: string; sequence: number } | null>(null);
  const sequence = useRef(0);
  const item = inventory.find(i => i.id === selectedEnhanceItemId) ?? inventory[0];
  const plan = forgePlan(item, catalyst);
  const max = item.level >= item.maxLevel;
  const remaining = crystal - plan.cost;
  const effect = success?.id === item.id ? success.sequence : undefined;

  useEffect(() => {
    if (!success) return;
    const timeout = window.setTimeout(() => setSuccess(null), 1450);
    return () => window.clearTimeout(timeout);
  }, [success]);

  function forge() {
    if (enhanceSelectedItem(catalyst).ok) setSuccess({ id: item.id, sequence: ++sequence.current });
  }

  return <div className="screen-root enhancement-screen">
    <img className="screen-bg" src="/assets/characters_maps/bg_washi_enhance.png" alt="" />
    <AmbientParticles mode="gold" count={22} />
    <ScreenHeader title="CƯỜNG HÓA" helpTitle="CƯỜNG HÓA TRANG BỊ"
      helpBody="Chọn một món trong túi để xem chỉ số sau khi tăng cấp. Gắn Cuộn Phong Ấn để nhận thêm 2 Tấn công và 2 Tốc đánh mỗi cấp. Trứng Rồng bật hoặc tắt hào quang. Mỗi lần cường hóa tiêu hao lượng Pha Lê ghi trên nút." />
    <ForgeAltar item={item} sequence={effect} light={light} catalyst={catalyst}
      toggleLight={() => setLight(v => !v)} toggleCatalyst={() => setCatalyst(v => !v)} />
    <section className="forge-preview" aria-label="Chỉ số cường hóa">
      <div className="forge-level" aria-live="polite">
        <b>+{item.level}</b>
        {max ? <span>Tối đa</span> : <>
          <svg viewBox="0 0 90 34" aria-label="lên" role="img"><path d="M0 16h57l-9-13 22 14-22 14 9-13H0ZM66 0l24 17-24 17 12-17Z"/></svg>
          <b>+{item.level + 1}</b>
        </>}
      </div>
      <div className="forge-lines" key={item.id}>
        {stats.map(({id, label, mark}) => {
          const unit = id === 'critRate' ? '%' : '';
          return <div className="forge-stat" key={id}>
            <svg viewBox="0 0 30 30" aria-hidden="true"><path d={mark}/></svg>
            <span>{label}</span>
            <b key={effect} className={effect ? 'enhancement-stat-increased' : undefined}>{item[id]}{unit}</b>
            {!max && <>
              <i aria-hidden="true" />
              <strong>{item[id] + plan[id]}{unit}</strong>
              <em key={plan[id]} data-boost={catalyst && id !== 'critRate'}>+{plan[id]}{unit}</em>
            </>}
          </div>;
        })}
      </div>
      <GameButton variant="cta_crimson" className="forge-action" width={536} height={118} fontSize={30}
        disabled={max || remaining < 0} onClick={forge}>
        {max ? 'ĐÃ TỐI ĐA' : <>CƯỜNG HÓA <img src="/assets/icons/icon_currency_crystal.png" alt="Pha Lê"/>
          <b>{plan.cost.toLocaleString('vi-VN')}</b></>}
      </GameButton>
      <p className="forge-balance" role="status" data-short={!max && remaining < 0}>
        {max ? 'Đã đạt cấp cường hóa cao nhất' : <>{remaining < 0 ? 'Còn thiếu' : 'Sau cường hóa còn'} <b>{Math.abs(remaining).toLocaleString('vi-VN')}</b> Pha Lê</>}
      </p>
    </section>
    <ForgeInventory inventory={inventory} selected={item} onSelect={id => {
      if (id !== item.id) { setSuccess(null); setSelectedEnhanceItemId(id); }
    }} />
  </div>;
}
