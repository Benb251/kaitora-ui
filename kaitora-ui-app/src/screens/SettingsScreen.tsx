import React, { useState } from 'react';
import { DEFAULT_SETTINGS, SettingsConfig, useGame } from '../state/gameStore';
import { ScreenHeader } from '../components/ScreenHeader';
import { GameButton } from '../components/GameButton';
import { sfx } from '../audio/sfx';

type SettingsTab = 'game' | 'hud' | 'graphics' | 'audio' | 'keys' | 'controller';

const SETTINGS_TABS: { id: SettingsTab; label: string }[] = [
  { id: 'game', label: 'TRÒ CHƠI' },
  { id: 'hud', label: 'GIAO DIỆN' },
  { id: 'graphics', label: 'ĐỒ HỌA' },
  { id: 'audio', label: 'ÂM THANH' },
  { id: 'keys', label: 'PHÍM TẮT' },
  { id: 'controller', label: 'TAY CẦM' },
];

const RESOLUTIONS = ['1280 × 720', '1920 × 1080', '2560 × 1440', '3840 × 2160'];
const DISPLAY_MODES = ['Cửa sổ', 'Không viền', 'Toàn màn hình'];
const QUALITIES = ['Thấp', 'Trung bình', 'Cao', 'Cực đại', 'Tùy chỉnh'];
const FILTERS = ['1× (Lọc ba tuyến)', '4× (Dị hướng)', '8× (Dị hướng)', '16× (Dị hướng)'];
const DIFFICULTIES = ['Cốt truyện', 'Cân bằng', 'Ác mộng Ảnh Giới'];

interface InfoSpec {
  title: string;
  desc: string;
  rec: string;
}

const DEFAULT_INFO: Record<SettingsTab, InfoSpec> = {
  game: {
    title: 'THIẾT LẬP TRÒ CHƠI',
    desc: 'Điều chỉnh độ khó chiến đấu, ngôn ngữ hiển thị và các cơ chế hỗ trợ khóa mục tiêu khi giao tranh.',
    rec: 'Cân bằng',
  },
  hud: {
    title: 'HIỂN THỊ GIAO DIỆN',
    desc: 'Tùy biến số sát thương nổi, bản đồ nhỏ, phụ đề cốt truyện và tỉ lệ cụm HUD trong trận đánh.',
    rec: '100% (Chuẩn 16:9)',
  },
  graphics: {
    title: 'CHẤT LƯỢNG ĐỒ HỌA',
    desc: 'Điều chỉnh chất lượng hình ảnh tổng thể của trò chơi. Chất lượng càng cao, phần cứng yêu cầu càng mạnh.',
    rec: 'Cao',
  },
  audio: {
    title: 'ÂM THANH & HIỆU ỨNG',
    desc: 'Cân chỉnh âm lượng tổng, hiệu ứng chiêu thức (WebAudio live), nhạc nền và lời thoại nhân vật.',
    rec: '80% — 85%',
  },
  keys: {
    title: 'PHÍM TẮT CHIẾN ĐẤU',
    desc: 'Bố cục phím chuẩn PC Action RPG. Có thể kết hợp chuột trái/phải và phím số 1–4 để tung kỹ năng nhanh.',
    rec: 'Mặc định PC',
  },
  controller: {
    title: 'HỖ TRỢ TAY CẦM',
    desc: 'Tương thích DualSense / Xbox Controller với rung phản hồi khi đỡ đòn hoặc tung tuyệt kỹ Long Hồn.',
    rec: 'Bật rung & Hỗ trợ ngắm',
  },
};

