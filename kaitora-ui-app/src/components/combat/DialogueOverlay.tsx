import React, { useEffect, useState } from 'react';
import { sfx } from '../../audio/sfx';

interface DialogueLine {
  speaker: string;
  portrait: string;
  segments: { text: string; highlight?: boolean }[];
}

const DIALOGUE_SCRIPT: DialogueLine[] = [
  {
    speaker: 'Yukina',
    portrait: '/assets/characters_maps/char_yukina_bust.png',
    segments: [
      { text: 'Ẩn mình trong bóng tối, tạo phân thân đánh lạc hướng và dịch chuyển ngắn giữa những vùng bóng râm. ' },
      { text: 'Chiêu Ảnh Bộ', highlight: true },
      {
        text: ' giúp tiếp cận hoặc rút lui gần như không để lại dấu vết. Một gian điện bị đóng kín, đầy bài vị không còn tên, có thể biểu đạt mặc cảm vì từng im lặng trước bất công.',
      },
    ],
  },
  {
    speaker: 'Yukina',
    portrait: '/assets/characters_maps/char_yukina_bust.png',
    segments: [
      { text: 'Oriha đã mang bằng chứng rời khỏi ' },
      { text: 'Vô Danh Cựu Cung', highlight: true },
      { text: ' để tìm trợ giúp, nhưng bị hộ vệ Ảnh Giới phát hiện. ' },
      { text: 'Ayame', highlight: true },
      { text: ' — nữ quan nắm giữ cấm thuật tách ký ức — bị triều đình ép buộc phải phản bội Kagetsura.' },
    ],
  },
  {
    speaker: 'Yukina',
    portrait: '/assets/characters_maps/char_yukina_bust.png',
    segments: [
      { text: 'Nếu ngươi đã sẵn sàng phá vỡ kết giới tại ' },
      { text: 'Tàng Ty Viện', highlight: true },
      { text: ', hãy giữ chặt ấn Long Hồn và tung ' },
      { text: 'Kiếm Hành Quyết', highlight: true },
      { text: ' ngay khi Boss mở giáp!' },
    ],
  },
];

interface DialogueOverlayProps {
  onClose: () => void;
}

export const DialogueOverlay: React.FC<DialogueOverlayProps> = ({ onClose }) => {
  const [lineIdx, setLineIdx] = useState(0);
  const [charCount, setCharCount] = useState(0);

  const current = DIALOGUE_SCRIPT[lineIdx];
  const fullText = current.segments.map((s) => s.text).join('');
  const isComplete = charCount >= fullText.length;

  useEffect(() => {
    setCharCount(0);
  }, [lineIdx]);

  useEffect(() => {
    if (isComplete) return;
    const timer = window.setInterval(() => {
      setCharCount((c) => Math.min(fullText.length, c + 2));
    }, 20);
    return () => clearInterval(timer);
  }, [fullText.length, isComplete]);

  const advance = () => {
    if (!isComplete) {
      setCharCount(fullText.length);
      sfx.hover();
      return;
    }
    sfx.click();
    if (lineIdx + 1 < DIALOGUE_SCRIPT.length) {
      setLineIdx((i) => i + 1);
    } else {
      onClose();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        advance();
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        sfx.back();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // Render typewriter slice preserving orange highlights
  let remaining = charCount;
  const renderedSegments = current.segments.map((seg, i) => {
    if (remaining <= 0) return null;
    const slice = seg.text.slice(0, remaining);
    remaining -= slice.length;
    return (
      <span
        key={i}
        style={{
          color: seg.highlight ? '#C55226' : '#3D2618',
          fontWeight: seg.highlight ? 700 : 500,
        }}
      >
        {slice}
      </span>
    );
  });

  return (
    <div
      onClick={advance}
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 75,
        background: 'rgba(18, 22, 34, 0.42)',
        backdropFilter: 'blur(7px)',
        cursor: 'pointer',
        animation: 'screenFadeIn 220ms ease forwards',
      }}
    >
      {/* Skip button top-right */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          sfx.back();
          onClose();
        }}
        style={{
          position: 'absolute',
          top: 44,
          right: 54,
          padding: '8px 20px',
          background: 'rgba(34, 21, 14, 0.85)',
          border: '1.5px solid #D4AE66',
          color: '#F5D993',
          fontFamily: 'var(--k-font-display)',
          fontSize: 18,
          fontWeight: 700,
          letterSpacing: 1.5,
          cursor: 'pointer',
          zIndex: 5,
        }}
      >
        BỎ QUA (ESC)
      </button>

      {/* Character Bust Portrait Left (matching ui ux 6.png) */}
      <img
        src={current.portrait}
        alt={current.speaker}
        className="anim-breath"
        style={{
          position: 'absolute',
          left: 64,
          bottom: 0,
          height: 920,
          width: 'auto',
          zIndex: 3,
          filter: 'drop-shadow(10px 14px 32px rgba(10, 6, 4, 0.65))',
          pointerEvents: 'none',
        }}
      />

      {/* Bottom Parchment Dialogue Panel */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 302,
          zIndex: 2,
        }}
      >
        <img
          src="/assets/frames_buttons/panel_dialogue_box.png"
          alt=""
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
        />

        {/* Speaker Nameplate Ribbon */}
        <div
          style={{
            position: 'absolute',
            left: 706,
            top: 44,
            width: 710,
            height: 70,
            display: 'flex',
            alignItems: 'center',
            paddingLeft: 26,
            zIndex: 4,
          }}
        >
          <img
            src="/assets/frames_buttons/banner_dialogue_name.png"
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
          />
          <span
            style={{
              position: 'relative',
              zIndex: 2,
              fontFamily: 'var(--k-font-calligraphy)',
              fontSize: 48,
              fontWeight: 700,
              color: '#FFF6DE',
              textShadow: '0 2px 6px rgba(52, 26, 10, 0.65)',
            }}
          >
            {current.speaker}
          </span>
        </div>

        {/* Typewriter Lore Text */}
        <div
          style={{
            position: 'absolute',
            left: 724,
            top: 130,
            width: 1020,
            fontSize: 22,
            lineHeight: 1.56,
            zIndex: 4,
          }}
        >
          {renderedSegments}
        </div>

        {/* Step Counter & Animated Next Arrow */}
        <div
          style={{
            position: 'absolute',
            right: 48,
            bottom: 34,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            zIndex: 4,
          }}
        >
          <span style={{ fontSize: 15, color: '#6E523C', fontWeight: 700 }}>
            {lineIdx + 1} / {DIALOGUE_SCRIPT.length} · {isComplete ? 'Nhấn để tiếp tục' : 'Đang hiển thị...'}
          </span>
          <img
            src="/assets/frames_buttons/icon_dialogue_next.png"
            alt="Next"
            className="anim-float"
            style={{ width: 66, height: 'auto', opacity: isComplete ? 1 : 0.4 }}
          />
        </div>
      </div>
    </div>
  );
};
