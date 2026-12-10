import React, { useEffect, useState } from 'react';
import { FactionId, InventoryItem, REALMS } from '../../data/gameData';
import { useGame } from '../../state/gameStore';
import { GameButton } from '../GameButton';
import { ItemTooltip } from '../ItemTooltip';
import { AmbientParticles } from '../AmbientParticles';
import { sfx } from '../../audio/sfx';

interface BattleResultOverlayProps {
  outcome: 'victory' | 'defeat';
  initialFaction: FactionId;
  stats: {
    durationSec: number;
    totalDamage: number;
    maxCombo: number;
  };
  onReplay: () => void;
}

const FACTION_THEMES: Record<
  FactionId,
  {
    victoryGlow: string;
    defeatGlow: string;
    label: string;
    rankTint: string;
  }
> = {
  dragon: {
    victoryGlow: 'radial-gradient(circle at 50% 42%, rgba(255, 198, 72, 0.52), rgba(164, 58, 22, 0.25) 42%, rgba(16, 10, 12, 0.88) 78%)',
    defeatGlow: 'radial-gradient(circle at 50% 42%, rgba(72, 198, 232, 0.44), rgba(24, 58, 92, 0.35) 45%, rgba(10, 14, 22, 0.9) 78%)',
    label: 'Phe Rồng (Vô Danh Cựu Cung)',
    rankTint: '#FFE084',
  },
  deer: {
    victoryGlow: 'radial-gradient(circle at 50% 42%, rgba(76, 228, 212, 0.48), rgba(212, 168, 62, 0.26) 44%, rgba(12, 22, 20, 0.88) 78%)',
    defeatGlow: 'radial-gradient(circle at 50% 42%, rgba(140, 216, 245, 0.42), rgba(44, 62, 86, 0.36) 44%, rgba(12, 16, 24, 0.9) 78%)',
    label: 'Phe Hươu (Vực Vô Diện)',
    rankTint: '#80F2D8',
  },
  spider: {
    victoryGlow: 'radial-gradient(circle at 50% 42%, rgba(236, 72, 152, 0.5), rgba(128, 36, 118, 0.28) 44%, rgba(22, 10, 18, 0.88) 78%)',
    defeatGlow: 'radial-gradient(circle at 50% 42%, rgba(235, 92, 54, 0.46), rgba(92, 26, 26, 0.34) 44%, rgba(20, 10, 12, 0.9) 78%)',
    label: 'Phe Nhện (Tàng Ty Viện)',
    rankTint: '#FF98CC',
  },
};

