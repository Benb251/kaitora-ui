import React, { useState } from 'react';
import { useGame } from '../state/gameStore';
import { ItemCategory, InventoryItem } from '../data/gameData';
import { ScreenHeader } from '../components/ScreenHeader';
import { GameButton } from '../components/GameButton';
import { ItemTooltip } from '../components/ItemTooltip';
import { AmbientParticles } from '../components/AmbientParticles';
import { sfx } from '../audio/sfx';

type TabFilter = 'all' | ItemCategory;

const TABS: { id: TabFilter; label: string }[] = [
  { id: 'all', label: 'TẤT CẢ' },
  { id: 'weapon', label: 'TRANG BỊ' },
  { id: 'accessory', label: 'TRANG SỨC' },
  { id: 'other', label: 'KHÁC' },
];

const RARITY_SLOT_IMG: Record<InventoryItem['rarity'], string> = {
  epic: '/assets/frames_buttons/slot_inv_rarity_epic.png',
  rare: '/assets/frames_buttons/slot_inv_rarity_rare.png',
  jade: '/assets/frames_buttons/slot_inv_rarity_jade.png',
};

export const EnhancementScreen: React.FC = () => {
  const { inventory, selectedEnhanceItemId, setSelectedEnhanceItemId, enhanceSelectedItem, crystal } = useGame();
  const [tab, setTab] = useState<TabFilter>('all');
  const [sortDesc, setSortDesc] = useState(true);
  const [useLeftEgg, setUseLeftEgg] = useState(true);
  const [useRightCatalyst, setUseRightCatalyst] = useState(false);
  const [forgeFlash, setForgeFlash] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<InventoryItem | null>(null);
  const [tipPos, setTipPos] = useState<{ x: number; y: number } | null>(null);

  const selectedItem = inventory.find((i) => i.id === selectedEnhanceItemId) || inventory[0];
  const filtered = inventory
    .filter((i) => (tab === 'all' ? true : i.category === tab))
    .sort((a, b) => (sortDesc ? b.level - a.level : a.level - b.level));

  const cost = Math.max(4000, selectedItem.enhanceCost + (selectedItem.level - 5) * 1200);
  const bonusAtk = useRightCatalyst ? 6 : 4;
  const bonusSpd = useRightCatalyst ? 7 : 5;
  const isMax = selectedItem.level >= selectedItem.maxLevel;
  const canAfford = crystal >= cost && !isMax;

  const handleForge = () => {
    const res = enhanceSelectedItem(useRightCatalyst);
    if (res.ok) {
      setForgeFlash(true);
      window.setTimeout(() => setForgeFlash(false), 720);
    }
  };

  // Build 24 grid cells (4x6 matching ui ux 3.png)
  const TOTAL_CELLS = 24;
  const UNLOCKED_CELLS = 10;

  return (
    <div className="screen-root">
      <img className="screen-bg" src="/assets/characters_maps/bg_washi_enhance.png" alt="Enhancement Washi" />
      <AmbientParticles mode="gold" count={28} />

      <ScreenHeader
        title="CƯỜNG HÓA"
        helpTitle="HƯỚNG DẪN · CƯỜNG HÓA TRANG BỊ"
        helpBody="Chọn trang bị từ túi đồ bên phải để đặt vào trung tâm Lò Rèn. Nhấn hai ô nguyên liệu tròn hai bên để gắn/tháo xúc tác tăng chỉ số cộng thêm (+6 Tấn công thay vì +4). Nhấn CƯỜNG HÓA để tiêu hao Pha Lê và nâng cấp chỉ số thật."
      />

      {/* Left Altar Zone */}
      <div
        style={{
          position: 'absolute',
          left: 164,
          top: 90,
          width: 980,
          height: 920,
          zIndex: 20,
        }}
      >
        {/* Subtle rotating sacred geometry rings behind diamond */}
        <img
          src="/assets/hud/skilltree_mandala_rings.png"
          alt=""
          className="anim-spin-slow"
          style={{
            position: 'absolute',
            left: '50%',
            top: 230,
            width: 560,
            height: 560,
            marginLeft: -280,
            marginTop: -280,
            opacity: 0.34,
            pointerEvents: 'none',
          }}
        />

        {/* Forge Success Burst */}
        {forgeFlash && (
          <div
            style={{
              position: 'absolute',
              left: '50%',
              top: 230,
              width: 460,
              height: 460,
              marginLeft: -230,
              marginTop: -230,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(255, 248, 210, 0.95), rgba(246, 178, 72, 0.55) 45%, transparent 72%)',
              zIndex: 35,
              pointerEvents: 'none',
              animation: 'enhanceBurst 720ms ease-out forwards',
            }}
          />
        )}

        {/* Left Material Slot (Dragon Egg) */}
        <button
          type="button"
          title="Xúc tác chính: Trứng Rồng Kim Quang (+20% tỉ lệ)"
          onClick={() => {
            sfx.click();
            setUseLeftEgg((v) => !v);
          }}
          style={{
            position: 'absolute',
            left: 170,
            top: 158,
            width: 154,
            height: 154,
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            zIndex: 24,
          }}
        >
          <img
            src={useLeftEgg ? '/assets/hud/enhance_material_slot.png' : '/assets/hud/enhance_material_slot_plus.png'}
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          />
          {useLeftEgg && (
            <img
              src="/assets/icons/item_dragon_egg.png"
              alt="Dragon Egg"
              style={{
                position: 'relative',
                zIndex: 2,
                width: 78,
                height: 92,
                objectFit: 'contain',
                filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.4))',
              }}
            />
          )}
        </button>

        {/* Center Main Weapon Diamond */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 64,
            transform: 'translateX(-50%)',
            width: 334,
            height: 334,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 26,
            filter: forgeFlash ? 'brightness(1.45) drop-shadow(0 0 36px #FFE599)' : 'drop-shadow(0 12px 24px rgba(84, 48, 16, 0.32))',
            transition: 'filter 200ms ease',
          }}
        >
          <img
            src="/assets/hud/enhance_diamond_frame.png"
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
          />
          <img
            src={selectedItem.icon}
            alt={selectedItem.name}
            className="anim-float"
            style={{
              position: 'relative',
              zIndex: 2,
              maxWidth: 190,
              maxHeight: 240,
              objectFit: 'contain',
              filter: 'drop-shadow(0 8px 18px rgba(0, 0, 0, 0.45))',
            }}
          />
        </div>

        {/* Right Material Slot (+ Catalyst) */}
        <button
          type="button"
          title="Nhấn để gắn/tháo Cuộn Phong Ấn Cổ (tăng thưởng chỉ số khi cường hóa)"
          onClick={() => {
            sfx.click();
            setUseRightCatalyst((v) => !v);
          }}
          style={{
            position: 'absolute',
            right: 170,
            top: 158,
            width: 154,
            height: 154,
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            zIndex: 24,
          }}
        >
          <img
            src={useRightCatalyst ? '/assets/hud/enhance_material_slot.png' : '/assets/hud/enhance_material_slot_plus.png'}
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          />
          {useRightCatalyst && (
            <img
              src="/assets/icons/item_bound_scroll.png"
              alt="Catalyst"
              style={{
                position: 'relative',
                zIndex: 2,
                width: 86,
                height: 68,
                objectFit: 'contain',
                filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.45))',
              }}
            />
          )}
        </button>

        {/* Item Name Banner */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 394,
            transform: 'translateX(-50%)',
            width: 420,
            height: 70,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 27,
          }}
        >
          <img
            src="/assets/frames_buttons/banner_item_name.png"
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
          />
          <span
            style={{
              position: 'relative',
              zIndex: 2,
              fontFamily: 'var(--k-font-display)',
              fontSize: 24,
              fontWeight: 700,
              letterSpacing: 1.5,
              color: '#FFF6DD',
              textShadow: '0 2px 5px rgba(34, 15, 6, 0.85)',
              textTransform: 'uppercase',
            }}
          >
            +{selectedItem.level} {selectedItem.name}
          </span>
        </div>

        {/* +8 >> +9 Preview */}
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: 492,
            transform: 'translateX(-50%)',
            width: 520,
            textAlign: 'center',
            color: '#3D2618',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 56 }}>
            <span style={{ fontFamily: 'var(--k-font-num)', fontSize: 56, fontWeight: 700, color: '#5A3A22' }}>
              +{selectedItem.level}
            </span>
            <img src="/assets/hud/enhance_arrow_upgrade.png" alt=">>" style={{ width: 64, height: 64, objectFit: 'contain' }} />
            <span style={{ fontFamily: 'var(--k-font-num)', fontSize: 56, fontWeight: 700, color: isMax ? '#9E7438' : '#347B50' }}>
              {isMax ? 'MAX' : `+${selectedItem.level + 1}`}
            </span>
          </div>

          <div
            style={{
              height: 2,
              margin: '8px 0 24px',
              background: 'linear-gradient(90deg, transparent, #C47644 20%, #C47644 80%, transparent)',
            }}
          />

          {/* Stat Diff Table */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: '0 32px' }}>
            {[
              { label: 'TẤN CÔNG', cur: `${selectedItem.attack}`, next: `${selectedItem.attack + bonusAtk}` },
              { label: 'CHÍ MẠNG', cur: `${selectedItem.critRate}%`, next: `${selectedItem.critRate + 2}%` },
              { label: 'TỐC ĐÁNH', cur: `${selectedItem.attackSpeed}`, next: `${selectedItem.attackSpeed + bonusSpd}` },
            ].map((row) => (
              <div
                key={row.label}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 78px 46px 78px',
                  alignItems: 'center',
                  fontSize: 22,
                  fontWeight: 700,
                }}
              >
                <span style={{ textAlign: 'left', letterSpacing: 1, color: '#4A3121' }}>{row.label}</span>
                <span style={{ textAlign: 'right', color: '#5C3F28', fontFamily: 'var(--k-font-num)' }}>{row.cur}</span>
                <span style={{ color: '#C84B28', fontSize: 22 }}>›</span>
                <span style={{ textAlign: 'right', color: '#347B50', fontFamily: 'var(--k-font-num)' }}>
                  {isMax ? row.cur : row.next}
                </span>
              </div>
            ))}
          </div>

          {/* Crimson Enhance CTA */}
          <div style={{ marginTop: 42, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <GameButton
              variant="cta_crimson"
              width={486}
              height={118}
              fontSize={29}
              disabled={!canAfford}
              onClick={handleForge}
            >
              <span>{isMax ? 'ĐÃ TỐI ĐA' : 'CƯỜNG HÓA'}</span>
              {!isMax && (
                <>
                  <span style={{ opacity: 0.55, margin: '0 6px' }}>|</span>
                  <img src="/assets/icons/icon_currency_crystal.png" alt="Crystal" style={{ height: 32 }} />
                  <span style={{ fontFamily: 'var(--k-font-num)', fontSize: 27 }}>{cost}</span>
                </>
              )}
            </GameButton>
            <div style={{ fontSize: 14, color: '#6E523C', fontWeight: 600 }}>
              Xúc tác phụ: {useRightCatalyst ? 'Đã gắn (+6 Tấn công / +7 Tốc đánh)' : 'Chưa gắn (nhấn ô + bên phải để gắn)'}
            </div>
          </div>
        </div>
      </div>

      {/* Right Inventory Panel */}
      <div
        style={{
          position: 'absolute',
          right: 46,
          top: 132,
          width: 534,
          height: 906,
          zIndex: 25,
        }}
      >
        <img
          src="/assets/frames_buttons/panel_inventory_shell.png"
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill', pointerEvents: 'none' }}
        />

        {/* 4 Category Tabs */}
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 10,
            right: 10,
            height: 82,
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            zIndex: 3,
          }}
        >
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  sfx.tab();
                  setTab(t.id);
                }}
                style={{
                  border: 'none',
                  cursor: 'pointer',
                  background: active ? 'linear-gradient(180deg, #B56E2C, #8E4F1B)' : 'transparent',
                  borderBottom: active ? '3px solid #F6DC9D' : '3px solid transparent',
                  color: active ? '#FFF8E6' : '#4A3121',
                  fontFamily: 'var(--k-font-display)',
                  fontSize: 18,
                  fontWeight: 700,
                  letterSpacing: 1,
                  transition: 'all 140ms ease',
                }}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* 4x6 Inventory Grid */}
        <div
          style={{
            position: 'absolute',
            top: 102,
            left: 16,
            right: 16,
            bottom: 94,
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gridTemplateRows: 'repeat(6, 1fr)',
            gap: 8,
            zIndex: 3,
          }}
        >
          {Array.from({ length: TOTAL_CELLS }).map((_, idx) => {
            const item = filtered[idx] || null;
            const isLocked = idx >= UNLOCKED_CELLS;
            const isSelected = item && item.id === selectedItem.id;

            return (
              <button
                key={idx}
                type="button"
                disabled={isLocked && !item}
                onMouseEnter={(e) => {
                  if (item) {
                    sfx.hover();
                    setHoveredItem(item);
                    setTipPos({ x: e.clientX, y: e.clientY });
                  }
                }}
                onMouseMove={(e) => {
                  if (item) setTipPos({ x: e.clientX, y: e.clientY });
                }}
                onMouseLeave={() => {
                  setHoveredItem(null);
                  setTipPos(null);
                }}
                onClick={() => {
                  if (item) {
                    sfx.click();
                    setSelectedEnhanceItemId(item.id);
                  }
                }}
                style={{
                  position: 'relative',
                  padding: 0,
                  border: isSelected ? '2.5px solid #FFE79E' : 'none',
                  boxShadow: isSelected ? '0 0 18px rgba(255, 224, 130, 0.92)' : 'none',
                  background: isLocked && !item ? '#6B563B' : 'transparent',
                  cursor: item ? 'pointer' : 'default',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  overflow: 'hidden',
                }}
              >
                {item ? (
                  <>
                    <img
                      src={RARITY_SLOT_IMG[item.rarity]}
                      alt=""
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
                    />
                    <img
                      src={item.icon}
                      alt={item.name}
                      style={{
                        position: 'relative',
                        zIndex: 2,
                        maxWidth: '76%',
                        maxHeight: '76%',
                        objectFit: 'contain',
                        filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.45))',
                      }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        right: 6,
                        bottom: 5,
                        zIndex: 3,
                        fontSize: 13,
                        fontWeight: 700,
                        color: '#FFF6DC',
                        background: 'rgba(34, 18, 10, 0.84)',
                        padding: '1px 5px',
                        borderRadius: 3,
                        border: '1px solid rgba(245, 217, 147, 0.5)',
                      }}
                    >
                      +{item.level}
                    </span>
                  </>
                ) : isLocked ? (
                  <img
                    src="/assets/icons/icon_padlock.png"
                    alt="Locked"
                    style={{ width: 32, height: 46, opacity: 0.48 }}
                  />
                ) : (
                  <img
                    src="/assets/frames_buttons/slot_inv_empty.png"
                    alt=""
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill', opacity: 0.85 }}
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Footer Info Bar */}
        <div
          style={{
            position: 'absolute',
            left: 20,
            right: 20,
            bottom: 18,
            height: 60,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: '#422B1B',
            fontSize: 19,
            fontWeight: 700,
            zIndex: 4,
          }}
        >
          <span>☰ {inventory.length}/100</span>
          <button
            type="button"
            onClick={() => {
              sfx.click();
              setSortDesc((d) => !d);
            }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: '#422B1B',
              fontFamily: 'var(--k-font-display)',
              fontSize: 19,
              fontWeight: 700,
              letterSpacing: 1,
            }}
          >
            SẮP XẾP {sortDesc ? '↓' : '↑'}
          </button>
        </div>
      </div>

      <ItemTooltip item={hoveredItem} pos={tipPos} hint="Nhấn để đưa vào trung tâm Cường Hóa" />
    </div>
  );
};
