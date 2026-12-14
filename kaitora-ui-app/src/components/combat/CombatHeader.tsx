import type { HeroData, RealmData } from '../../data/gameData';
import { ArenaDial } from './ArenaDial';
import './combatHeader.css';

export interface ActiveBuff {
  id: string;
  label: string;
  icon: string;
  color: string;
  remainingSec: number;
}

interface HeaderProps {
  hero: HeroData;
  realm: RealmData;
  hp: number;
  mp: number;
  combo: number;
  buffs: ActiveBuff[];
  bossHp: number;
  bossMax: number;
  stagger: number;
  showMinimap: boolean;
  questsOpen: boolean;
  onToggleQuests: () => void;
  onPause: () => void;
}

function Gauge({ kind, label, value, max, numbers = false }: {
  kind: 'hp' | 'mp' | 'life' | 'break';
  label: string;
  value: number;
  max: number;
  numbers?: boolean;
}) {
  const amount = Math.min(1, Math.max(0, value / max));
  return (
    <div className={`combat-gauge gauge-${kind}`} role="meter" aria-label={label}
      aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <div className="gauge-track">
        <div className="gauge-fill" style={{ transform: `scaleX(${amount})` }} />
        {kind === 'life' && [25, 50, 75].map(tick => (
          <i key={tick} style={{ left: tick + '%' }} />
        ))}
      </div>
      {numbers && <span>{value.toLocaleString('vi-VN')} / {max.toLocaleString('vi-VN')}</span>}
    </div>
  );
}

export function CombatHeader({
  hero, realm, hp, mp, combo, buffs, bossHp, bossMax, stagger,
  showMinimap, questsOpen, onToggleQuests, onPause,
}: HeaderProps) {
  return (
    <div className="combat-header">
      <div className="combat-player">
        <div className="combat-avatar"><img src={hero.avatar} alt="" /></div>
        <div className="combat-name">{hero.name}<small>Lv. {hero.level}</small></div>
        <Gauge kind="hp" label="Sinh lực" value={hp} max={hero.maxHp} numbers />
        <Gauge kind="mp" label="Nội lực" value={mp} max={hero.maxMp} numbers />
        <div className="combat-buffs">
          {buffs.map(b => (
            <span key={b.id} className="combat-effect" tabIndex={0} role="img" aria-label={b.label + ', còn ' + b.remainingSec + ' giây'}>
              <i style={{ borderColor: b.color }}><img src={b.icon} alt="" /></i>
              {b.remainingSec}s
              <span className="combat-tip">{b.label}</span>
            </span>
          ))}
          {combo > 1 && <strong key={combo}>{combo} HIT</strong>}
        </div>
        <button type="button" className="combat-quest-toggle" aria-expanded={questsOpen}
          aria-controls="combat-quests" onClick={onToggleQuests}>
          <img src="/assets/hud/hud_quest_icon_torii.png" alt="" />
          Nhiệm vụ<i />
        </button>
      </div>

      <div className="combat-boss" tabIndex={0}>
        <div className="boss-name">{realm.bossName}</div>
        <div className="boss-rail">
          <svg className="boss-finials" viewBox="0 0 728 44" aria-hidden="true">
            <defs>
              <linearGradient id="gilt" x2="0" y2="1">
                <stop stopColor="#fff4c6" /><stop offset=".4" stopColor="#c78f4c" />
                <stop offset=".75" stopColor="#805022" /><stop offset="1" stopColor="#ffdb85" />
              </linearGradient>
              <g id="finial" fill="#301719" stroke="url(#gilt)" strokeWidth="2">
                <path d="M0 5L22 8L46 32H86L73 38H39Z" />
                <path d="M9 12L21 1L33 12L21 23Z" />
                <path d="M16 12L21 6L26 12L21 18Z" fill="#ffd279" stroke="none" />
                <path d="M42 29H120L129 35H55Z" fill="url(#gilt)" stroke="none" />
              </g>
            </defs>
            <use href="#finial" />
            <use href="#finial" transform="translate(728 0) scale(-1 1)" />
          </svg>
          <Gauge kind="life" label={realm.bossName} value={bossHp} max={bossMax} />
          <Gauge kind="break" label="Thanh choáng" value={stagger} max={100} />
        </div>
        <img className="boss-crest" src={realm.victoryCrest} alt="" />
        <span className="combat-tip">
          {realm.bossTitle} · {bossHp.toLocaleString('vi-VN')} / {bossMax.toLocaleString('vi-VN')}
        </span>
      </div>

      <div className="combat-navigation">
        {showMinimap && (
          <div className="combat-map">
            <ArenaDial />
            <span>{realm.name}</span>
          </div>
        )}
        <button type="button" className="combat-pause" aria-label="Tạm dừng trận đấu"
          title="Tạm dừng (Esc)" onClick={onPause}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4 2h4v16H4z M12 2h4v16h-4z" fill="currentColor" />
          </svg>
        </button>
      </div>
    </div>
  );
}
