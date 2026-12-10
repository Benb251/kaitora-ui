import React, { useState } from 'react';
import { useGame } from '../state/gameStore';
import { ScreenHeader } from '../components/ScreenHeader';
import { GameButton } from '../components/GameButton';
import { AmbientParticles } from '../components/AmbientParticles';
import { sfx } from '../audio/sfx';

export const SkillTreeScreen: React.FC = () => {
  const { heroes, selectedHeroId, setSelectedHeroId, skills, skillPoints, upgradeSkillNode, goBack } = useGame();
  const [selectedSkillId, setSelectedSkillId] = useState<string>('kiem_hanh_quyet');

  const selected = skills.find((s) => s.id === selectedSkillId) || skills[0];
  const centerX = 958;
  const centerY = 526;

  return (
    <div className="screen-root">
      <img className="screen-bg" src="/assets/characters_maps/bg_washi_clean.png" alt="Skill Tree Washi" />
      <AmbientParticles mode="gold" count={26} />

      <ScreenHeader
        title="CÂY KỸ NĂNG"
        showCurrencies={false}
        helpTitle="HƯỚNG DẪN · CÂY KỸ NĂNG"
        helpBody="Chọn từng biểu tượng kỹ năng trên vòng trận để xem chỉ số sát thương, năng lượng và hồi chiêu. Dùng Điểm Kỹ Năng để nâng cấp chiêu đã mở hoặc khai mở các nhánh bị động ngoài rìa."
      />

      {/* Left Translucent Hero Switcher Sidebar */}
      <div
        style={{
          position: 'absolute',
          left: 20,
          top: 0,
          width: 184,
          height: 1080,
          background: 'linear-gradient(180deg, rgba(145, 108, 68, 0.62), rgba(122, 86, 48, 0.72))',
          borderRight: '1px solid rgba(132, 94, 52, 0.45)',
          zIndex: 20,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          paddingTop: 122,
          gap: 10,
        }}
      >
        {heroes.map((h) => {
          const active = h.id === selectedHeroId;
          return (
            <button
              key={h.id}
              type="button"
              title={h.name}
              onClick={() => {
                sfx.click();
                setSelectedHeroId(h.id);
              }}
              style={{
                width: 140,
                height: 140,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                filter: active ? 'drop-shadow(0 0 14px rgba(246, 206, 108, 0.95))' : 'brightness(0.75)',
                transform: active ? 'scale(1.06)' : 'scale(0.95)',
                transition: 'all 160ms var(--k-ease)',
              }}
            >
              <img src={h.avatar} alt={h.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            </button>
          );
        })}

        <img
          src="/assets/characters_maps/avatar_hero_locked.png"
          alt="Locked"
          style={{ width: 132, height: 132, opacity: 0.75 }}
        />

        {/* Skill Points Diamond Badge at bottom */}
        <div
          style={{
            marginTop: 'auto',
            marginBottom: 28,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div style={{ position: 'relative', width: 92, height: 92, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <img
              src="/assets/hud/skilltree_points_badge.png"
              alt=""
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
            />
            <span
              style={{
                position: 'relative',
                zIndex: 2,
                fontFamily: 'var(--k-font-num)',
                fontSize: 34,
                fontWeight: 700,
                color: '#4A3121',
              }}
            >
              {skillPoints}
            </span>
          </div>
          <div style={{ fontSize: 15, fontWeight: 700, letterSpacing: 1, color: '#3D2618' }}>ĐIỂM KỸ NĂNG</div>
        </div>
      </div>

      {/* Central Skill Tree Orbit Lines & Mandala */}
      <svg
        width="1400"
        height="1080"
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 14 }}
      >
        {/* Outer elliptical orbital arcs */}
        <ellipse cx={centerX} cy={centerY} rx="720" ry="435" fill="none" stroke="rgba(128, 92, 54, 0.45)" strokeWidth="1.5" />
        <ellipse cx={centerX} cy={centerY} rx="520" ry="380" fill="none" stroke="rgba(128, 92, 54, 0.35)" strokeWidth="1.5" />
        {/* Connection lines from center & parent nodes */}
        {skills.map((node) => {
          const parent = node.parentId ? skills.find((p) => p.id === node.parentId) : null;
          const x1 = parent ? parent.x : centerX;
          const y1 = parent ? parent.y : centerY;
          return (
            <line
              key={node.id}
              x1={x1}
              y1={y1}
              x2={node.x}
              y2={node.y}
              stroke={node.unlocked ? '#B07B34' : 'rgba(130, 102, 70, 0.5)'}
              strokeWidth={node.unlocked ? 2.6 : 1.6}
              strokeDasharray={node.unlocked ? undefined : '6 5'}
            />
          );
        })}
      </svg>

      {/* Mandala Rings + Central Tiger Medallion */}
      <img
        src="/assets/hud/skilltree_mandala_rings.png"
        alt=""
        className="anim-spin-slow"
        style={{
          position: 'absolute',
          left: centerX - 318,
          top: centerY - 318,
          width: 636,
          height: 636,
          zIndex: 16,
          pointerEvents: 'none',
        }}
      />
      <img
        src="/assets/hud/skilltree_medallion_center.png"
        alt="KAITORA Core"
        style={{
          position: 'absolute',
          left: centerX - 134,
          top: centerY - 134,
          width: 268,
          height: 268,
          zIndex: 18,
          filter: 'drop-shadow(0 8px 20px rgba(84, 52, 16, 0.35))',
          pointerEvents: 'none',
        }}
      />

      {/* Interactive Skill Nodes */}
      {skills.map((node) => {
        const isSel = node.id === selected.id;
        return (
          <button
            key={node.id}
            type="button"
            title={`${node.name} ${node.unlocked ? `(Cấp ${node.level})` : '(Chưa mở khóa)'}`}
            onClick={() => {
              sfx.click();
              setSelectedSkillId(node.id);
            }}
            style={{
              position: 'absolute',
              left: node.x - 62,
              top: node.y - 62,
              width: 124,
              height: 124,
              background: 'transparent',
              border: 'none',
              padding: 0,
              cursor: 'pointer',
              zIndex: isSel ? 28 : 22,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transition: 'transform 150ms var(--k-ease)',
              transform: isSel ? 'scale(1.12)' : 'scale(1)',
            }}
          >
            {isSel && (
              <img
                src="/assets/hud/skilltree_node_selected_ring.png"
                alt=""
                style={{
                  position: 'absolute',
                  inset: -14,
                  width: 152,
                  height: 152,
                  filter: 'drop-shadow(0 0 18px rgba(255, 224, 130, 0.95))',
                }}
              />
            )}

            {node.unlocked ? (
              <div
                style={{
                  position: 'relative',
                  width: 108,
                  height: 108,
                  borderRadius: '50%',
                  background: `radial-gradient(circle at 35% 30%, ${node.orbColor}, #2B1612)`,
                  border: isSel ? '3.5px solid #FFF3D1' : '3px solid #D9B774',
                  boxShadow: 'inset 0 0 16px rgba(0,0,0,0.45), 0 6px 16px rgba(0,0,0,0.35)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  zIndex: 2,
                }}
              >
                <img
                  src={node.glyph}
                  alt={node.name}
                  style={{ width: 64, height: 64, objectFit: 'contain', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))' }}
                />
                <span
                  style={{
                    position: 'absolute',
                    bottom: -8,
                    background: '#3D2415',
                    border: '1px solid #E5C178',
                    color: '#FFF5DA',
                    fontSize: 12,
                    fontWeight: 700,
                    padding: '1px 7px',
                    borderRadius: 99,
                  }}
                >
                  Lv.{node.level}
                </span>
              </div>
            ) : (
              <img
                src="/assets/hud/skilltree_node_locked.png"
                alt="Locked Skill"
                style={{
                  position: 'relative',
                  zIndex: 2,
                  width: 112,
                  height: 112,
                  opacity: isSel ? 1 : 0.82,
                }}
              />
            )}
          </button>
        );
      })}

      {/* Right Dark Bronze Skill Inspector Drawer */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: 534,
          height: 1080,
          background: 'linear-gradient(180deg, rgba(64, 38, 22, 0.94) 0%, rgba(110, 74, 42, 0.92) 55%, rgba(154, 114, 62, 0.92) 100%)',
          borderLeft: '2px solid #D4AE66',
          boxShadow: '-16px 0 42px rgba(0, 0, 0, 0.45)',
          padding: '44px 48px 46px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          zIndex: 30,
        }}
      >
        {/* Top-right Exit Door Icon */}
        <button
          type="button"
          title="Đóng Cây Kỹ Năng"
          onClick={goBack}
          style={{
            position: 'absolute',
            top: 38,
            right: 36,
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 4,
          }}
        >
          <img src="/assets/hud/icon_exit_door.png" alt="Exit" style={{ width: 44, height: 46 }} />
        </button>

        {/* Big Selected Skill Emblem */}
        <div
          style={{
            position: 'relative',
            width: 214,
            height: 214,
            marginTop: 26,
            marginBottom: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img
            src="/assets/hud/skilltree_node_selected_ring.png"
            alt=""
            style={{
              position: 'absolute',
              inset: -14,
              width: 242,
              height: 242,
              filter: 'drop-shadow(0 0 24px rgba(255, 226, 146, 0.72))',
            }}
          />
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              width: 174,
              height: 174,
              borderRadius: '50%',
              background: selected.unlocked
                ? `radial-gradient(circle at 35% 30%, ${selected.orbColor}, #2B120E)`
                : 'radial-gradient(circle, #5D4A36, #2E2319)',
              border: '5px solid #FFF2CE',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <img
              src={selected.unlocked ? selected.glyph : '/assets/icons/icon_padlock.png'}
              alt={selected.name}
              style={{ width: selected.unlocked ? 104 : 62, height: 'auto', objectFit: 'contain' }}
            />
          </div>
        </div>

        {/* Title & Subtitle */}
        <div
          style={{
            fontFamily: 'var(--k-font-display)',
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: 1.5,
            color: '#F6DC9D',
            textAlign: 'center',
          }}
        >
          {selected.unlocked ? `CẤP ${selected.level} · ` : 'CHƯA MỞ · '}
          {selected.name}
        </div>
        <div style={{ fontSize: 19, color: '#E2D0B0', marginTop: 6 }}>{selected.type}</div>
        <div style={{ width: '82%', height: 1, background: 'rgba(245, 217, 147, 0.45)', margin: '18px 0 20px' }} />

        {/* Lore / Effect Description */}
        <p
          style={{
            margin: 0,
            fontSize: 20,
            lineHeight: 1.58,
            color: '#F7EBD2',
            textAlign: 'left',
            width: '100%',
            minHeight: 152,
          }}
        >
          {selected.description}
        </p>

        {/* Next Level Preview Card */}
        <div style={{ fontSize: 23, fontWeight: 600, color: '#F6DC9D', margin: '18px 0 12px' }}>
          {selected.level >= selected.maxLevel
            ? 'ĐÃ ĐẠT CẤP TỐI ĐA'
            : selected.unlocked
            ? `Cấp tiếp theo: ${selected.level + 1}`
            : 'Mở khóa cấp 1 (tốn 1 Điểm)'}
        </div>

        <div
          style={{
            width: '100%',
            background: 'rgba(42, 23, 12, 0.56)',
            borderTop: '1.5px solid rgba(245, 217, 147, 0.55)',
            padding: '18px 24px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
            fontSize: 19,
          }}
        >
          {[
            {
              label: 'Sát thương',
              cur: `${selected.damagePct}%`,
              next: `${selected.damagePct + selected.damageStep}%`,
            },
            {
              label: 'Năng lượng',
              cur: `${selected.manaCost}`,
              next: `${Math.max(0, selected.manaCost + selected.manaStep)}`,
            },
            {
              label: 'Hồi chiêu',
              cur: `${selected.cooldownSec} giây`,
              next: `${selected.cooldownSec} giây`,
            },
          ].map((row) => (
            <div key={row.label} style={{ display: 'grid', gridTemplateColumns: '1fr 78px 34px 86px', alignItems: 'center' }}>
              <span style={{ color: '#EAD8B6' }}>{row.label}</span>
              <span style={{ textAlign: 'right', color: '#FFF6E0' }}>{row.cur}</span>
              <span style={{ textAlign: 'center', color: '#E0754B' }}>›</span>
              <span style={{ textAlign: 'right', color: '#8BE29B', fontWeight: 700 }}>
                {selected.level >= selected.maxLevel ? row.cur : row.next}
              </span>
            </div>
          ))}
        </div>

        {/* Bottom Upgrade CTA */}
        <div style={{ marginTop: 'auto' }}>
          <GameButton
            variant="cta_primary"
            width={366}
            height={92}
            fontSize={30}
            disabled={skillPoints <= 0 || selected.level >= selected.maxLevel}
            onClick={() => upgradeSkillNode(selected.id)}
          >
            {selected.unlocked ? 'NÂNG CẤP' : 'MỞ KHÓA'}
          </GameButton>
        </div>
      </div>
    </div>
  );
};
