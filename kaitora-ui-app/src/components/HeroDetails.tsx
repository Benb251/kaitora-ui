import { sfx } from '../audio/sfx';
import { useGame } from '../state/gameStore';
import { HeroSignature } from './HeroSignature';
import { GameButton } from './GameButton';
import './heroDetails.css';

const statSymbols = {
  str: 'M3 2l4 1 12 12-4 4L3 7zM3 2l13 14m-5 5 10-10m-4 6 5 5',
  vit: 'M12 21C9 18 2 14 2 8a5.3 5.3 0 0 1 10-2 5.3 5.3 0 0 1 10 2c0 6-7 10-10 13ZM4 12h5l2-4 2 7 2-3h5',
  int: 'M12 2Q3 12 12 20 21 12 12 2ZM7 10 2 8q0 11 10 12 10-1 10-12l-5 2M12 14v6',
  def: 'M12 2 3 5v5q0 7 9 12 9-5 9-12V5zM12 6l5 2v3q0 3-5 6z',
};

export function HeroDetails({ onUpgrade }: { onUpgrade: () => void }) {
  const { selectedHero: hero, navigate } = useGame();
  const s = hero.stats;
  const rows = [
    ['str', 'SỨC MẠNH', s.str, s.strBonus],
    ['vit', 'THỂ CHẤT', s.vit, s.vitBonus],
    ['int', 'TRÍ TUỆ', s.int, s.intBonus],
    ['def', 'PHÒNG THỦ', s.def, s.defBonus],
  ] as const;

  return (
    <section className="hero-details" aria-label="Thông tin nhân vật">
      <div className="hero-identity" key={hero.id}>
        <HeroSignature id={hero.id} name={hero.name} />
        <span className="hero-level" key={hero.level}>Lv. {hero.level}</span>
      </div>
      <div className="hero-subtitle">{hero.subtitle}<span>{hero.titleRole}</span></div>
      <div key={hero.id + '-' + hero.level} className="hero-stats">
        <div className="character-stat-row character-stat-head">
          <span /><span>Gốc</span><span>Cộng thêm</span><span>Tổng</span>
        </div>
        {rows.map(([id, label, base, bonus]) => (
          <div className="character-stat-row" key={id}>
            <span><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true"><path d={statSymbols[id]} /></svg>{label}</span>
            <span>{base}</span><span>+{bonus}</span><strong>{base + bonus}</strong>
          </div>
        ))}
      </div>
      <h3 className="hero-skills-heading">KỸ NĂNG</h3>
      <div className="hero-skills">
        {hero.skillGlyphs.map((glyph, index) => (
          <button key={glyph} type="button" title="Mở Cây Kỹ Năng" aria-label={'Kỹ năng ' + (index + 1) + ' · Mở Cây Kỹ Năng'}
            onMouseEnter={() => sfx.hover()}
            onClick={() => { sfx.click(); navigate('skilltree', false); }}>
            <img src={glyph} alt="" />
          </button>
        ))}
      </div>
      <GameButton className="hero-upgrade" variant="cta_primary" width={462} height={112} fontSize={36} onClick={onUpgrade}>
        NÂNG CẤP
      </GameButton>
      <div className="hero-price">
        <img src="/assets/icons/icon_currency_gold.png" alt="Vàng" />
        <strong>4.500</strong> <span>+1 Điểm Kỹ Năng</span>
      </div>
    </section>
  );
}
