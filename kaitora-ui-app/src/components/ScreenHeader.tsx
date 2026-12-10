import React from 'react';
import { useGame } from '../state/gameStore';
import { GameButton } from './GameButton';

interface ScreenHeaderProps {
  title: string;
  helpTitle?: string;
  helpBody?: string;
  showCurrencies?: boolean;
  onBack?: () => void;
  bannerWidth?: number;
}

export const CurrencyCluster: React.FC<{ style?: React.CSSProperties }> = ({ style }) => {
  const { gold, crystal, shard } = useGame();
  const fmt = (n: number, minDigits = 6) => String(n).padStart(minDigits, '0');

  return (
    <div className="header-currencies" style={style}>
      <div className="currency-pill" title="Vàng — Dùng nâng cấp nhân vật & giao dịch">
        <img className="currency-pill-bg" src="/assets/hud/currency_pill_gold.png" alt="" />
        <img className="currency-pill-icon" src="/assets/icons/icon_currency_gold.png" alt="Gold" />
        <span className="currency-pill-val">{gold}</span>
      </div>
      <div className="currency-pill" title="Pha Lê Linh Hồn — Dùng cường hóa trang bị">
        <img className="currency-pill-bg" src="/assets/hud/currency_pill_crystal.png" alt="" />
        <img className="currency-pill-icon" src="/assets/icons/icon_currency_crystal.png" alt="Crystal" />
        <span className="currency-pill-val">{crystal}</span>
      </div>
      <div className="currency-pill" title="Mảnh Ảnh Giới — Nguyên liệu cổ ngữ hiếm">
        <img className="currency-pill-bg" src="/assets/hud/currency_pill_shard.png" alt="" />
        <img className="currency-pill-icon" src="/assets/icons/icon_currency_shard.png" alt="Shard" />
        <span className="currency-pill-val">{fmt(shard, 6)}</span>
      </div>
    </div>
  );
};

export const ScreenHeader: React.FC<ScreenHeaderProps> = ({
  title,
  helpTitle,
  helpBody,
  showCurrencies = true,
  onBack,
  bannerWidth = 356,
}) => {
  const { goBack, openHelp } = useGame();

  return (
    <div className="screen-header">
      <div className="header-left">
        <div
          className="header-banner"
          style={{ width: bannerWidth }}
          onClick={() => (onBack ? onBack() : goBack())}
          title="Quay lại (ESC)"
        >
          <img className="header-banner-img" src="/assets/frames_buttons/header_banner_frame.png" alt="" />
          <img className="header-back-crest" src="/assets/frames_buttons/header_back_crest.png" alt="Back" />
          <span className="header-title-text">{title}</span>
        </div>

        <GameButton
          variant="help_diamond"
          width={62}
          height={64}
          title="Hướng dẫn màn hình"
          onClick={() =>
            openHelp(
              helpTitle || `HƯỚNG DẪN · ${title}`,
              helpBody ||
                'Nhấn vào biểu tượng sóng vàng bên trái hoặc phím ESC để quay lại màn hình trước. Mọi thao tác nâng cấp và tiêu hao tài nguyên đều được đồng bộ tức thì.'
            )
          }
        />
      </div>

      {showCurrencies && <CurrencyCluster />}
    </div>
  );
};
