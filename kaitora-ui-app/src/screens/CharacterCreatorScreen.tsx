import React from 'react';
import { useGame, CreatorConfig } from '../state/gameStore';
import { EYE_COLOR_SWATCHES } from '../data/gameData';
import { ScreenHeader } from '../components/ScreenHeader';
import { GameButton } from '../components/GameButton';
import { KaitoraSlider } from '../components/KaitoraSlider';
import { AmbientParticles } from '../components/AmbientParticles';
import { sfx } from '../audio/sfx';

const OUTER_TABS: { id: CreatorConfig['category']; label: string; icon: string; x: number; y: number }[] = [
  { id: 'preset', label: 'Mẫu sẵn', icon: '/assets/icons/icon_creator_preset.png', x: 102, y: 195 },
  { id: 'hair', label: 'Kiểu tóc', icon: '/assets/icons/icon_creator_hair.png', x: 162, y: 342 },
  { id: 'face', label: 'Khuôn mặt', icon: '/assets/icons/icon_creator_face.png', x: 190, y: 495 },
  { id: 'body', label: 'Cơ thể', icon: '/assets/icons/icon_creator_body.png', x: 162, y: 648 },
  { id: 'voice', label: 'Giọng nói', icon: '/assets/icons/icon_creator_voice.png', x: 102, y: 795 },
];

const INNER_TABS: { id: CreatorConfig['subCategory']; label: string; icon: string; x: number; y: number }[] = [
  { id: 'brow', label: 'Lông mày', icon: '/assets/icons/icon_creator_brow.png', x: 306, y: 342 },
  { id: 'eye', label: 'Mắt', icon: '/assets/icons/icon_creator_eye.png', x: 326, y: 495 },
  { id: 'nose', label: 'Mũi', icon: '/assets/icons/icon_creator_nose.png', x: 306, y: 648 },
  { id: 'lips', label: 'Môi', icon: '/assets/icons/icon_creator_lips.png', x: 242, y: 795 },
];

const EYE_PRESETS = [
  { img: '/assets/characters_maps/creator_eye_style_1.png', color: '#81429E', label: 'Ảnh Tím' },
  { img: '/assets/characters_maps/creator_eye_style_2.png', color: '#4EA860', label: 'Ngọc Lục' },
  { img: '/assets/characters_maps/creator_eye_style_3.png', color: '#3A7FC2', label: 'Thiên Thanh' },
  { img: '/assets/characters_maps/creator_eye_style_4.png', color: '#D69A32', label: 'Kim Hổ Phách' },
];

