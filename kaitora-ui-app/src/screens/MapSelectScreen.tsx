import React, { useState } from 'react';
import { useGame } from '../state/gameStore';
import { REALMS, FactionId } from '../data/gameData';
import { ScreenHeader } from '../components/ScreenHeader';
import { GameButton } from '../components/GameButton';
import { AmbientParticles } from '../components/AmbientParticles';
import { sfx } from '../audio/sfx';

export const MapSelectScreen: React.FC = () => {
  const { selectedRealm, setSelectedRealm, navigate } = useGame();
  const [viewMode, setViewMode] = useState<'carousel' | 'world'>('carousel');

  const activeIdx = REALMS.findIndex((r) => r.id === selectedRealm);
  const currentRealm = REALMS[activeIdx] || REALMS[1];

  const cycle = (dir: -1 | 1) => {
    sfx.tab();
    const nextIdx = (activeIdx + dir + REALMS.length) % REALMS.length;
    setSelectedRealm(REALMS[nextIdx].id);
  };

  // Order cards so active card is always centered (left, center, right)
  const leftIdx = (activeIdx - 1 + REALMS.length) % REALMS.length;
  const rightIdx = (activeIdx + 1) % REALMS.length;
  const slots = [
    { realm: REALMS[leftIdx], pos: 'left' as const },
    { realm: REALMS[activeIdx], pos: 'center' as const },
    { realm: REALMS[rightIdx], pos: 'right' as const },
  ];

  return (
    <div className="screen-root">
      <img
        className="screen-bg"
        src={
          viewMode === 'carousel'
            ? '/assets/characters_maps/bg_map_select_shrine.png'
            : '/assets/characters_maps/bg_world_map_islands.png'
        }
        alt="Map Background"
      />
      <AmbientParticles mode={viewMode === 'carousel' ? 'sakura' : 'gold'} count={32} />

      <ScreenHeader
        title="BẢN ĐỒ"
        helpTitle="HƯỚNG DẪN · CHỌN VÙNG ĐẤT"
        helpBody="Xoay giữa 3 vùng đất (Vực Vô Diện, Vô Danh Cựu Cung, Tàng Ty Viện) hoặc chuyển sang chế độ Bản Đồ Thế Giới 3 Đảo Bay. Nhấn CHỌN BẢN ĐỒ để tiến thẳng vào đấu trường giao tranh của vùng đó."
      />

      {/* Mode Switcher Pill — cleanly aligned in top header lane (zero overlap with Dragon Crest or World Pin) */}
      <div
        style={{
          position: 'absolute',
          top: 44,
          left: 520,
          zIndex: 45,
          display: 'flex',
          gap: 14,
        }}
      >
        <GameButton
          variant={viewMode === 'carousel' ? 'menu_active' : 'dark_secondary'}
          width={220}
          height={52}
          fontSize={17}
          onClick={() => setViewMode('carousel')}
        >
          THẺ VÙNG ĐẤT
        </GameButton>
        <GameButton
          variant={viewMode === 'world' ? 'menu_active' : 'dark_secondary'}
          width={242}
          height={52}
          fontSize={17}
          onClick={() => setViewMode('world')}
        >
          BẢN ĐỒ THẾ GIỚI
        </GameButton>
      </div>

      {viewMode === 'carousel' ? (
        <>
          {/* Left / Right Carousel Arrows */}
          <button
            type="button"
            aria-label="Previous Map"
            onClick={() => cycle(-1)}
            style={{
              position: 'absolute',
              left: 96,
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              zIndex: 30,
              padding: 12,
              filter: 'drop-shadow(0 0 12px rgba(255, 224, 150, 0.7))',
            }}
          >
            <img src="/assets/frames_buttons/arrow_carousel_left.png" alt="<" style={{ height: 114 }} />
          </button>

          <button
            type="button"
            aria-label="Next Map"
            onClick={() => cycle(1)}
            style={{
              position: 'absolute',
              right: 96,
              top: '50%',
              transform: 'translateY(-50%)',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              zIndex: 30,
              padding: 12,
              filter: 'drop-shadow(0 0 12px rgba(255, 224, 150, 0.7))',
            }}
          >
            <img src="/assets/frames_buttons/arrow_carousel_right.png" alt=">" style={{ height: 114 }} />
          </button>

          {/* 3 Vertical Map Cards */}
          {slots.map(({ realm, pos }) => {
            const isCenter = pos === 'center';
            const leftPx = pos === 'left' ? 430 : pos === 'center' ? 960 : 1490;
            const topPx = isCenter ? 515 : 535;
            const cardH = isCenter ? 760 : 620;

            return (
              <div
                key={realm.id}
                onClick={() => {
                  if (!isCenter) {
                    sfx.tab();
                    setSelectedRealm(realm.id);
                  }
                }}
                style={{
                  position: 'absolute',
                  left: leftPx,
                  top: topPx,
                  transform: 'translate(-50%, -50%)',
                  height: cardH,
                  cursor: isCenter ? 'default' : 'pointer',
                  zIndex: isCenter ? 26 : 20,
                  filter: isCenter
                    ? 'drop-shadow(0 0 36px rgba(255, 214, 126, 0.78))'
                    : 'brightness(0.76) saturate(0.88) drop-shadow(0 14px 28px rgba(0,0,0,0.65))',
                  transition: 'all 260ms var(--k-ease)',
                }}
              >
                <img
                  src={realm.cardImg}
                  alt={realm.name}
                  style={{ height: '100%', width: 'auto', display: 'block' }}
                />

                {/* Dynamic Realm Title & Subtitle Overlay */}
                <div
                  style={{
                    position: 'absolute',
                    left: '12%',
                    right: '12%',
                    bottom: isCenter ? 92 : 76,
                    textAlign: 'center',
                    pointerEvents: 'none',
                  }}
                >
                  <div
                    style={{
                      fontFamily: 'var(--k-font-display)',
                      fontSize: isCenter ? 26 : 20,
                      fontWeight: 700,
                      letterSpacing: 1.5,
                      color: '#FFE59C',
                      textShadow: '0 2px 8px rgba(0, 0, 0, 0.95)',
                    }}
                  >
                    {realm.name}
                  </div>
                  <div
                    style={{
                      fontSize: isCenter ? 12 : 10,
                      letterSpacing: 0.8,
                      color: '#EFE3C8',
                      marginTop: 4,
                      textShadow: '0 1px 6px rgba(0, 0, 0, 0.95)',
                    }}
                  >
                    {realm.subtitle}
                  </div>
                  {isCenter && (
                    <div
                      style={{
                        marginTop: 8,
                        display: 'inline-block',
                        padding: '3px 12px',
                        background: 'rgba(34, 18, 10, 0.82)',
                        border: '1px solid rgba(245, 217, 147, 0.6)',
                        fontSize: 13,
                        color: '#F5D993',
                      }}
                    >
                      Đề xuất Cấp {realm.recommendedLv} · Boss: {realm.bossName}
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {/* Bottom Enter Map CTA */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 42,
              transform: 'translateX(-50%)',
              zIndex: 30,
            }}
          >
            <GameButton
              variant="cta_primary"
              width={408}
              height={96}
              fontSize={30}
              onClick={() => navigate('combat', true)}
            >
              CHỌN BẢN ĐỒ
            </GameButton>
          </div>
        </>
      ) : (
        <>
          {/* WORLD MAP MODE (3 Floating Sky Islands from maptong.png) */}
          {REALMS.map((realm) => {
            const active = realm.id === selectedRealm;
            return (
              <button
                key={realm.id}
                type="button"
                onClick={() => {
                  sfx.click();
                  setSelectedRealm(realm.id as FactionId);
                }}
                onDoubleClick={() => navigate('combat', true)}
                style={{
                  position: 'absolute',
                  left: realm.worldPin.x,
                  top: realm.worldPin.y,
                  transform: 'translate(-50%, -100%)',
                  background: 'transparent',
                  border: 'none',
                  cursor: 'pointer',
                  zIndex: active ? 28 : 22,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  animation: active ? 'pinBounce 1.8s ease-in-out infinite' : 'none',
                }}
              >
                <div
                  style={{
                    padding: '8px 18px',
                    background: active
                      ? 'linear-gradient(180deg, rgba(186, 98, 36, 0.96), rgba(114, 48, 22, 0.96))'
                      : 'rgba(32, 22, 16, 0.88)',
                    border: active ? '2px solid #FFE296' : '1.5px solid #B68F52',
                    boxShadow: active ? '0 0 24px rgba(255, 214, 118, 0.9)' : '0 8px 20px rgba(0,0,0,0.65)',
                    color: '#FFF8E6',
                    fontFamily: 'var(--k-font-display)',
                    fontSize: 20,
                    fontWeight: 700,
                    letterSpacing: 1.5,
                    whiteSpace: 'nowrap',
                  }}
                >
                  ✦ {realm.name} (Lv.{realm.recommendedLv})
                </div>
                <div
                  style={{
                    width: 18,
                    height: 18,
                    marginTop: 6,
                    transform: 'rotate(45deg)',
                    background: active ? '#FFE296' : '#58D6C8',
                    border: '2px solid #2A1910',
                    boxShadow: '0 0 14px rgba(255, 226, 150, 0.95)',
                  }}
                />
              </button>
            );
          })}

          {/* Bottom Teal Subtitle Banner (matching ui ux 14.png) */}
          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 122,
              transform: 'translateX(-50%)',
              width: 1120,
              height: 126,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 25,
            }}
          >
            <img
              src="/assets/hud/hud_subtitle_plate_teal.png"
              alt=""
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
            />
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                fontFamily: 'var(--k-font-display)',
                fontSize: 22,
                fontWeight: 700,
                color: '#FFE79E',
                letterSpacing: 1.5,
              }}
            >
              {currentRealm.name} — {currentRealm.bossName}
            </div>
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                maxWidth: 820,
                textAlign: 'center',
                fontSize: 17,
                color: '#F2FFF9',
                marginTop: 6,
                textShadow: '0 2px 6px rgba(0, 0, 0, 0.85)',
              }}
            >
              {currentRealm.lore}
            </div>
          </div>

          <div
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 24,
              transform: 'translateX(-50%)',
              zIndex: 28,
            }}
          >
            <GameButton
              variant="cta_primary"
              width={420}
              height={88}
              fontSize={24}
              onClick={() => navigate('combat', true)}
            >
              VÀO TRẬN NGAY
            </GameButton>
          </div>
        </>
      )}
    </div>
  );
};