export const BattleResultOverlay: React.FC<BattleResultOverlayProps> = ({
  outcome,
  initialFaction,
  stats,
  onReplay,
}) => {
  const { inventory, selectedHero, navigate } = useGame();
  const [previewFaction, setPreviewFaction] = useState<FactionId>(initialFaction);
  const [showLootPanel, setShowLootPanel] = useState(false);
  const [hoveredItem, setHoveredItem] = useState<InventoryItem | null>(null);
  const [tipPos, setTipPos] = useState<{ x: number; y: number } | null>(null);

  const realm = REALMS.find((r) => r.id === previewFaction) || REALMS[1];
  const theme = FACTION_THEMES[previewFaction];
  const isVictory = outcome === 'victory';

  useEffect(() => {
    if (isVictory) sfx.victory();
    else sfx.defeat();
    const t = window.setTimeout(() => setShowLootPanel(true), 780);
    return () => clearTimeout(t);
  }, [isVictory]);

  const lootDrops = [inventory[2], inventory[0], inventory[4]].filter(Boolean);
  const fmtTime = `${String(Math.floor(stats.durationSec / 60)).padStart(2, '0')}:${String(stats.durationSec % 60).padStart(2, '0')}`;
  const rank = isVictory ? (stats.maxCombo >= 8 ? 'S' : 'A') : 'C';

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 82,
        background: isVictory ? theme.victoryGlow : theme.defeatGlow,
        backdropFilter: 'blur(3px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        animation: 'screenFadeIn 300ms ease forwards',
      }}
    >
      <AmbientParticles mode={isVictory ? 'embers' : 'gold'} count={isVictory ? 46 : 18} />

      {/* Faction Preview Switcher Top-Center (easy review of all 3 faction crests) */}
      <div
        style={{
          position: 'absolute',
          top: 42,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 10,
          zIndex: 10,
        }}
      >
        {(['dragon', 'deer', 'spider'] as FactionId[]).map((fid) => (
          <button
            key={fid}
            type="button"
            onClick={() => {
              sfx.tab();
              setPreviewFaction(fid);
            }}
            style={{
              padding: '6px 16px',
              background: previewFaction === fid ? 'rgba(186, 98, 36, 0.92)' : 'rgba(26, 18, 14, 0.78)',
              border: previewFaction === fid ? '1.5px solid #FFE296' : '1px solid rgba(212, 174, 102, 0.45)',
              color: '#FFF6DE',
              fontFamily: 'var(--k-font-display)',
              fontSize: 15,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {FACTION_THEMES[fid].label}
          </button>
        ))}
      </div>

      {/* 3D Faction Crest + 3D Victory / Defeat Title */}
      <div
        style={{
          marginTop: showLootPanel ? 78 : 175,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transition: 'margin-top 420ms var(--k-ease), transform 420ms var(--k-ease)',
          transform: showLootPanel ? 'scale(0.76)' : 'scale(1)',
          transformOrigin: 'top center',
          zIndex: 6,
        }}
      >
        <img
          src={isVictory ? realm.victoryCrest : realm.defeatCrest}
          alt={realm.name}
          style={{
            height: 332,
            width: 'auto',
            filter: isVictory
              ? 'drop-shadow(0 0 36px rgba(255, 212, 108, 0.85))'
              : 'drop-shadow(0 0 32px rgba(108, 206, 255, 0.72))',
            animation: 'resultCrestPop 520ms var(--k-ease) forwards',
          }}
        />
        <img
          src={isVictory ? '/assets/branding/title_victory_3d.png' : '/assets/branding/title_defeat_3d.png'}
          alt={isVictory ? 'CHIẾN THẮNG' : 'THẤT BẠI'}
          style={{
            height: isVictory ? 168 : 182,
            width: 'auto',
            marginTop: -18,
            filter: isVictory
              ? 'drop-shadow(0 8px 28px rgba(255, 190, 62, 0.78))'
              : 'drop-shadow(0 8px 26px rgba(72, 186, 255, 0.75))',
          }}
        />
        <img
          src="/assets/branding/banner_result_flourish.png"
          alt=""
          style={{ width: 920, height: 'auto', marginTop: 4, opacity: 0.92 }}
        />
      </div>

      {/* Post-Battle Summary & Loot/EXP Card (Missing ARPG Module Built to KAITORA Spec) */}
      {showLootPanel && (
        <div
          style={{
            position: 'absolute',
            bottom: 44,
            width: 1180,
            padding: '26px 36px 28px',
            background: 'linear-gradient(180deg, rgba(48, 30, 19, 0.94), rgba(26, 17, 12, 0.96))',
            border: '2px solid #D4AE66',
            boxShadow: '0 0 0 5px rgba(32, 19, 12, 0.75), 0 24px 64px rgba(0, 0, 0, 0.82)',
            animation: 'screenFadeIn 320ms var(--k-ease) forwards',
            zIndex: 8,
          }}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.15fr', gap: 36, alignItems: 'center' }}>
            {/* Left: Battle Telemetry + Hero EXP */}
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div>
                  <div style={{ fontFamily: 'var(--k-font-display)', fontSize: 25, fontWeight: 700, color: '#F5D993', letterSpacing: 1.5 }}>
                    TỔNG KẾT TRẬN ĐẤU · {realm.name}
                  </div>
                  <div style={{ fontSize: 15, color: '#CBB894' }}>
                    {selectedHero.name} (Lv.{selectedHero.level}) đối đầu {realm.bossName}
                  </div>
                </div>
                <div
                  style={{
                    width: 64,
                    height: 64,
                    transform: 'rotate(45deg)',
                    border: `2.5px solid ${theme.rankTint}`,
                    background: 'rgba(20, 12, 8, 0.9)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxShadow: `0 0 20px ${theme.rankTint}66`,
                  }}
                >
                  <span
                    style={{
                      transform: 'rotate(-45deg)',
                      fontFamily: 'var(--k-font-num)',
                      fontSize: 34,
                      fontWeight: 700,
                      color: theme.rankTint,
                    }}
                  >
                    {rank}
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 12,
                  padding: '12px 14px',
                  background: 'rgba(18, 11, 8, 0.55)',
                  border: '1px solid rgba(212, 174, 102, 0.3)',
                  marginBottom: 16,
                }}
              >
                <div>
                  <div style={{ fontSize: 13, color: '#BFA983' }}>THỜI GIAN</div>
                  <div style={{ fontFamily: 'var(--k-font-num)', fontSize: 22, color: '#FFF6DE', fontWeight: 700 }}>{fmtTime}</div>
                </div>
                <div>
                  <div style={{ fontSize: 13, color: '#BFA983' }}>TỔNG SÁT THƯƠNG</div>
                  <div style={{ fontFamily: 'var(--k-font-num)', fontSize: 22, color: '#FFD37A', fontWeight: 700 }}>
                    {stats.totalDamage.toLocaleString('vi-VN')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: 13, color: '#BFA983' }}>LIÊN KÍCH MAX</div>
                  <div style={{ fontFamily: 'var(--k-font-num)', fontSize: 22, color: '#7AE2A4', fontWeight: 700 }}>
                    {stats.maxCombo} Hit
                  </div>
                </div>
              </div>

              {/* Hero EXP Bar */}
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, marginBottom: 6 }}>
                  <span style={{ color: '#EAD8B6' }}>Kinh nghiệm anh hùng</span>
                  <span style={{ color: '#7AE2A4', fontWeight: 700 }}>
                    +{isVictory ? realm.rewards.exp.toLocaleString('vi-VN') : Math.round(realm.rewards.exp * 0.25).toLocaleString('vi-VN')} EXP
                  </span>
                </div>
                <div style={{ height: 12, background: '#1D120C', border: '1px solid #A8844A', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: isVictory ? '86%' : '62%',
                      height: '100%',
                      background: 'linear-gradient(90deg, #C87B28, #F7DE8F)',
                      transition: 'width 600ms ease',
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Right: Currencies & Loot Drop Cards */}
            <div>
              <div style={{ fontFamily: 'var(--k-font-display)', fontSize: 22, fontWeight: 700, color: '#F5D993', letterSpacing: 1.2, marginBottom: 12 }}>
                {isVictory ? 'CHIẾN LỢI PHẨM THU ĐƯỢC' : 'PHẦN THƯỞNG NỖ LỰC'}
              </div>

              {/* Currency Earned Row */}
              <div style={{ display: 'flex', gap: 18, marginBottom: 16 }}>
                {[
                  { icon: '/assets/icons/icon_currency_gold.png', val: isVictory ? realm.rewards.gold : Math.round(realm.rewards.gold * 0.2), col: '#F5D993' },
                  { icon: '/assets/icons/icon_currency_crystal.png', val: isVictory ? realm.rewards.crystal : Math.round(realm.rewards.crystal * 0.2), col: '#F29BB5' },
                  { icon: '/assets/icons/icon_currency_shard.png', val: isVictory ? realm.rewards.shard : Math.round(realm.rewards.shard * 0.2), col: '#7AE8DE' },
                ].map((c, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '6px 14px',
                      background: 'rgba(22, 14, 10, 0.72)',
                      border: '1px solid rgba(212, 174, 102, 0.4)',
                    }}
                  >
                    <img src={c.icon} alt="" style={{ height: 26 }} />
                    <span style={{ fontFamily: 'var(--k-font-num)', fontSize: 19, fontWeight: 700, color: c.col }}>
                      +{c.val.toLocaleString('vi-VN')}
                    </span>
                  </div>
                ))}
              </div>

              {/* 3 Loot Drop Slots */}
              <div style={{ display: 'flex', gap: 14 }}>
                {lootDrops.map((item, i) => (
                  <div
                    key={item.id}
                    onMouseEnter={(e) => {
                      sfx.hover();
                      setHoveredItem(item);
                      setTipPos({ x: e.clientX, y: e.clientY });
                    }}
                    onMouseMove={(e) => setTipPos({ x: e.clientX, y: e.clientY })}
                    onMouseLeave={() => {
                      setHoveredItem(null);
                      setTipPos(null);
                    }}
                    style={{
                      position: 'relative',
                      width: 96,
                      height: 96,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      cursor: 'pointer',
                      opacity: isVictory || i === 0 ? 1 : 0.32,
                    }}
                  >
                    <img
                      src={
                        item.rarity === 'epic'
                          ? '/assets/frames_buttons/slot_inv_rarity_epic.png'
                          : item.rarity === 'rare'
                          ? '/assets/frames_buttons/slot_inv_rarity_rare.png'
                          : '/assets/frames_buttons/slot_inv_rarity_jade.png'
                      }
                      alt=""
                      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
                    />
                    <img
                      src={item.icon}
                      alt={item.name}
                      style={{ position: 'relative', zIndex: 2, maxWidth: 68, maxHeight: 68, objectFit: 'contain' }}
                    />
                    <span
                      style={{
                        position: 'absolute',
                        right: 5,
                        bottom: 4,
                        zIndex: 3,
                        fontSize: 12,
                        fontWeight: 700,
                        background: 'rgba(24, 12, 8, 0.85)',
                        padding: '1px 5px',
                        color: '#FFF6DE',
                      }}
                    >
                      ×{isVictory ? i + 1 : 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom CTAs */}
          <div style={{ display: 'flex', justifyContent: 'center', gap: 22, marginTop: 24 }}>
            <GameButton variant="dark_secondary" width={236} height={60} fontSize={19} onClick={() => navigate('character')}>
              VỀ NHÂN VẬT
            </GameButton>
            <GameButton variant="menu_teal" width={268} height={60} fontSize={18} onClick={() => navigate('enhance')}>
              CƯỜNG HÓA NGAY
            </GameButton>
            <GameButton variant="cta_primary" width={286} height={68} fontSize={22} onClick={onReplay}>
              {isVictory ? 'CHIẾN TIẾP' : 'THỬ LẠI'}
            </GameButton>
          </div>
        </div>
      )}

      <ItemTooltip item={hoveredItem} pos={tipPos} />
    </div>
  );
};
