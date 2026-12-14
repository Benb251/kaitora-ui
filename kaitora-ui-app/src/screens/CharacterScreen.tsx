import React, { useState } from 'react';
import { useGame } from '../state/gameStore';
import { ScreenHeader } from '../components/ScreenHeader';
import { HeroDetails } from '../components/HeroDetails';
import { HeroEquipment } from '../components/HeroEquipment';
import { AmbientParticles } from '../components/AmbientParticles';
import { sfx } from '../audio/sfx';
import { HeroPortrait } from '../components/portrait/HeroPortrait';
import { HeroSelector } from '../components/HeroSelector';
import { CharacterActions } from '../components/CharacterActions';
import { ModelView } from '../components/creator/ModelView';
import { sameLook, original } from '../components/creator/appearance';
import './character.css';

export const CharacterScreen: React.FC = () => {
  const {
    selectedHero, looks,
    setSelectedHeroId,
    levelUpSelectedHero,
    navigate,
  } = useGame();

  const look = looks[selectedHero.id];
  const [pose,setPose] = useState(false);
  const custom = look && !sameLook(look, original(selectedHero.id), true);
  const portraitLeft = selectedHero.id === 'ayame' ? 212 : 196;
  const [previous, setPrevious] = useState<string | null>(null);
  const [levelFlash, setLevelFlash] = useState(false);

  const handleUpgrade = () => {
    const ok = levelUpSelectedHero();
    if (ok) {
      setLevelFlash(true);
      window.setTimeout(() => setLevelFlash(false), 680);
    }
  };

  const inkPanel = new URLSearchParams(window.location.search).get('panel') === 'ink';

  return (
    <div className="screen-root character-screen" data-panel={inkPanel ? 'ink' : 'paper'}>
      <img className="screen-bg" src="/assets/characters_maps/bg_washi_character.png" alt="Character Washi" />
      <AmbientParticles mode="gold" count={24} />

      <ScreenHeader
        title="NHÂN VẬT"
        helpTitle="HƯỚNG DẪN · QUẢN LÝ NHÂN VẬT"
        helpBody="Chọn anh hùng ở cột trái, rê chuột vào món đang trang bị để xem chỉ số chi tiết hoặc nhấn trực tiếp vào trang bị để chuyển sang màn Cường Hóa. Nhấn NÂNG CẤP để tăng cấp (tốn 4.500 Vàng) và nhận +1 Điểm Kỹ Năng."
      />

      <HeroSelector previous={previous} onSelect={id => {
        setPrevious(custom && !pose ? null : selectedHero.id); setPose(false);
        setSelectedHeroId(id);
      }} />

      {/* Golden Rotating Dragon Halo Behind Hero */}
      <img
        src="/assets/characters_maps/char_dragon_halo_emblem.png"
        alt=""
        className="anim-spin-slow"
        style={{
          position: 'absolute',
          left: portraitLeft + 236,
          top: 256,
          width: 416,
          height: 416,
          zIndex: 12,
          opacity: 0.59,
          pointerEvents: 'none',
        }}
      />

      {/* Level-Up Aura Flash */}
      {levelFlash && (
        <div
          style={{
            position: 'absolute',
            left: portraitLeft + 198,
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

      {previous && (
        <div key={'exit-' + previous} className="portrait-exit" aria-hidden="true"
          style={{ left: previous === 'ayame' ? 212 : 196 }}
          onAnimationEnd={() => setPrevious(null)}>
          <div className="character-portrait" data-hero={previous}>
            <img src={'/assets/portrait_layers/' + previous + '/pose.webp'} alt="" />
          </div>
        </div>
      )}
      {/* Center Hero Full Render */}
      <div
        key={selectedHero.id}
        style={{
          position: 'absolute',
          left: portraitLeft,
          bottom: -24,
          width: 886,
          height: 980,
          zIndex: 18,
          pointerEvents: 'none',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
        }}
      >
        {custom && !pose ? <ModelView id={selectedHero.id} look={look} view="roster" /> : <HeroPortrait id={selectedHero.id} name={selectedHero.name} />}
      </div>

      {custom && (
        <div className="roster-view" role="group" aria-label="Xem diện mạo">
          {(['Tư thế gốc', 'Đã lưu'] as const).map((label, i) => (
            <button key={label} type="button" aria-pressed={pose === (i === 0)}
              onClick={() => {
                if (pose === (i === 0)) return;
                sfx.click();
                setPose(i === 0);
              }}>{label}</button>
          ))}
        </div>
      )}
      <HeroEquipment key={'gear-' + selectedHero.id} />

      <HeroDetails onUpgrade={handleUpgrade} />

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

      <CharacterActions />
    </div>
  );
};
