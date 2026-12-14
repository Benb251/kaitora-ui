import { useEffect, useState } from 'react';
import { useGame } from '../state/gameStore';
import { INITIAL_HEROES, REALMS } from '../data/gameData';
import { CombatHeader } from '../components/combat/CombatHeader';
import { StaticCombatHud } from '../components/combat/StaticCombatHud';
import { BattleResultOverlay } from '../components/combat/BattleResultOverlay';
import { PauseModal } from '../components/combat/PauseModal';
import './combat.css';

const akihiro = INITIAL_HEROES.find(hero => hero.id === 'akihiro')!;
const spiderRealm = REALMS.find(realm => realm.id === 'spider')!;

function CinematicCombat() {
  const { settings, helpModal, rollCombatResult } = useGame();
  const realm = spiderRealm;
  const [questsOpen, setQuestsOpen] = useState(false);
  const [showPause, setShowPause] = useState(false);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.repeat) setShowPause(open => !open);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="screen-root combat-screen combat-cinematic">
      <img className="combat-cinematic-art" src="/assets/characters_maps/duel-3d-flow-pose-07.webp"
        alt={realm.bossName} fetchPriority="high" />
      <CombatHeader hero={akihiro} realm={realm} hp={akihiro.hp} mp={akihiro.mp}
        combo={0} buffs={[]} bossHp={28500} bossMax={28500} stagger={0}
        showMinimap={settings.showMinimap} questsOpen={questsOpen}
        onToggleQuests={() => setQuestsOpen(open => !open)} onPause={() => setShowPause(true)} />
      <section id="combat-quests" hidden={!questsOpen} className="combat-quests cinematic-mission" aria-label="Nhiệm vụ">
        <img src="/assets/hud/hud_quest_icon_torii.png" alt="" />
        <div><strong>[PHIÊU LƯU] TÀNG TY VIỆN</strong><p>Akihiro đối mặt Nữ Hoàng Nhện Kagetsura.</p><small>Khám phá bí mật của Kẻ Dệt Tơ Ký Ức.</small></div>
      </section>
      <StaticCombatHud onSkill={rollCombatResult} disabled={showPause || !!helpModal} />
      {showPause && <PauseModal realmName={spiderRealm.name} onResume={() => setShowPause(false)} />}
    </div>
  );
}

export function CombatScreen() {
  const { combatView, selectedRealm, returnToCombat } = useGame();
  if (combatView === 'victory' || combatView === 'defeat') {
    const realm = REALMS.find(r => r.id === selectedRealm) ?? spiderRealm;
    return <div className="screen-root combat-screen">
      <BattleResultOverlay outcome={combatView} realm={realm} onReplay={returnToCombat} />
    </div>;
  }
  return <CinematicCombat />;
}
