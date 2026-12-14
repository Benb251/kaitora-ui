import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { RealmData } from '../../data/gameData';
import { useGame } from '../../state/gameStore';
import { CurrencyCluster } from '../ScreenHeader';
import { GameButton } from '../GameButton';
import { sfx } from '../../audio/sfx';
import './battleResult.css';

type Outcome = 'victory' | 'defeat';
interface BattleResultProps {
  outcome: Outcome;
  realm: RealmData;
  stats?: { durationSec: number; totalDamage: number; maxCombo: number; hp: number; mp: number };
  onReplay: () => void;
}

export function battleRewards(realm: RealmData, outcome: Outcome) {
  const rate = outcome === 'victory' ? 1 : 0.2;
  const { gold, crystal, shard } = realm.rewards;
  return { gold: Math.round(gold * rate), crystal: Math.round(crystal * rate), shard: Math.round(shard * rate) };
}

const currencies = { gold: 'Vàng', crystal: 'Pha lê', shard: 'Mảnh Ảnh Giới' };
const formatNumber = new Intl.NumberFormat('vi-VN');
const time = (seconds: number) => [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');

function ResultHud({ stats }: Pick<BattleResultProps, 'stats'>) {
  const { selectedHero } = useGame();
  const gauge = (amount: number, max: number) => ({
    clipPath: 'inset(0 ' + (100 - Math.max(0, Math.min(100, amount * 100 / max))) + '% 0 0)',
  });
  return (
    <div className="result-hud">
      <div className="result-vitals" aria-label={selectedHero.name}>
        <img className="result-hp" src="/assets/hud/hud_hp_fill.png" alt="" style={gauge(stats?.hp ?? selectedHero.hp, selectedHero.maxHp)} />
        <img className="result-mp" src="/assets/hud/hud_mp_fill.png" alt="" style={gauge(stats?.mp ?? selectedHero.mp, selectedHero.maxMp)} />
        <img className="result-frame" src="/assets/hud/hud_hp_mp_frame.png" alt="" />
        <img className="result-avatar" src={selectedHero.avatar} alt={selectedHero.name} />
      </div>
      <CurrencyCluster />
    </div>
  );
}

function ResultArt({ outcome, realm }: Pick<BattleResultProps, 'outcome' | 'realm'>) {
  const win = outcome === 'victory';
  const prefix = '/assets/results/' + realm.id + '-' + outcome;
  return (
    <div className="result-art" aria-hidden="true">
      <img className="result-aura" src={prefix + '-aura.webp'} alt="" />
      {win ? <>
        <img className="result-burst" src="/assets/results/burst.webp" alt="" />
        <img className="result-dust" src="/assets/results/stardust.webp" alt="" />
      </> : <>
        <img className="result-mist" src="/assets/results/mist.webp" alt="" />
        <img className="result-cracks" src="/assets/results/fracture.webp" alt="" />
      </>}
      <div className="result-seal">
        <img className="result-band" src={prefix + '-band.webp'} alt="" />
        <img className="result-glint" src="/assets/results/glint.webp" alt="" />
        <img className="result-crest" src={prefix + '-crest.webp'} alt="" />
        <img className="result-lettering" src={prefix + '-title.webp'} alt="" />
      </div>
      {Array.from({ length: win ? 38 : 14 }, (_, i) => (
        <i key={i} style={{ left: (i * 37 % 100) + '%', top: (i * 73 % 97) + '%',
          animationDelay: -(i * 0.71) + 's', animationDuration: 3.8 + i % 5 + 's',
          '--drift': (i % 7 - 3) * 26 + 'px',
        } as CSSProperties} />
      ))}
    </div>
  );
}

export function BattleResultOverlay({ outcome, realm, stats, onReplay }: BattleResultProps) {
  const { navigate } = useGame();
  const [details, setDetails] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const win = outcome === 'victory';
  const rewards = battleRewards(realm, outcome);
  const rank = win ? (stats && stats.maxCombo >= 8 ? 'S' : 'A') : 'C';

  useEffect(() => {
    const id = requestAnimationFrame(() => win ? sfx.victory() : sfx.defeat());
    return () => cancelAnimationFrame(id);
  }, [win]);

  useEffect(() => {
    const el = dialog.current!;
    const previous = document.activeElement as HTMLElement | null;
    const siblings = Array.from(el.parentElement!.children).filter((node): node is HTMLElement =>
      node instanceof HTMLElement && node !== el && !node.inert);
    siblings.forEach(node => { node.inert = true; });
    return () => {
      siblings.forEach(node => { node.inert = false; });
      previous?.focus({ preventScroll: true });
    };
  }, []);

  useEffect(() => {
    const el = dialog.current!;
    el.querySelector<HTMLButtonElement>(details ? '.result-replay' : '.result-next')?.focus({ preventScroll: true });
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.stopPropagation();
        if (!event.repeat) setDetails(value => !value);
      } else if (event.key === 'Tab') {
        const buttons = Array.from(el.querySelectorAll('button'));
        const index = buttons.findIndex(b => b === document.activeElement);
        event.preventDefault();
        buttons[(index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus();
      } else if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
    }
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [details]);

  function toggleDetails() {
    sfx.click();
    setDetails(value => !value);
  }

  return (
    <div className={'battle-result ' + outcome + ' ' + realm.id + (details ? ' has-details' : '')}
      role="dialog" aria-modal="true" aria-label={win ? 'Chiến thắng' : 'Thất bại'} ref={dialog}>
      <img className="result-scene" src={'/assets/results/' + realm.id + '-' + outcome + '-scene.webp'} alt="" fetchPriority="high" />
      <ResultHud stats={stats} />
      <ResultArt outcome={outcome} realm={realm} />
      {!details ? (
        <button type="button" className="result-next" onClick={toggleDetails}>
          <span>Chạm để tiếp tục</span>
        </button>
      ) : (
        <section className="result-details" aria-label="Kết quả trận đấu">
          <h2>{realm.name}</h2>
          <p>{realm.bossName}</p>
          {stats && <dl>
            <div><dt>Thời gian</dt><dd>{time(stats.durationSec)}</dd></div>
            <div><dt>Sát thương</dt><dd>{formatNumber.format(stats.totalDamage)}</dd></div>
            <div><dt>Liên kích cao nhất</dt><dd>×{stats.maxCombo}</dd></div>
            <div><dt>Xếp hạng</dt><dd>{rank}</dd></div>
          </dl>}
          <h3>{stats ? 'Phần thưởng đã nhận' : 'Phần thưởng dự kiến'}</h3>
          <div className="result-rewards">
            {(Object.keys(currencies) as (keyof typeof currencies)[]).map(key => (
              <span key={key} title={currencies[key]}>
                <img src={'/assets/icons/icon_currency_' + key + '.png'} alt={currencies[key]} />
                +{formatNumber.format(rewards[key])}
              </span>
            ))}
          </div>
          <div className="result-actions">
            <GameButton variant="dark_secondary" width={250} height={64} fontSize={21} onClick={() => navigate('character')}>NHÂN VẬT</GameButton>
            <GameButton variant="menu_teal" width={250} height={64} fontSize={21} onClick={() => navigate('enhance')}>CƯỜNG HÓA</GameButton>
            <GameButton variant="cta_primary" className="result-replay" width={290} height={72} fontSize={24} onClick={onReplay}>
              {win ? 'CHIẾN TIẾP' : 'THỬ LẠI'}
            </GameButton>
          </div>
        </section>
      )}
      <button className="result-back" type="button" onClick={details ? toggleDetails : () => navigate('mapselect')}
        aria-label={details ? 'Xem lại kết quả' : 'Về bản đồ'}>
        <img src="/assets/results/back.webp" alt="" />
      </button>
    </div>
  );
}
