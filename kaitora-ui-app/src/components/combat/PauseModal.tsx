import React from 'react';
import { useGame } from '../../state/gameStore';
import { GameButton } from '../GameButton';

interface PauseModalProps {
  realmName: string;
  onResume: () => void;
  onRestart?: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({ realmName, onResume, onRestart }) => {
  const { navigate } = useGame();

  return (
    <div className="modal-backdrop" onClick={onResume}>
      <div
        className="modal-card"
        style={{ width: 520, padding: '36px 42px 34px' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            fontFamily: 'var(--k-font-display)',
            fontSize: 34,
            fontWeight: 700,
            letterSpacing: 3,
            color: '#F5D993',
          }}
        >
          TẠM DỪNG
        </div>
        <div style={{ fontSize: 16, color: '#CDBB98', marginTop: 4, marginBottom: 14 }}>{realmName}</div>
        <img
          src="/assets/frames_buttons/divider_gold_ornament.png"
          alt=""
          style={{ width: '92%', height: 'auto', marginBottom: 22 }}
        />

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 13 }}>
          <GameButton variant="menu_active" width={340} height={64} fontSize={22} onClick={onResume}>
            TIẾP TỤC CHIẾN ĐẤU
          </GameButton>
          {onRestart && <GameButton variant="menu_teal" width={340} height={58} fontSize={20} onClick={onRestart}>
            CHƠI LẠI TRẬN NÀY
          </GameButton>}
          <GameButton variant="menu_teal" width={340} height={58} fontSize={20} onClick={() => navigate('character')}>
            NHÂN VẬT & TRANG BỊ
          </GameButton>
          <GameButton variant="menu_teal" width={340} height={58} fontSize={20} onClick={() => navigate('settings')}>
            CÀI ĐẶT HỆ THỐNG
          </GameButton>
          <GameButton variant="dark_secondary" width={340} height={56} fontSize={19} onClick={() => navigate('title')}>
            VỀ MÀN HÌNH CHÍNH
          </GameButton>
        </div>
      </div>
    </div>
  );
};