export const CharacterCreatorScreen: React.FC = () => {
  const { creator, setCreator, resetCreator, navigate, pushToast } = useGame();

  // Compute live visual eye iris overlay parameters for Ayame portrait
  const irisDiameter = 16 + (creator.irisSize / 100) * 14;
  const irisOpacity = 0.35 + (creator.saturation / 100) * 0.55;
  const irisGlow = 4 + (creator.brightness / 100) * 18;
  const subLabel =
    INNER_TABS.find((t) => t.id === creator.subCategory)?.label.toUpperCase() || 'MẮT';

  return (
    <div className="screen-root">
      <img className="screen-bg" src="/assets/characters_maps/bg_creator_sanctuary.png" alt="Sanctuary" />
      <AmbientParticles mode="gold" count={26} />

      <ScreenHeader
        title="TÙY CHỈNH"
        showCurrencies={false}
        helpTitle="HƯỚNG DẪN · TẠO NHÂN VẬT"
        helpBody="Chọn kiểu mắt, bảng 12 màu đồng tử hoặc ống hút màu tùy biến để xem thay đổi trực tiếp trên mắt nhân vật. Kéo 3 thanh trượt Độ sáng, Độ bão hòa và Kích thước rồi nhấn TẠO NHÂN VẬT để bước vào sảnh."
      />

      {/* Left Curved Dual Arcs SVG */}
      <svg
        width="460"
        height="1080"
        style={{ position: 'absolute', left: 0, top: 0, pointerEvents: 'none', zIndex: 12 }}
      >
        <circle cx="-260" cy="540" r="450" fill="none" stroke="rgba(128, 92, 54, 0.45)" strokeWidth="2" />
        <circle cx="-260" cy="540" r="586" fill="none" stroke="rgba(128, 92, 54, 0.32)" strokeWidth="1.5" />
        <circle cx="-260" cy="540" r="375" fill="none" stroke="rgba(128, 92, 54, 0.25)" strokeWidth="1.5" strokeDasharray="6 6" />
      </svg>

      {/* Active gold highlight pill bridging Face -> Eye */}
      <div
        style={{
          position: 'absolute',
          left: 118,
          top: 438,
          width: 280,
          height: 114,
          borderRadius: 60,
          background: 'linear-gradient(90deg, rgba(226, 174, 68, 0.55), rgba(212, 160, 62, 0.22))',
          border: '1.5px solid rgba(245, 217, 147, 0.65)',
          boxShadow: '0 0 24px rgba(226, 174, 68, 0.32)',
          zIndex: 13,
          pointerEvents: 'none',
        }}
      />

      {/* Outer Arc Tabs */}
      {OUTER_TABS.map((tab) => {
        const active = creator.category === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            title={tab.label}
            onClick={() => {
              sfx.tab();
              setCreator((c) => ({ ...c, category: tab.id }));
            }}
            style={{
              position: 'absolute',
              left: tab.x - 42,
              top: tab.y - 42,
              width: active ? 92 : 82,
              height: active ? 92 : 82,
              borderRadius: '50%',
              border: active ? '2.5px solid #F6D88C' : '2px solid #7C5C3D',
              background: active
                ? 'radial-gradient(circle, #8A5218 0%, #522E11 100%)'
                : 'radial-gradient(circle, rgba(168, 130, 84, 0.72), rgba(102, 74, 46, 0.8))',
              boxShadow: active ? '0 0 22px rgba(246, 216, 140, 0.85)' : '0 4px 12px rgba(0,0,0,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 18,
              transition: 'all 150ms var(--k-ease)',
            }}
          >
            <img
              src={tab.icon}
              alt={tab.label}
              style={{
                maxWidth: 46,
                maxHeight: 46,
                filter: active ? 'brightness(1.8) saturate(1.2)' : 'brightness(0.75)',
              }}
            />
          </button>
        );
      })}

      {/* Inner Arc Sub-Tabs */}
      {INNER_TABS.map((sub) => {
        const active = creator.subCategory === sub.id;
        return (
          <button
            key={sub.id}
            type="button"
            title={sub.label}
            onClick={() => {
              sfx.tab();
              setCreator((c) => ({ ...c, subCategory: sub.id }));
            }}
            style={{
              position: 'absolute',
              left: sub.x - 40,
              top: sub.y - 40,
              width: active ? 90 : 80,
              height: active ? 90 : 80,
              borderRadius: '50%',
              border: active ? '2.5px solid #F6D88C' : '2px solid #7C5C3D',
              background: active
                ? 'radial-gradient(circle, #8A5218 0%, #522E11 100%)'
                : 'radial-gradient(circle, rgba(154, 132, 108, 0.65), rgba(88, 72, 58, 0.76))',
              boxShadow: active ? '0 0 24px rgba(246, 216, 140, 0.9)' : '0 4px 10px rgba(0,0,0,0.2)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              zIndex: 18,
              transition: 'all 150ms var(--k-ease)',
            }}
          >
            <img
              src={sub.icon}
              alt={sub.label}
              style={{
                maxWidth: 48,
                maxHeight: 44,
                filter: active ? 'brightness(1.5)' : 'brightness(0.8)',
              }}
            />
          </button>
        );
      })}

      {/* Bottom Left Reset & Lock Gaze Controls */}
      <div
        style={{
          position: 'absolute',
          left: 174,
          bottom: 40,
          display: 'flex',
          gap: 34,
          zIndex: 22,
        }}
      >
        <button
          type="button"
          onClick={resetCreator}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            color: '#4A3121',
            fontFamily: 'var(--k-font-body)',
            fontSize: 16,
            fontWeight: 600,
          }}
        >
          <img src="/assets/icons/icon_creator_reset.png" alt="Reset" style={{ height: 38 }} />
          <span>Đặt lại</span>
        </button>

        <button
          type="button"
          onClick={() => {
            sfx.click();
            setCreator((c) => ({ ...c, lockGaze: !c.lockGaze }));
          }}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
            color: creator.lockGaze ? '#B8512A' : '#4A3121',
            fontFamily: 'var(--k-font-body)',
            fontSize: 16,
            fontWeight: 600,
          }}
        >
          <img
            src="/assets/icons/icon_creator_lockview.png"
            alt="Lock Gaze"
            style={{ height: 38, filter: creator.lockGaze ? 'drop-shadow(0 0 8px #D48636)' : 'none' }}
          />
          <span>{creator.lockGaze ? 'Đã khóa nhìn' : 'Khóa nhìn'}</span>
        </button>
      </div>

      {/* Center Character Portrait with Live Eye Customization Overlay */}
      <div
        className={creator.lockGaze ? '' : 'anim-breath'}
        style={{
          position: 'absolute',
          left: 385,
          bottom: -10,
          width: 975,
          height: 1020,
          zIndex: 16,
          pointerEvents: 'none',
        }}
      >
        <img
          src="/assets/characters_maps/char_nv2_portrait.png"
          alt="Ayame"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            objectPosition: 'center bottom',
            filter: 'drop-shadow(0 18px 34px rgba(55, 32, 18, 0.32))',
          }}
        />

        {/* Live Left & Right Iris Glow Rings aligned directly onto Ayame's eyes */}
        {[438, 536].map((eyeX, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              left: eyeX,
              top: 562,
              width: irisDiameter,
              height: irisDiameter * 0.72,
              transform: 'translate(-50%, -50%)',
              borderRadius: '50%',
              background: `radial-gradient(circle, #FFFFFF 8%, ${creator.irisColor} 58%, transparent 100%)`,
              opacity: irisOpacity,
              mixBlendMode: 'color-dodge',
              boxShadow: `0 0 ${irisGlow}px ${creator.irisColor}`,
              transition: 'all 140ms ease',
            }}
          />
        ))}
      </div>

      {/* Right Control Panel */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          right: 0,
          width: 590,
          height: 1080,
          background: 'linear-gradient(270deg, rgba(114, 86, 62, 0.88) 0%, rgba(114, 86, 62, 0.74) 76%, rgba(114, 86, 62, 0) 100%)',
          padding: '56px 56px 48px 118px',
          display: 'flex',
          flexDirection: 'column',
          zIndex: 24,
        }}
      >
        {/* Section Heading + Ornamental Divider */}
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <div
            style={{
              fontFamily: 'var(--k-font-display)',
              fontSize: 34,
              fontWeight: 700,
              letterSpacing: 3,
              color: '#FFF8E6',
              textShadow: '0 2px 6px rgba(0,0,0,0.45)',
            }}
          >
            {subLabel}
          </div>
          <img
            src="/assets/frames_buttons/divider_gold_ornament.png"
            alt=""
            style={{ width: '100%', height: 'auto', marginTop: 4 }}
          />
        </div>

        {/* Kiểu mắt */}
        <div style={{ fontSize: 21, fontWeight: 600, letterSpacing: 1.5, color: '#FFF4DC', marginBottom: 12 }}>
          KIỂU MẮT
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12, marginBottom: 34 }}>
          {EYE_PRESETS.map((preset, idx) => {
            const active = creator.eyeStyle === idx;
            return (
              <button
                key={preset.label}
                type="button"
                title={preset.label}
                onClick={() => {
                  sfx.click();
                  setCreator((c) => ({ ...c, eyeStyle: idx, irisColor: preset.color }));
                }}
                style={{
                  position: 'relative',
                  padding: 0,
                  border: active ? '2.5px solid #FFE299' : '1.5px solid #4A3121',
                  boxShadow: active ? '0 0 18px rgba(255, 226, 153, 0.85)' : 'none',
                  background: '#1E140E',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  aspectRatio: '1 / 1',
                  transition: 'transform 120ms ease',
                }}
              >
                <img src={preset.img} alt={preset.label} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </button>
            );
          })}
        </div>

        {/* Màu đồng tử */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <span style={{ fontSize: 21, fontWeight: 600, letterSpacing: 1.5, color: '#FFF4DC' }}>
            MÀU ĐỒNG TỬ
          </span>
          <label
            title="Chọn màu tùy ý (Eyedropper)"
            style={{
              width: 38,
              height: 38,
              background: '#2E1E15',
              border: '1.5px solid #D4AE66',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
            }}
          >
            <img src="/assets/icons/icon_creator_eyedropper.png" alt="Picker" style={{ width: 22, height: 22 }} />
            <input
              type="color"
              value={creator.irisColor}
              onChange={(e) => setCreator((c) => ({ ...c, irisColor: e.target.value }))}
              style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
            />
          </label>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 8, marginBottom: 38 }}>
          {EYE_COLOR_SWATCHES.map((hex) => {
            const active = creator.irisColor.toLowerCase() === hex.toLowerCase();
            return (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  sfx.click();
                  setCreator((c) => ({ ...c, irisColor: hex }));
                }}
                style={{
                  height: 50,
                  background: hex,
                  border: active ? '3px solid #FFF2C6' : '2px solid #352116',
                  boxShadow: active ? '0 0 14px rgba(255, 240, 190, 0.9)' : 'inset 0 2px 5px rgba(0,0,0,0.35)',
                  cursor: 'pointer',
                  transition: 'transform 100ms ease',
                  transform: active ? 'scale(1.06)' : 'scale(1)',
                }}
              />
            );
          })}
        </div>

        {/* 3 Sliders */}
        {[
          { label: 'ĐỘ SÁNG', key: 'brightness' as const, val: creator.brightness },
          { label: 'ĐỘ BÃO HÒA', key: 'saturation' as const, val: creator.saturation },
          { label: 'KÍCH THƯỚC', key: 'irisSize' as const, val: creator.irisSize },
        ].map((sl) => (
          <div key={sl.key} style={{ marginBottom: 22 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 19, color: '#FFF4DC' }}>
              <span>{sl.label}</span>
              <span style={{ fontFamily: 'var(--k-font-num)', fontWeight: 700 }}>{sl.val}</span>
            </div>
            <KaitoraSlider
              value={sl.val}
              onChange={(v) => setCreator((c) => ({ ...c, [sl.key]: v }))}
            />
          </div>
        ))}

        {/* Confirm CTA */}
        <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'center' }}>
          <GameButton
            variant="cta_primary"
            width={408}
            height={102}
            fontSize={29}
            onClick={() => {
              sfx.upgrade();
              pushToast('Đã tạo diện mạo nhân vật thành công! Tiến vào sảnh anh hùng.', 'success');
              navigate('character', false);
            }}
          >
            TẠO NHÂN VẬT
          </GameButton>
        </div>
      </div>
    </div>
  );
};
