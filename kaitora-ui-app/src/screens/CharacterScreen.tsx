import React, { useState } from 'react';
import { useGame } from '../state/gameStore';
import { InventoryItem } from '../data/gameData';
import { ScreenHeader } from '../components/ScreenHeader';
import { GameButton } from '../components/GameButton';
import { ItemTooltip } from '../components/ItemTooltip';
import { AmbientParticles } from '../components/AmbientParticles';
import { sfx } from '../audio/sfx';

const EQUIP_SLOTS_POS = [
  { x: 966, y: 184, label: 'Quan Miện' },
  { x: 1068, y: 332, label: 'Hộ Phù' },
  { x: 1126, y: 484, label: 'Vũ Khí' },
  { x: 1146, y: 636, label: 'Thánh Vật' },
  { x: 1126, y: 786, label: 'Túi Linh Vật' },
];

const HERO_AVATAR_LAYOUT = [
  { x: 98, y: 184 },
  { x: 204, y: 316 },
  { x: 114, y: 412 },
  { x: 204, y: 508 },
];

export const CharacterScreen: React.FC = () => {
  const {
    heroes,
    selectedHero,
    selectedHeroId,
    setSelectedHeroId,
    inventory,
    levelUpSelectedHero,
    setSelectedEnhanceItemId,
    navigate,
    pushToast,
  } = useGame();

  const [hoveredItem, setHoveredItem] = useState<InventoryItem | null>(null);
  const [tipPos, setTipPos] = useState<{ x: number; y: number } | null>(null);
  const [levelFlash, setLevelFlash] = useState(false);

  const handleUpgrade = () => {
    const ok = levelUpSelectedHero();
    if (ok) {
      setLevelFlash(true);
      window.setTimeout(() => setLevelFlash(false), 680);
    }
  };

  const s = selectedHero.stats;
  const statRows = [
    { label: 'SỨC MẠNH', base: s.str, bonus: s.strBonus, total: s.str + s.strBonus },
    { label: 'THỂ CHẤT', base: s.vit, bonus: s.vitBonus, total: s.vit + s.vitBonus },
    { label: 'TRÍ TUỆ', base: s.int, bonus: s.intBonus, total: s.int + s.intBonus },
    { label: 'PHÒNG THỦ', base: s.def, bonus: s.defBonus, total: s.def + s.defBonus },
  ];

  return (
    <div className="screen-root">
      <img className="screen-bg" src="/assets/characters_maps/bg_washi_character.png" alt="Character Washi" />
      <AmbientParticles mode="gold" count={24} />

      <ScreenHeader
        title="NHÂN VẬT"
        helpTitle="HƯỚNG DẪN · QUẢN LÝ NHÂN VẬT"
        helpBody="Chọn anh hùng ở cột trái, rê chuột vào 5 ô trang bị để xem chỉ số chi tiết hoặc nhấn trực tiếp vào trang bị để chuyển sang màn Cường Hóa. Nhấn NÂNG CẤP để tăng cấp (tốn 4.500 Vàng) và nhận +1 Điểm Kỹ Năng."
      />

      {/* Left Staggered Diamond Hero Selector */}
      {heroes.map((hero, idx) => {
        const pos = HERO_AVATAR_LAYOUT[idx];
        const active = hero.id === selectedHeroId;
        const size = active ? 228 : 176;
        return (
          <button
            key={hero.id}
            type="button"
            title={`${hero.name} (Lv.${hero.level}) — ${hero.titleRole}`}
            onClick={() => {
              sfx.click();
              setSelectedHeroId(hero.id);
            }}
            style={{
              position: 'absolute',
              left: pos.x - size / 2 + 54,
              top: pos.y - size / 2 + 54,
              width: size,
              height: size,
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              zIndex: active ? 26 : 20,
              filter: active
                ? 'drop-shadow(0 0 22px rgba(246, 206, 108, 0.95))'
                : 'brightness(0.76) saturate(0.85)',
              transition: 'all 190ms var(--k-ease)',
            }}
          >
            <img src={hero.avatar} alt={hero.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </button>
        );
      })}

      {/* 5th Locked Diamond Hero Slot */}
      <button
        type="button"
        title="Anh hùng bí ẩn — Mở khóa tại Chương IV"
        onClick={() => {
          sfx.error();
          pushToast('Nhân vật thứ 5 sẽ mở khóa sau khi chinh phục Tàng Ty Viện!', 'warn');
        }}
        style={{
          position: 'absolute',
          left: 114 - 88 + 54,
          top: 604 - 88 + 54,
          width: 176,
          height: 176,
          background: 'transparent',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
          zIndex: 18,
          opacity: 0.9,
        }}
      >
        <img
          src="/assets/characters_maps/avatar_hero_locked.png"
          alt="Locked Hero"
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      </button>

      {/* Golden Rotating Dragon Halo Behind Hero */}
      <img
        src="/assets/characters_maps/char_dragon_halo_emblem.png"
        alt=""
        className="anim-spin-slow"
        style={{
          position: 'absolute',
          left: 360,
          top: 256,
          width: 416,
          height: 416,
          zIndex: 12,
          opacity: 0.88,
          pointerEvents: 'none',
        }}
      />

      {/* Level-Up Aura Flash */}
      {levelFlash && (
        <div
          style={{
            position: 'absolute',
            left: 340,
            top: 180,
            width: 560,
            height: 760,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(255, 234, 152, 0.78), rgba(242, 168, 62, 0.28) 55%, transparent 75%)',
            zIndex: 25,
            pointerEvents: 'none',
            animation: 'enhanceBurst 680ms ease-out forwards',
          }}
        />
      )}

      {/* Center Hero Full Render */}
      <div
        key={selectedHero.id}
        className="anim-breath"
        style={{
          position: 'absolute',
          left: 196,
          bottom: -24,
          width: 780,
          height: 980,
          zIndex: 18,
          pointerEvents: 'none',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
      >
        <img
          src={selectedHero.portrait}
          alt={selectedHero.name}
          style={{
            maxWidth: '100%',
            maxHeight: '100%',
            objectFit: 'contain',
            transform: `translateY(${selectedHero.portraitOffsetY || 0}px) scale(${selectedHero.portraitScale || 1})`,
            filter: 'drop-shadow(0 18px 28px rgba(45, 28, 16, 0.35))',
          }}
        />
      </div>

      {/* Curved 5 Equipment Slots Column */}
      {EQUIP_SLOTS_POS.map((pos, idx) => {
        const itemId = selectedHero.equippedItemIds[idx];
        const item = itemId ? inventory.find((i) => i.id === itemId) || null : null;
        return (
          <button
            key={pos.label}
            type="button"
            onMouseEnter={(e) => {
              sfx.hover();
              if (item) {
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
                navigate('enhance', false);
              } else {
                sfx.click();
                navigate('enhance', false);
              }
            }}
            style={{
              position: 'absolute',
              left: pos.x - 62,
              top: pos.y - 62,
              width: 124,
              height: 124,
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              zIndex: 24,
              transition: 'transform 140ms var(--k-ease)',
            }}
          >
            <img
              src="/assets/hud/equip_slot_circle.png"
              alt=""
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }}
            />
            {item ? (
              <>
                <img
                  src={item.icon}
                  alt={item.name}
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    maxWidth: 74,
                    maxHeight: 74,
                    objectFit: 'contain',
                    filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.45))',
                  }}
                />
                <span
                  style={{
                    position: 'absolute',
                    right: 12,
                    bottom: 12,
                    zIndex: 3,
                    background: 'rgba(54, 30, 16, 0.9)',
                    border: '1px solid #F3D388',
                    color: '#FFF4D2',
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '1px 5px',
                    borderRadius: 3,
                  }}
                >
                  +{item.level}
                </span>
              </>
            ) : (
              <img
                src="/assets/icons/icon_pouch_placeholder.png"
                alt="Empty Slot"
                style={{
                  position: 'relative',
                  zIndex: 2,
                  width: 58,
                  height: 58,
                  opacity: 0.45,
                  mixBlendMode: 'multiply',
                }}
              />
            )}
          </button>
        );
      })}

      {/* Right Column — Hero Identity, Stats, Skills & Upgrade CTA */}
      <div
        style={{
          position: 'absolute',
          left: 1326,
          top: 194,
          width: 496,
          zIndex: 24,
          color: '#3D2618',
        }}
      >
        {/* Hero Calligraphic Name & Level */}
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <div
            style={{
              fontFamily: 'var(--k-font-calligraphy)',
              fontSize: 82,
              fontWeight: 700,
              lineHeight: 0.95,
              background: 'linear-gradient(90deg, #273D88 0%, #3E728E 55%, #5E9C7E 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 2px 3px rgba(61, 38, 24, 0.16))',
            }}
          >
            {selectedHero.name}
          </div>
          <div style={{ fontFamily: 'var(--k-font-body)', fontSize: 32, fontWeight: 600, color: '#4A3222' }}>
            lv.{selectedHero.level}
          </div>
        </div>

        {/* Gradient Signature Rule */}
        <div
          style={{
            height: 6,
            marginTop: 8,
            marginBottom: 10,
            background: 'linear-gradient(90deg, #C76F8D 0%, #7388B5 38%, #3B2417 58%, #3B2417 100%)',
          }}
        />
        <div style={{ fontSize: 23, fontWeight: 600, color: '#5A3F2B', marginBottom: 38 }}>
          {selectedHero.subtitle} <span style={{ fontSize: 16, color: '#8A6D53', marginLeft: 8 }}>· {selectedHero.titleRole}</span>
        </div>

        {/* 4 Core Stats */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginBottom: 42 }}>
          {statRows.map((row) => (
            <div
              key={row.label}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 68px 74px 72px',
                alignItems: 'center',
                fontSize: 23,
                fontWeight: 600,
              }}
            >
              <span style={{ letterSpacing: 1, color: '#4A3121' }}>{row.label}</span>
              <span style={{ textAlign: 'right', color: '#8A6E4E', fontFamily: 'var(--k-font-num)' }}>{row.base}</span>
              <span style={{ textAlign: 'right', color: '#347B50', fontFamily: 'var(--k-font-num)' }}>+{row.bonus}</span>
              <span style={{ textAlign: 'right', color: '#8A6338', fontWeight: 700, fontFamily: 'var(--k-font-num)' }}>
                {row.total}
              </span>
            </div>
          ))}
        </div>

        {/* Skills Strip */}
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: 1.5, color: '#4A3121', marginBottom: 8 }}>
          KỸ NĂNG
        </div>
        <div style={{ height: 2, background: '#5E422C', marginBottom: 18 }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 46 }}>
          {selectedHero.skillGlyphs.map((glyph, idx) => (
            <button
              key={idx}
              type="button"
              title="Mở Cây Kỹ Năng"
              onClick={() => {
                sfx.click();
                navigate('skilltree', false);
              }}
              style={{
                width: 78,
                height: 78,
                border: '1px solid rgba(112, 80, 44, 0.25)',
                borderRadius: 10,
                background: 'rgba(138, 102, 58, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'transform 140ms ease, background 140ms ease',
              }}
            >
              <img
                src={glyph}
                alt="Skill"
                style={{
                  maxWidth: 62,
                  maxHeight: 62,
                  filter: 'sepia(1) hue-rotate(8deg) saturate(1.4) brightness(0.62)',
                }}
              />
            </button>
          ))}
        </div>

        {/* Primary Upgrade CTA */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <GameButton variant="cta_primary" width={462} height={112} fontSize={36} onClick={handleUpgrade}>
            NÂNG CẤP
          </GameButton>
          <div style={{ fontSize: 15, color: '#6E523C', fontWeight: 600 }}>
            Chi phí: 4.500 Vàng · Nhận ngay +1 Điểm Kỹ Năng
          </div>
        </div>
      </div>

      {/* Bottom Left Skill Branch Shortcut */}
      <button
        type="button"
        onClick={() => {
          sfx.click();
          navigate('skilltree', false);
        }}
        style={{
          position: 'absolute',
          left: 44,
          bottom: 36,
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          zIndex: 25,
          color: '#3D2618',
          fontFamily: 'var(--k-font-display)',
          fontSize: 21,
          fontWeight: 700,
          letterSpacing: 1.5,
        }}
      >
        <img src="/assets/icons/icon_skill_branch.png" alt="" style={{ width: 34, height: 34 }} />
        <span>NHÁNH KỸ NĂNG</span>
      </button>

      {/* Bottom Hub Action Shortcuts (organic navigation across game screens) */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 28,
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 14,
          zIndex: 25,
        }}
      >
        <GameButton variant="dark_secondary" width={196} height={52} fontSize={18} onClick={() => navigate('enhance')}>
          CƯỜNG HÓA
        </GameButton>
        <GameButton variant="dark_secondary" width={196} height={52} fontSize={18} onClick={() => navigate('creator')}>
          TÙY CHỈNH
        </GameButton>
        <GameButton variant="menu_teal" width={206} height={52} fontSize={18} onClick={() => navigate('mapselect')}>
          CHỌN BẢN ĐỒ
        </GameButton>
        <GameButton variant="menu_active" width={206} height={52} fontSize={18} onClick={() => navigate('combat', true)}>
          VÀO TRẬN
        </GameButton>
      </div>

      <ItemTooltip
        item={hoveredItem}
        pos={tipPos}
        hint="Nhấn để chuyển sang Cường Hóa trang bị này"
      />
    </div>
  );
};