export const SettingsScreen: React.FC = () => {
  const { settings, applySettings, goBack, pushToast } = useGame();
  const [activeTab, setActiveTab] = useState<SettingsTab>('graphics');
  const [draft, setDraft] = useState<SettingsConfig>(settings);
  const [info, setInfo] = useState<InfoSpec>(DEFAULT_INFO.graphics);

  const isDirty = JSON.stringify(draft) !== JSON.stringify(settings);

  const cycleArr = <T,>(arr: T[], cur: T, dir: -1 | 1): T => {
    const idx = arr.indexOf(cur);
    const next = (idx + dir + arr.length) % arr.length;
    return arr[next];
  };

  // Compute simulated VRAM usage based on render scale & quality
  const qualityMb =
    draft.overallQuality === 'Thấp' ? 420 : draft.overallQuality === 'Trung bình' ? 661 : draft.overallQuality === 'Cao' ? 1480 : 2640;
  const vramUsed = Math.round(qualityMb * (draft.renderScale / 75));
  const vramTotal = 8088;
  const vramPct = Math.min(95, (vramUsed / vramTotal) * 100);

  const renderStepperRow = (
    label: string,
    valueText: string,
    onPrev: () => void,
    onNext: () => void,
    hoverInfo: InfoSpec,
    barFillPct?: number,
    highlightGold?: boolean
  ) => (
    <div
      onMouseEnter={() => setInfo(hoverInfo)}
      style={{
        position: 'relative',
        width: 846,
        height: 74,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 26px 0 32px',
      }}
    >
      <img
        src="/assets/frames_buttons/panel_settings_row.png"
        alt=""
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill', pointerEvents: 'none' }}
      />
      <span style={{ position: 'relative', zIndex: 2, fontSize: 21, color: '#FBF3E0' }}>{label}</span>

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: 368,
          height: 48,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: '#2C1E16',
          border: '1.5px solid #B08B57',
        }}
      >
        <button
          type="button"
          onClick={() => {
            sfx.click();
            onPrev();
          }}
          style={{
            width: 48,
            height: '100%',
            background: '#231710',
            border: 'none',
            borderRight: '1px solid #8A6A3E',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img src="/assets/frames_buttons/stepper_arrow_left.png" alt="<" style={{ height: 22 }} />
        </button>

        <div
          style={{
            position: 'relative',
            flex: 1,
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          {barFillPct !== undefined && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: `${barFillPct}%`,
                background: 'linear-gradient(90deg, rgba(114, 96, 66, 0.78), rgba(148, 128, 86, 0.85))',
                transition: 'width 160ms ease',
              }}
            />
          )}
          <span
            style={{
              position: 'relative',
              zIndex: 2,
              fontSize: 19,
              fontWeight: highlightGold ? 700 : 500,
              color: highlightGold ? '#F2BE54' : '#FBF3E0',
            }}
          >
            {valueText}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            sfx.click();
            onNext();
          }}
          style={{
            width: 48,
            height: '100%',
            background: '#231710',
            border: 'none',
            borderLeft: '1px solid #8A6A3E',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <img src="/assets/frames_buttons/stepper_arrow_right.png" alt=">" style={{ height: 22 }} />
        </button>
      </div>
    </div>
  );

  return (
    <div className="screen-root">
      <img className="screen-bg" src="/assets/characters_maps/bg_washi_clean.png" alt="Settings Washi" />

      <ScreenHeader
        title="CÀI ĐẶT"
        showCurrencies={false}
        helpTitle="HƯỚNG DẪN · CÀI ĐẶT HỆ THỐNG"
        helpBody="Hỗ trợ đầy đủ cả 6 nhóm thiết lập (Trò chơi, Giao diện, Đồ họa, Âm thanh, Phím tắt, Tay cầm). Thay đổi ở tab Âm thanh sẽ áp trực tiếp vào hệ thống WebAudio khi nhấn ÁP DỤNG."
      />

      {/* Top 6-Tab Bar */}
      <div
        style={{
          position: 'absolute',
          left: 500,
          top: 38,
          width: 990,
          height: 62,
          zIndex: 42,
          display: 'grid',
          gridTemplateColumns: 'repeat(6, 1fr)',
          alignItems: 'center',
          padding: '0 24px',
        }}
      >
        <img
          src="/assets/frames_buttons/header_tabbar_frame.png"
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill', pointerEvents: 'none' }}
        />
        {SETTINGS_TABS.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                sfx.tab();
                setActiveTab(t.id);
                setInfo(DEFAULT_INFO[t.id]);
              }}
              style={{
                position: 'relative',
                zIndex: 2,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'var(--k-font-display)',
                fontSize: 20,
                fontWeight: 700,
                letterSpacing: 1.2,
                color: active ? '#FFE28F' : '#E3D4BC',
                textShadow: active ? '0 0 14px rgba(255, 224, 130, 0.85)' : '0 1px 4px rgba(0,0,0,0.6)',
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Subheading */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 146,
          transform: 'translateX(-50%)',
          fontFamily: 'var(--k-font-display)',
          fontSize: 24,
          fontWeight: 700,
          letterSpacing: 2,
          color: '#3D2618',
          zIndex: 20,
        }}
      >
        CÀI ĐẶT {SETTINGS_TABS.find((t) => t.id === activeTab)?.label}
      </div>

      {/* Main Content Container (Rows Left + Scrollbar + Info Card Right) */}
      <div
        style={{
          position: 'absolute',
          left: 240,
          top: 196,
          width: 1446,
          height: 690,
          display: 'flex',
          gap: 18,
          zIndex: 24,
        }}
      >
        {/* Left Rows List */}
        <div style={{ width: 846, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {activeTab === 'graphics' && (
            <>
              {renderStepperRow(
                'Độ phân giải',
                draft.resolution,
                () => setDraft((d) => ({ ...d, resolution: cycleArr(RESOLUTIONS, d.resolution, -1) })),
                () => setDraft((d) => ({ ...d, resolution: cycleArr(RESOLUTIONS, d.resolution, 1) })),
                { title: 'ĐỘ PHÂN GIẢI', desc: 'Thiết lập kích thước khung hình xuất ra màn hình. Khớp độ phân giải gốc của màn hình để chữ tiếng Việt sắc nét nhất.', rec: '1920 × 1080 hoặc 2560 × 1440' }
              )}
              {renderStepperRow(
                'Chế độ hiển thị',
                draft.displayMode,
                () => setDraft((d) => ({ ...d, displayMode: cycleArr(DISPLAY_MODES, d.displayMode, -1) })),
                () => setDraft((d) => ({ ...d, displayMode: cycleArr(DISPLAY_MODES, d.displayMode, 1) })),
                { title: 'CHẾ ĐỘ HIỂN THỊ', desc: 'Toàn màn hình tối ưu độ trễ khung hình; Không viền hỗ trợ chuyển cửa sổ nhanh.', rec: 'Toàn màn hình' }
              )}
              {renderStepperRow(
                'Tỉ lệ độ phân giải kết xuất',
                `${draft.renderScale}%`,
                () => setDraft((d) => ({ ...d, renderScale: Math.max(50, d.renderScale - 5) })),
                () => setDraft((d) => ({ ...d, renderScale: Math.min(150, d.renderScale + 5) })),
                { title: 'TỈ LỆ KẾT XUẤT', desc: 'Tỉ lệ kết xuất 3D nội bộ. Giảm xuống 75% giúp tăng FPS mạnh mà vẫn giữ UI sắc nét 100%.', rec: '100%' },
                Math.min(100, (draft.renderScale / 120) * 100)
              )}
              {renderStepperRow(
                'Bộ nhớ đồ họa',
                `${draft.vramBudget}%`,
                () => setDraft((d) => ({ ...d, vramBudget: Math.max(40, d.vramBudget - 5) })),
                () => setDraft((d) => ({ ...d, vramBudget: Math.min(100, d.vramBudget + 5) })),
                { title: 'NGÂN SÁCH VRAM', desc: 'Giới hạn dung lượng VRAM tối đa dành cho texture 4K và đổ bóng môi trường.', rec: '80%' },
                draft.vramBudget
              )}

              {/* GPU VRAM Telemetry Row */}
              <div
                onMouseEnter={() =>
                  setInfo({
                    title: 'BỘ NHỚ CARD ĐỒ HỌA (VRAM)',
                    desc: 'Ước tính mức tiêu thụ VRAM theo cấu hình hiện tại. Giữ thanh dưới ngưỡng ngân sách để tránh khựng hình.',
                    rec: 'Dưới 80% dung lượng VRAM',
                  })
                }
                style={{
                  position: 'relative',
                  width: 846,
                  height: 74,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0 26px 0 32px',
                }}
              >
                <img
                  src="/assets/frames_buttons/panel_settings_row.png"
                  alt=""
                  style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
                />
                <span style={{ position: 'relative', zIndex: 2, fontSize: 20, color: '#FBF3E0' }}>NVIDIA GeForce GTX 1070</span>
                <div style={{ position: 'relative', zIndex: 2, width: 368 }}>
                  <div style={{ height: 22, background: '#2A1C15', border: '1px solid #B08B57', position: 'relative', overflow: 'hidden' }}>
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${draft.vramBudget}%`,
                        background: 'rgba(155, 136, 118, 0.55)',
                      }}
                    />
                    <div
                      style={{
                        position: 'absolute',
                        left: 0,
                        top: 0,
                        bottom: 0,
                        width: `${vramPct}%`,
                        background: '#F4EFE4',
                        transition: 'width 200ms ease',
                      }}
                    />
                  </div>
                  <div style={{ textAlign: 'center', fontSize: 13, color: '#EADAC0', marginTop: 3 }}>
                    {vramUsed} MB / {vramTotal} MB
                  </div>
                </div>
              </div>

              <div style={{ height: 6 }} />
              {renderStepperRow(
                'Chất lượng đồ họa tổng thể',
                draft.overallQuality,
                () => setDraft((d) => ({ ...d, overallQuality: cycleArr(QUALITIES, d.overallQuality, -1) })),
                () => setDraft((d) => ({ ...d, overallQuality: cycleArr(QUALITIES, d.overallQuality, 1) })),
                DEFAULT_INFO.graphics,
                undefined,
                true
              )}
              {renderStepperRow(
                'Chất lượng vật thể',
                draft.objectQuality,
                () => setDraft((d) => ({ ...d, objectQuality: cycleArr(QUALITIES.slice(0, 4), d.objectQuality, -1) })),
                () => setDraft((d) => ({ ...d, objectQuality: cycleArr(QUALITIES.slice(0, 4), d.objectQuality, 1) })),
                { title: 'CHẤT LƯỢNG VẬT THỂ', desc: 'Quyết định mật độ đa giác, cây anh đào và kiến trúc đền thờ ở khoảng cách xa.', rec: 'Cao' }
              )}
              {renderStepperRow(
                'Chất lượng bề mặt',
                draft.textureFiltering,
                () => setDraft((d) => ({ ...d, textureFiltering: cycleArr(FILTERS, d.textureFiltering, -1) })),
                () => setDraft((d) => ({ ...d, textureFiltering: cycleArr(FILTERS, d.textureFiltering, 1) })),
                { title: 'LỌC BỀ MẶT', desc: 'Cải thiện độ sắc nét bề mặt đá, bậc thang và họa tiết khi nhìn nghiêng.', rec: '8× (Dị hướng)' }
              )}
            </>
          )}

          {activeTab === 'game' && (
            <>
              {renderStepperRow(
                'Độ khó chiến đấu',
                draft.difficulty,
                () => setDraft((d) => ({ ...d, difficulty: cycleArr(DIFFICULTIES, d.difficulty, -1) })),
                () => setDraft((d) => ({ ...d, difficulty: cycleArr(DIFFICULTIES, d.difficulty, 1) })),
                DEFAULT_INFO.game,
                undefined,
                true
              )}
              {renderStepperRow(
                'Ngôn ngữ giao diện',
                draft.language,
                () => setDraft((d) => ({ ...d, language: d.language === 'Tiếng Việt' ? 'English' : 'Tiếng Việt' })),
                () => setDraft((d) => ({ ...d, language: d.language === 'Tiếng Việt' ? 'English' : 'Tiếng Việt' })),
                { title: 'NGÔN NGỮ', desc: 'Hỗ trợ bản địa hóa đầy đủ tiếng Việt có dấu chuẩn serif cổ điển và tiếng Anh.', rec: 'Tiếng Việt' }
              )}
              {renderStepperRow(
                'Tự động khóa mục tiêu',
                draft.autoLockTarget ? 'Bật' : 'Tắt',
                () => setDraft((d) => ({ ...d, autoLockTarget: !d.autoLockTarget })),
                () => setDraft((d) => ({ ...d, autoLockTarget: !d.autoLockTarget })),
                { title: 'KHÓA MỤC TIÊU', desc: 'Tự động hướng góc nhìn về Boss gần nhất khi thi triển kỹ năng chủ động.', rec: 'Bật' }
              )}
              {renderStepperRow(
                'Rung camera khi chí mạng',
                draft.cameraShake ? 'Bật' : 'Tắt',
                () => setDraft((d) => ({ ...d, cameraShake: !d.cameraShake })),
                () => setDraft((d) => ({ ...d, cameraShake: !d.cameraShake })),
                { title: 'RUNG CAMERA', desc: 'Tạo cảm giác va chạm mạnh mẽ khi tung Kiếm Hành Quyết hoặc đánh Boss.', rec: 'Bật' }
              )}
            </>
          )}

          {activeTab === 'hud' && (
            <>
              {renderStepperRow(
                'Hiển thị số sát thương nổi',
                draft.showDamageNumbers ? 'Bật' : 'Tắt',
                () => setDraft((d) => ({ ...d, showDamageNumbers: !d.showDamageNumbers })),
                () => setDraft((d) => ({ ...d, showDamageNumbers: !d.showDamageNumbers })),
                DEFAULT_INFO.hud,
                undefined,
                true
              )}
              {renderStepperRow(
                'Bản đồ nhỏ (Minimap)',
                draft.showMinimap ? 'Bật' : 'Tắt',
                () => setDraft((d) => ({ ...d, showMinimap: !d.showMinimap })),
                () => setDraft((d) => ({ ...d, showMinimap: !d.showMinimap })),
                { title: 'BẢN ĐỒ NHỎ', desc: 'Hiển thị la bàn và vị trí Boss / điểm nhiệm vụ ở góc trên phải màn chiến đấu.', rec: 'Bật' }
              )}
              {renderStepperRow(
                'Phụ đề cốt truyện',
                draft.showSubtitles ? 'Bật' : 'Tắt',
                () => setDraft((d) => ({ ...d, showSubtitles: !d.showSubtitles })),
                () => setDraft((d) => ({ ...d, showSubtitles: !d.showSubtitles })),
                { title: 'PHỤ ĐỀ CỐT TRUYỆN', desc: 'Hiện thanh phụ đề vàng/ngọc ở đáy màn hình khi các nhân vật đối thoại trong trận.', rec: 'Bật' }
              )}
              {renderStepperRow(
                'Tỉ lệ kích thước HUD',
                `${draft.hudScale}%`,
                () => setDraft((d) => ({ ...d, hudScale: Math.max(80, d.hudScale - 5) })),
                () => setDraft((d) => ({ ...d, hudScale: Math.min(120, d.hudScale + 5) })),
                { title: 'TỈ LỆ HUD', desc: 'Điều chỉnh kích thước thanh máu và cụm kỹ năng cho màn hình lớn hoặc Ultrawide.', rec: '100%' },
                ((draft.hudScale - 70) / 60) * 100
              )}
            </>
          )}

          {activeTab === 'audio' && (
            <>
              {renderStepperRow(
                'Âm lượng tổng (Master)',
                `${draft.masterVolume}%`,
                () => setDraft((d) => ({ ...d, masterVolume: Math.max(0, d.masterVolume - 10) })),
                () => setDraft((d) => ({ ...d, masterVolume: Math.min(100, d.masterVolume + 10) })),
                DEFAULT_INFO.audio,
                draft.masterVolume,
                true
              )}
              {renderStepperRow(
                'Hiệu ứng giao diện & chiêu thức (SFX)',
                `${draft.sfxVolume}%`,
                () => setDraft((d) => ({ ...d, sfxVolume: Math.max(0, d.sfxVolume - 10) })),
                () => setDraft((d) => ({ ...d, sfxVolume: Math.min(100, d.sfxVolume + 10) })),
                { title: 'HIỆU ỨNG SFX', desc: 'Điều chỉnh âm thanh đàn koto, trống taiko, cường hóa và chiêu thức.', rec: '85%' },
                draft.sfxVolume
              )}
              {renderStepperRow(
                'Nhạc nền (BGM)',
                `${draft.musicVolume}%`,
                () => setDraft((d) => ({ ...d, musicVolume: Math.max(0, d.musicVolume - 10) })),
                () => setDraft((d) => ({ ...d, musicVolume: Math.min(100, d.musicVolume + 10) })),
                { title: 'NHẠC NỀN', desc: 'Âm lượng nhạc giao hưởng Á Đông theo từng vùng đất.', rec: '70%' },
                draft.musicVolume
              )}
              {renderStepperRow(
                'Lời thoại nhân vật',
                `${draft.voiceVolume}%`,
                () => setDraft((d) => ({ ...d, voiceVolume: Math.max(0, d.voiceVolume - 10) })),
                () => setDraft((d) => ({ ...d, voiceVolume: Math.min(100, d.voiceVolume + 10) })),
                { title: 'LỜI THOẠI', desc: 'Âm lượng lồng tiếng trong hoạt cảnh và hội thoại Lore.', rec: '90%' },
                draft.voiceVolume
              )}
            </>
          )}

          {activeTab === 'keys' && (
            <>
              {[
                ['Đánh thường / Liên kích', 'Chuột trái / J'],
                ['Kỹ năng 1 — Kiếm Hành Quyết', 'Phím 1 / Q'],
                ['Kỹ năng 2 — Tam Đao Luân Hồi', 'Phím 2 / E'],
                ['Kỹ năng 3 — Thủy Triều Phá', 'Phím 3 / R'],
                ['Tuyệt kỹ — Định Mệnh Xúc Xắc', 'Phím 4 / F'],
                ['Dùng Vật phẩm nhanh (Quick-Slot)', 'Z / X / C'],
                ['Tạm dừng / Menu Chiến đấu', 'ESC'],
              ].map(([action, keybind]) => (
                <div
                  key={action}
                  onMouseEnter={() => setInfo(DEFAULT_INFO.keys)}
                  style={{
                    position: 'relative',
                    width: 846,
                    height: 74,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '0 32px',
                  }}
                >
                  <img
                    src="/assets/frames_buttons/panel_settings_row.png"
                    alt=""
                    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
                  />
                  <span style={{ position: 'relative', zIndex: 2, fontSize: 20, color: '#FBF3E0' }}>{action}</span>
                  <span
                    style={{
                      position: 'relative',
                      zIndex: 2,
                      padding: '8px 24px',
                      background: '#2B1D15',
                      border: '1.5px solid #D4AE66',
                      color: '#FFE296',
                      fontFamily: 'var(--k-font-num)',
                      fontSize: 17,
                      fontWeight: 700,
                    }}
                  >
                    {keybind}
                  </span>
                </div>
              ))}
            </>
          )}

          {activeTab === 'controller' && (
            <>
              {renderStepperRow(
                'Rung phản hồi (Haptic / Vibration)',
                draft.vibration ? 'Bật' : 'Tắt',
                () => setDraft((d) => ({ ...d, vibration: !d.vibration })),
                () => setDraft((d) => ({ ...d, vibration: !d.vibration })),
                DEFAULT_INFO.controller,
                undefined,
                true
              )}
              {renderStepperRow(
                'Đảo trục Y camera',
                draft.invertCameraY ? 'Đảo ngược' : 'Chuẩn',
                () => setDraft((d) => ({ ...d, invertCameraY: !d.invertCameraY })),
                () => setDraft((d) => ({ ...d, invertCameraY: !d.invertCameraY })),
                { title: 'TRỤC CAMERA', desc: 'Đảo ngược hướng xoay dọc của cần Analog phải.', rec: 'Chuẩn' }
              )}
              {renderStepperRow(
                'Hỗ trợ xoay hướng đánh (Aim Assist)',
                draft.aimAssist ? 'Bật' : 'Tắt',
                () => setDraft((d) => ({ ...d, aimAssist: !d.aimAssist })),
                () => setDraft((d) => ({ ...d, aimAssist: !d.aimAssist })),
                { title: 'HỖ TRỢ NGẮM', desc: 'Tự căn góc tung chiêu cho tay cầm PlayStation và Xbox.', rec: 'Bật' }
              )}
            </>
          )}
        </div>

        {/* Vertical Scrollbar Track & Thumb */}
        <div style={{ position: 'relative', width: 14, height: '100%' }}>
          <img src="/assets/frames_buttons/scrollbar_track.png" alt="" style={{ width: '100%', height: '100%', objectFit: 'fill' }} />
          <img
            src="/assets/frames_buttons/scrollbar_thumb.png"
            alt=""
            style={{ position: 'absolute', left: 2, top: 8, width: 10, height: 112, objectFit: 'fill' }}
          />
        </div>

        {/* Right Info & Graphics Preview Panel */}
        <div
          style={{
            position: 'relative',
            flex: 1,
            height: '100%',
            padding: '44px 36px 32px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <img
            src="/assets/frames_buttons/panel_settings_info.png"
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill', pointerEvents: 'none' }}
          />

          <div
            style={{
              position: 'relative',
              zIndex: 2,
              fontFamily: 'var(--k-font-display)',
              fontSize: 30,
              fontWeight: 700,
              letterSpacing: 1.5,
              color: '#FFF6E0',
            }}
          >
            {info.title}
          </div>

          <p
            style={{
              position: 'relative',
              zIndex: 2,
              fontSize: 19,
              lineHeight: 1.55,
              color: '#EFE2C6',
              margin: '18px 0 22px',
            }}
          >
            {info.desc}
          </p>

          <div style={{ position: 'relative', zIndex: 2, fontSize: 19, color: '#EFE2C6' }}>
            Khuyến nghị: <strong style={{ color: '#F2BE54' }}>{info.rec}</strong>
          </div>

          <img
            src="/assets/characters_maps/settings_graphics_preview.png"
            alt="KAITORA Visual Preview"
            style={{
              position: 'relative',
              zIndex: 2,
              marginTop: 'auto',
              maxWidth: '96%',
              maxHeight: 365,
              objectFit: 'contain',
              filter:
                draft.overallQuality === 'Thấp'
                  ? 'blur(1px) saturate(0.8)'
                  : draft.overallQuality === 'Cực đại'
                  ? 'contrast(1.08) saturate(1.15)'
                  : 'none',
              transition: 'filter 200ms ease',
            }}
          />
        </div>
      </div>

      {/* Bottom Action Bar: ĐẶT LẠI | HỦY | ÁP DỤNG */}
      <div
        style={{
          position: 'absolute',
          left: 240,
          right: 234,
          bottom: 58,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          zIndex: 28,
        }}
      >
        <GameButton
          variant="dark_secondary"
          width={276}
          height={72}
          fontSize={23}
          onClick={() => {
            setDraft(DEFAULT_SETTINGS);
            pushToast('Đã khôi phục thông số mặc định (nhấn ÁP DỤNG để lưu).', 'info');
          }}
        >
          ĐẶT LẠI
        </GameButton>

        <div style={{ display: 'flex', gap: 22 }}>
          <GameButton
            variant="dark_secondary"
            width={276}
            height={72}
            fontSize={23}
            onClick={() => {
              setDraft(settings);
              goBack();
            }}
          >
            HỦY
          </GameButton>
          <GameButton
            variant="gold_confirm"
            width={276}
            height={72}
            fontSize={23}
            disabled={!isDirty}
            onClick={() => applySettings(draft)}
          >
            ÁP DỤNG
          </GameButton>
        </div>
      </div>
    </div>
  );
};
