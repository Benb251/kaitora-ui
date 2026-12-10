import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useGame } from '../state/gameStore';
import { REALMS } from '../data/gameData';
import { CurrencyCluster } from '../components/ScreenHeader';
import { AmbientParticles } from '../components/AmbientParticles';
import { DialogueOverlay } from '../components/combat/DialogueOverlay';
import { BattleResultOverlay } from '../components/combat/BattleResultOverlay';
import { PauseModal } from '../components/combat/PauseModal';
import { sfx } from '../audio/sfx';

interface FloatingNumber {
  id: number;
  x: number;
  y: number;
  text: string;
  kind: 'normal' | 'crit' | 'heal' | 'mana' | 'bossHit';
}

interface ActiveBuff {
  id: string;
  label: string;
  icon: string;
  color: string;
  remainingSec: number;
}

interface CombatSkillDef {
  id: string;
  name: string;
  keyCap: string;
  orbImg: string;
  mpCost: number;
  cooldownSec: number;
  baseDmg: number;
  critChance: number;
  stagger: number;
  left: number;
  top: number;
  size: number;
  subtitle: string;
}

const COMBAT_SKILLS: CombatSkillDef[] = [
  {
    id: 'lightning',
    name: 'Kiếm Hành Quyết',
    keyCap: '1',
    orbImg: '/assets/hud/hud_skill_orb_lightning.png',
    mpCost: 180,
    cooldownSec: 6,
    baseDmg: 3450,
    critChance: 0.55,
    stagger: 26,
    left: 112,
    top: -12,
    size: 144,
    subtitle: 'KIẾM HÀNH QUYẾT — Sấm sét Long Hồn giáng xuống phá vỡ hộ giáp Boss!',
  },
  {
    id: 'vortex',
    name: 'Tam Đao Luân Hồi',
    keyCap: '2',
    orbImg: '/assets/hud/hud_skill_orb_vortex.png',
    mpCost: 120,
    cooldownSec: 5,
    baseDmg: 2180,
    critChance: 0.4,
    stagger: 16,
    left: 244,
    top: 28,
    size: 116,
    subtitle: 'TAM ĐAO LUÂN HỒI — Ba lưỡi phi đao xoáy quanh mục tiêu, tăng tốc đánh!',
  },
  {
    id: 'wave',
    name: 'Thủy Triều Phá',
    keyCap: '3',
    orbImg: '/assets/hud/hud_skill_orb_wave.png',
    mpCost: 100,
    cooldownSec: 4,
    baseDmg: 1760,
    critChance: 0.3,
    stagger: 22,
    left: 2,
    top: 120,
    size: 118,
    subtitle: 'THỦY TRIỀU PHÁ — Sóng kiếm trăng khuyết đẩy lùi và làm choáng kẻ địch!',
  },
  {
    id: 'fate',
    name: 'Định Mệnh Xúc Xắc',
    keyCap: '4',
    orbImg: '/assets/hud/hud_skill_orb_fate.png',
    mpCost: 160,
    cooldownSec: 9,
    baseDmg: 2650,
    critChance: 0.72,
    stagger: 18,
    left: 34,
    top: 262,
    size: 116,
    subtitle: 'ĐỊNH MỆNH XÚC XẮC — Cổ ngữ Long Uy thức tỉnh: +30% Sát thương trong 8 giây!',
  },
];

export const CombatScreen: React.FC = () => {
  const { selectedHero, selectedRealm, settings, addCurrencies, pushToast } = useGame();
  const realm = REALMS.find((r) => r.id === selectedRealm) || REALMS[1];

  const BOSS_MAX_HP = 28500;
  const [playerHp, setPlayerHp] = useState(selectedHero.hp);
  const [playerMp, setPlayerMp] = useState(selectedHero.mp);
  const [bossHp, setBossHp] = useState(BOSS_MAX_HP);
  const [bossStagger, setBossStagger] = useState(0);

  const [cooldowns, setCooldowns] = useState<Record<string, number>>({});
  const [quickCounts, setQuickCounts] = useState([3, 2, 4]);
  const [quickCds, setQuickCds] = useState([0, 0, 0]);
  const [autoMode, setAutoMode] = useState(false);

  const [buffs, setBuffs] = useState<ActiveBuff[]>([
    { id: 'long_uy', label: 'Long Uy +15% ATK', icon: '/assets/icons/icon_skill_lightning.png', color: '#E8A846', remainingSec: 24 },
    { id: 'ho_phu', label: 'Ngọc Bích Hộ Thể', icon: '/assets/icons/item_jade_necklace.png', color: '#58C9A4', remainingSec: 18 },
  ]);

  const [questsDone, setQuestsDone] = useState<[boolean, boolean]>([false, false]);
  const [subtitleText, setSubtitleText] = useState(
    'ORIHA MANG BẰNG CHỨNG ĐI TÌM TRỢ GIÚP NHƯNG BỊ PHÁT HIỆN. AYAME, NỮ QUAN CÓ NĂNG LỰC LỘT/TÁCH KÝ ỨC, BỊ TRIỀU ĐÌNH ĐE DỌA VÀ PHẢN BỘI KAGETSURA'
  );

  const [floaters, setFloaters] = useState<FloatingNumber[]>([]);
  const [slashColor, setSlashColor] = useState<string | null>(null);
  const [shaking, setShaking] = useState(false);

  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [totalDamage, setTotalDamage] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const [showDialogue, setShowDialogue] = useState(false);
  const [showPause, setShowPause] = useState(false);
  const [battleResult, setBattleResult] = useState<'victory' | 'defeat' | null>(null);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  const floaterId = useRef(1);
  const isFrozen = showDialogue || showPause || battleResult !== null;

  const spawnFloater = useCallback(
    (text: string, kind: FloatingNumber['kind'], x = 960, y = 460) => {
      if (!settings.showDamageNumbers && (kind === 'normal' || kind === 'crit')) return;
      const id = floaterId.current++;
      const jitterX = (Math.random() - 0.5) * 180;
      const jitterY = (Math.random() - 0.5) * 70;
      setFloaters((prev) => [...prev.slice(-14), { id, x: x + jitterX, y: y + jitterY, text, kind }]);
      window.setTimeout(() => {
        setFloaters((prev) => prev.filter((f) => f.id !== id));
      }, 920);
    },
    [settings.showDamageNumbers]
  );

  const triggerSlash = useCallback(
    (color: string, heavy = false) => {
      setSlashColor(color);
      window.setTimeout(() => setSlashColor(null), 260);
      if (heavy && settings.cameraShake) {
        setShaking(true);
        window.setTimeout(() => setShaking(false), 240);
      }
    },
    [settings.cameraShake]
  );

  const finishBattle = useCallback(
    (outcome: 'victory' | 'defeat') => {
      setBattleResult(outcome);
      setAutoMode(false);
      if (!rewardClaimed) {
        setRewardClaimed(true);
        const mult = outcome === 'victory' ? 1 : 0.2;
        addCurrencies(
          Math.round(realm.rewards.gold * mult),
          Math.round(realm.rewards.crystal * mult),
          Math.round(realm.rewards.shard * mult)
        );
      }
    },
    [rewardClaimed, addCurrencies, realm.rewards]
  );

  const resetBattle = useCallback(() => {
    setPlayerHp(selectedHero.maxHp);
    setPlayerMp(selectedHero.maxMp);
    setBossHp(BOSS_MAX_HP);
    setBossStagger(0);
    setCooldowns({});
    setQuickCounts([3, 2, 4]);
    setQuickCds([0, 0, 0]);
    setCombo(0);
    setMaxCombo(0);
    setTotalDamage(0);
    setElapsedSec(0);
    setBattleResult(null);
    setRewardClaimed(false);
    setShowPause(false);
    sfx.click();
  }, [selectedHero.maxHp, selectedHero.maxMp]);

  const dealDamageToBoss = useCallback(
    (rawDmg: number, critChance: number, staggerGain: number, flashCol: string, heavy = false) => {
      if (isFrozen) return;
      const atkBuffMult = buffs.some((b) => b.id === 'atk_surge') ? 1.3 : 1.0;
      const isCrit = Math.random() < critChance;
      const dmg = Math.round(rawDmg * atkBuffMult * (isCrit ? 1.65 : 1) * (0.94 + Math.random() * 0.12));

      triggerSlash(flashCol, heavy || isCrit);
      spawnFloater(isCrit ? `-${dmg.toLocaleString('vi-VN')} CHÍ MẠNG!` : `-${dmg.toLocaleString('vi-VN')}`, isCrit ? 'crit' : 'normal');

      setTotalDamage((d) => d + dmg);
      setCombo((c) => {
        const next = c + 1;
        setMaxCombo((m) => Math.max(m, next));
        return next;
      });
      setBossStagger((st) => (st + staggerGain >= 100 ? 0 : st + staggerGain));
      setBossHp((hp) => {
        const next = Math.max(0, hp - dmg);
        if (next === 0) {
          window.setTimeout(() => finishBattle('victory'), 360);
        }
        return next;
      });
    },
    [isFrozen, buffs, triggerSlash, spawnFloater, finishBattle]
  );

  const triggerBossCounter = useCallback(() => {
    if (isFrozen) return;
    const hit = Math.round(380 + Math.random() * 260);
    sfx.error();
    if (settings.cameraShake) {
      setShaking(true);
      window.setTimeout(() => setShaking(false), 240);
    }
    spawnFloater(`-${hit} HP`, 'bossHit', 380, 210);
    setPlayerHp((hp) => {
      const next = Math.max(0, hp - hit);
      if (next === 0) {
        window.setTimeout(() => finishBattle('defeat'), 360);
      }
      return next;
    });
  }, [isFrozen, settings.cameraShake, spawnFloater, finishBattle]);

  const basicAttack = useCallback(() => {
    if (isFrozen) return;
    sfx.skillCast(0);
    setPlayerMp((mp) => Math.min(selectedHero.maxMp, mp + 48));
    dealDamageToBoss(960 + selectedHero.stats.str * 3, 0.25, 8, '#FFE18A', false);
  }, [isFrozen, selectedHero.maxMp, selectedHero.stats.str, dealDamageToBoss]);

  const castSkill = useCallback(
    (idx: number) => {
      if (isFrozen) return;
      const sk = COMBAT_SKILLS[idx];
      if (!sk) return;
      if ((cooldowns[sk.id] || 0) > 0) {
        sfx.error();
        return;
      }
      if (playerMp < sk.mpCost) {
        sfx.error();
        pushToast(`Không đủ nội lực cho ${sk.name} (cần ${sk.mpCost} MP)!`, 'warn');
        return;
      }
      sfx.skillCast(idx + 1);
      setPlayerMp((mp) => Math.max(0, mp - sk.mpCost));
      setCooldowns((prev) => ({ ...prev, [sk.id]: sk.cooldownSec }));
      setSubtitleText(sk.subtitle);

      if (sk.id === 'fate') {
        setBuffs((prev) => [
          ...prev.filter((b) => b.id !== 'atk_surge'),
          { id: 'atk_surge', label: 'Định Mệnh +30% ATK', icon: '/assets/icons/icon_skill_dice.png', color: '#F5C452', remainingSec: 8 },
        ]);
      }

      const col = idx === 0 ? '#FF6B48' : idx === 1 ? '#D85E9A' : idx === 2 ? '#5AC8FF' : '#F6CC68';
      dealDamageToBoss(sk.baseDmg + selectedHero.stats.str * 5, sk.critChance, sk.stagger, col, idx === 0 || idx === 3);
    },
    [isFrozen, cooldowns, playerMp, pushToast, dealDamageToBoss, selectedHero.stats.str]
  );

  const useQuickSlot = useCallback(
    (slotIdx: number) => {
      if (isFrozen) return;
      if (quickCounts[slotIdx] <= 0 || quickCds[slotIdx] > 0) {
        sfx.error();
        return;
      }
      setQuickCounts((prev) => prev.map((c, i) => (i === slotIdx ? c - 1 : c)));
      setQuickCds((prev) => prev.map((cd, i) => (i === slotIdx ? 5 : cd)));
      sfx.upgrade();

      if (slotIdx === 0) {
        setPlayerMp((mp) => Math.min(selectedHero.maxMp, mp + 450));
        spawnFloater('+450 MP', 'mana', 340, 175);
        setSubtitleText('CHUỖI NGỌC BÍCH — Dòng linh khí thanh lọc khôi phục 450 Nội lực!');
      } else if (slotIdx === 1) {
        setPlayerHp((hp) => Math.min(selectedHero.maxHp, hp + 1400));
        spawnFloater('+1.400 HP', 'heal', 340, 175);
        setSubtitleText('TRỨNG RỒNG KIM QUANG — Long Huyết chữa lành 1.400 Sinh lực tức thì!');
      } else {
        setBuffs((prev) => [
          ...prev.filter((b) => b.id !== 'atk_surge'),
          { id: 'atk_surge', label: 'Hỏa Quan +30% ATK', icon: '/assets/icons/item_flame_crown.png', color: '#F28B3C', remainingSec: 10 },
        ]);
        spawnFloater('HỎA QUAN +30% ATK', 'crit', 390, 175);
        setSubtitleText('VƯƠNG MIỆN HỎA NGỌC — Bùng cháy sát thương thêm 30% trong 10 giây!');
      }
    },
    [isFrozen, quickCounts, quickCds, selectedHero.maxHp, selectedHero.maxMp, spawnFloater]
  );

  // Cooldown, MP regen, Buff decay & Match clock (100ms tick)
  useEffect(() => {
    if (isFrozen) return;
    const t = window.setInterval(() => {
      setCooldowns((prev) => {
        const next: Record<string, number> = {};
        for (const [k, v] of Object.entries(prev)) {
          if (v > 0.1) next[k] = Math.max(0, +(v - 0.1).toFixed(1));
        }
        return next;
      });
      setQuickCds((prev) => prev.map((v) => (v > 0.1 ? Math.max(0, +(v - 0.1).toFixed(1)) : 0)));
      setPlayerMp((mp) => Math.min(selectedHero.maxMp, mp + 4));
    }, 100);

    const secTimer = window.setInterval(() => {
      setElapsedSec((s) => s + 1);
      setBuffs((prev) =>
        prev
          .map((b) => ({ ...b, remainingSec: b.remainingSec - 1 }))
          .filter((b) => b.remainingSec > 0)
      );
    }, 1000);

    return () => {
      clearInterval(t);
      clearInterval(secTimer);
    };
  }, [isFrozen, selectedHero.maxMp]);

  // Auto-Combat AI loop
  useEffect(() => {
    if (!autoMode || isFrozen) return;
    const ai = window.setInterval(() => {
      const readyIdx = COMBAT_SKILLS.findIndex((sk) => !(cooldowns[sk.id] > 0) && playerMp >= sk.mpCost);
      if (readyIdx >= 0) castSkill(readyIdx);
      else basicAttack();
      if (Math.random() < 0.25) triggerBossCounter();
    }, 1050);
    return () => clearInterval(ai);
  }, [autoMode, isFrozen, cooldowns, playerMp, castSkill, basicAttack, triggerBossCounter]);

  // Keyboard bindings (1-4 / QERF, J, ZXC, G, ESC)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showDialogue) {
          setShowDialogue(false);
        } else if (!battleResult) {
          sfx.click();
          setShowPause((p) => !p);
        }
        return;
      }
      if (isFrozen) return;
      const k = e.key.toLowerCase();
      if (k === 'j') basicAttack();
      else if (k === '1' || k === 'q') castSkill(0);
      else if (k === '2' || k === 'e') castSkill(1);
      else if (k === '3' || k === 'r') castSkill(2);
      else if (k === '4' || k === 'f') castSkill(3);
      else if (k === 'z') useQuickSlot(0);
      else if (k === 'x') useQuickSlot(1);
      else if (k === 'c') useQuickSlot(2);
      else if (k === 'g') {
        sfx.click();
        setShowDialogue(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFrozen, showDialogue, battleResult, basicAttack, castSkill, useQuickSlot]);

  const hpPct = Math.max(0, Math.min(100, (playerHp / selectedHero.maxHp) * 100));
  const mpPct = Math.max(0, Math.min(100, (playerMp / selectedHero.maxMp) * 100));
  const bossPct = Math.max(0, Math.min(100, (bossHp / BOSS_MAX_HP) * 100));
  const lowHp = hpPct < 30;

  return (
    <div className={`screen-root ${shaking ? 'combat-shake' : ''}`}>
      {/* Arena 3D Background */}
      <img className="screen-bg" src={realm.arenaBg} alt={realm.name} />
      <AmbientParticles mode="embers" count={26} />

      {/* Low HP Crimson Pulse Vignette */}
      {lowHp && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            boxShadow: 'inset 0 0 130px rgba(210, 32, 32, 0.72)',
            pointerEvents: 'none',
            zIndex: 18,
          }}
        />
      )}

      {/* Center Arena Impact Slash VFX */}
      {slashColor && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '46%',
            width: 440,
            height: 120,
            borderRadius: '50%',
            background: `radial-gradient(ellipse, #FFFFFF 8%, ${slashColor} 45%, transparent 72%)`,
            filter: `drop-shadow(0 0 28px ${slashColor})`,
            pointerEvents: 'none',
            zIndex: 24,
            animation: 'slashArc 260ms ease-out forwards',
          }}
        />
      )}

      {/* Floating Damage & Heal Numbers */}
      {floaters.map((f) => (
        <div
          key={f.id}
          style={{
            position: 'absolute',
            left: f.x,
            top: f.y,
            zIndex: 48,
            pointerEvents: 'none',
            fontFamily: f.kind === 'crit' ? 'var(--k-font-display)' : 'var(--k-font-num)',
            fontSize: f.kind === 'crit' ? 38 : f.kind === 'normal' ? 28 : 26,
            fontWeight: 700,
            color:
              f.kind === 'crit'
                ? '#FFE382'
                : f.kind === 'heal'
                ? '#7CF0A6'
                : f.kind === 'mana'
                ? '#78D6FF'
                : f.kind === 'bossHit'
                ? '#FF6B6B'
                : '#FFFDF6',
            textShadow:
              f.kind === 'crit'
                ? '0 3px 10px rgba(152, 42, 12, 0.95), 0 0 18px rgba(255, 200, 72, 0.85)'
                : '0 2px 8px rgba(0, 0, 0, 0.95)',
            animation: 'floatDmg 920ms var(--k-ease) forwards',
            whiteSpace: 'nowrap',
          }}
        >
          {f.text}
        </div>
      ))}

      {/* ================= TOP-LEFT: PLAYER UNIT FRAME + BUFF BAR ================= */}
      <div style={{ position: 'absolute', left: 26, top: 24, zIndex: 30 }}>
        <div style={{ position: 'relative', width: 640, height: 148 }}>
          {/* HP Track */}
          <img
            src="/assets/hud/hud_hp_track_bg.png"
            alt=""
            style={{ position: 'absolute', left: 102, top: 38, width: 492, height: 21, objectFit: 'fill' }}
          />
          {/* Dynamic HP Fill */}
          <div
            style={{
              position: 'absolute',
              left: 102,
              top: 38,
              width: (492 * hpPct) / 100,
              height: 21,
              overflow: 'hidden',
              transition: 'width 180ms ease',
            }}
          >
            <img src="/assets/hud/hud_hp_fill.png" alt="" style={{ width: 492, height: 21, objectFit: 'fill', display: 'block' }} />
          </div>

          {/* Dynamic MP Fill */}
          <div
            style={{
              position: 'absolute',
              left: 94,
              top: 61,
              width: (516 * mpPct) / 100,
              height: 12,
              overflow: 'hidden',
              transition: 'width 140ms ease',
            }}
          >
            <img src="/assets/hud/hud_mp_fill.png" alt="" style={{ width: 516, height: 12, objectFit: 'fill', display: 'block' }} />
          </div>

          {/* Gold Frame */}
          <img
            src="/assets/hud/hud_hp_mp_frame.png"
            alt=""
            style={{ position: 'absolute', left: 72, top: 26, width: 556, height: 80, objectFit: 'fill' }}
          />

          {/* Hero Diamond Avatar */}
          <img
            src={selectedHero.avatar}
            alt={selectedHero.name}
            style={{ position: 'absolute', left: 0, top: 0, width: 148, height: 148, objectFit: 'contain' }}
          />

          {/* Live Numeric Telemetry */}
          <div
            style={{
              position: 'absolute',
              left: 148,
              top: 84,
              display: 'flex',
              gap: 20,
              fontSize: 14,
              fontFamily: 'var(--k-font-num)',
              fontWeight: 700,
              textShadow: '0 2px 6px rgba(0,0,0,0.95)',
            }}
          >
            <span style={{ color: '#FFD6CE' }}>
              HP {playerHp}/{selectedHero.maxHp}
            </span>
            <span style={{ color: '#A8D8FF' }}>
              MP {playerMp}/{selectedHero.maxMp}
            </span>
            {combo > 1 && (
              <span style={{ color: '#FFE382' }}>✦ {combo} HIT COMBO</span>
            )}
          </div>
        </div>

        {/* ARPG Module: Active Buff / Debuff Bar */}
        <div style={{ display: 'flex', gap: 10, marginLeft: 136, marginTop: -24 }}>
          {buffs.map((b) => (
            <div
              key={b.id}
              title={b.label}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '4px 10px 4px 6px',
                background: 'rgba(28, 17, 12, 0.86)',
                border: `1.5px solid ${b.color}`,
                boxShadow: `0 0 10px ${b.color}55`,
                fontSize: 13,
                color: '#FFF6DE',
              }}
            >
              <img src={b.icon} alt="" style={{ width: 20, height: 20, objectFit: 'contain' }} />
              <span style={{ fontWeight: 600 }}>{b.label}</span>
              <span style={{ color: b.color, fontFamily: 'var(--k-font-num)', fontWeight: 700 }}>{b.remainingSec}s</span>
            </div>
          ))}
        </div>
      </div>

      {/* ================= TOP-CENTER: BOSS HP BAR (NEW ARPG MODULE) ================= */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: 112,
          transform: 'translateX(-50%)',
          width: 680,
          zIndex: 28,
          textAlign: 'center',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 5, padding: '0 8px' }}>
          <span
            style={{
              fontFamily: 'var(--k-font-display)',
              fontSize: 22,
              fontWeight: 700,
              letterSpacing: 1.5,
              color: '#FFE599',
              textShadow: '0 2px 8px rgba(0, 0, 0, 0.95)',
            }}
          >
            ⚔ {realm.bossName}
          </span>
          <span style={{ fontSize: 14, color: '#EAD8B6', textShadow: '0 1px 6px rgba(0,0,0,0.95)' }}>
            {realm.bossTitle} ·{' '}
            <strong style={{ fontFamily: 'var(--k-font-num)', color: '#FFF6DE' }}>
              {bossHp.toLocaleString('vi-VN')} / {BOSS_MAX_HP.toLocaleString('vi-VN')}
            </strong>
          </span>
        </div>

        {/* Ornate Boss Health Container */}
        <div
          style={{
            position: 'relative',
            height: 22,
            background: 'rgba(22, 12, 10, 0.92)',
            border: '2px solid #D4AE66',
            boxShadow: '0 0 0 3px rgba(34, 19, 12, 0.72), 0 8px 20px rgba(0, 0, 0, 0.65)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${bossPct}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #7D1B22 0%, #C8342A 65%, #F26B46 100%)',
              transition: 'width 200ms ease',
            }}
          />
          {/* Phase ticks */}
          {[25, 50, 75].map((tick) => (
            <div
              key={tick}
              style={{
                position: 'absolute',
                left: `${tick}%`,
                top: 0,
                bottom: 0,
                width: 1.5,
                background: 'rgba(255, 224, 148, 0.45)',
              }}
            />
          ))}
        </div>

        {/* Boss Stagger / Break Bar */}
        <div
          style={{
            marginTop: 4,
            height: 6,
            width: '72%',
            marginLeft: 'auto',
            marginRight: 'auto',
            background: 'rgba(20, 14, 10, 0.85)',
            border: '1px solid rgba(212, 174, 102, 0.5)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${bossStagger}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #D49A3A, #FFF0A8)',
              transition: 'width 180ms ease',
            }}
          />
        </div>
      </div>

      {/* ================= TOP-RIGHT: CURRENCIES + MINIMAP (NEW ARPG MODULE) ================= */}
      <CurrencyCluster />

      {settings.showMinimap && (
        <div
          style={{
            position: 'absolute',
            right: 52,
            top: 114,
            zIndex: 28,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: 176,
              height: 176,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(46, 34, 24, 0.88) 0%, rgba(22, 16, 12, 0.95) 100%)',
              border: '3px solid #D4AE66',
              boxShadow: '0 0 0 4px rgba(34, 21, 14, 0.72), 0 10px 26px rgba(0, 0, 0, 0.75)',
              overflow: 'hidden',
            }}
          >
            {/* Radar rings & crosshairs */}
            <svg width="176" height="176" style={{ position: 'absolute', inset: 0 }}>
              <circle cx="88" cy="88" r="56" fill="none" stroke="rgba(212,174,102,0.28)" strokeWidth="1" />
              <circle cx="88" cy="88" r="28" fill="none" stroke="rgba(212,174,102,0.22)" strokeWidth="1" />
              <line x1="88" y1="10" x2="88" y2="166" stroke="rgba(212,174,102,0.18)" strokeWidth="1" />
              <line x1="10" y1="88" x2="166" y2="88" stroke="rgba(212,174,102,0.18)" strokeWidth="1" />
              {/* Boss Marker */}
              <polygon points="88,42 96,52 88,62 80,52" fill="#F05442" stroke="#FFE296" strokeWidth="1.5" />
              {/* Quest Waypoint */}
              <circle cx="48" cy="64" r="5" fill="#4FD4A8" />
              {/* Player Arrow */}
              <polygon points="88,82 95,97 88,93 81,97" fill="#FFE696" stroke="#2B160C" strokeWidth="1" />
            </svg>
            <span style={{ position: 'absolute', top: 4, left: '50%', transform: 'translateX(-50%)', fontSize: 11, fontWeight: 700, color: '#F5D993' }}>B</span>
            <span style={{ position: 'absolute', bottom: 4, left: '50%', transform: 'translateX(-50%)', fontSize: 11, color: '#BDA782' }}>N</span>
            <span style={{ position: 'absolute', left: 6, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: '#BDA782' }}>T</span>
            <span style={{ position: 'absolute', right: 6, top: '50%', transform: 'translateY(-50%)', fontSize: 11, color: '#BDA782' }}>Đ</span>
          </div>
          <div
            style={{
              padding: '2px 12px',
              background: 'rgba(26, 17, 12, 0.85)',
              border: '1px solid rgba(212, 174, 102, 0.5)',
              fontSize: 12,
              fontWeight: 600,
              color: '#F5D993',
              letterSpacing: 0.5,
            }}
          >
            {realm.name}
          </div>
        </div>
      )}

      {/* ================= MID-LEFT: QUEST TRACKER + ADVENTURE BANNER (ui ux 13.png) ================= */}
      <div style={{ position: 'absolute', left: 0, top: 234, zIndex: 28, display: 'flex', flexDirection: 'column', gap: 18 }}>
        {[
          {
            idx: 0,
            icon: '/assets/hud/hud_quest_icon_area.png',
            tag: '[KHU VỰC] KIN CHÍN NGÓN',
            desc: 'THU THẬP HOA NỞ TRÊN VÁCH ĐÁ',
          },
          {
            idx: 1,
            icon: '/assets/hud/hud_quest_icon_commission.png',
            tag: '[ỦY THÁC] HOA KỲ BÍ',
            desc: 'ĐIỀU TRA LỰC LƯỢNG KHÁNG CHIẾN',
          },
        ].map((q) => {
          const done = questsDone[q.idx];
          return (
            <button
              key={q.tag}
              type="button"
              onClick={() => {
                sfx.click();
                setQuestsDone((prev) => (q.idx === 0 ? [!prev[0], prev[1]] : [prev[0], !prev[1]]));
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                marginLeft: 44,
                padding: '10px 18px 10px 12px',
                background: 'linear-gradient(90deg, rgba(28, 22, 18, 0.72), rgba(28, 22, 18, 0.15))',
                border: 'none',
                borderLeft: `3px solid ${done ? '#69CF8D' : '#D4AE66'}`,
                cursor: 'pointer',
                textAlign: 'left',
                opacity: done ? 0.65 : 1,
              }}
            >
              <img src={q.icon} alt="" style={{ width: 38, height: 38, objectFit: 'contain' }} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 700, color: done ? '#7AE2A4' : '#F3D792', letterSpacing: 0.6 }}>
                  {done ? '✓ ' : ''}
                  {q.tag}
                </div>
                <div
                  style={{
                    fontSize: 14,
                    color: '#FFF6E2',
                    marginTop: 4,
                    textDecoration: done ? 'line-through' : 'none',
                    textShadow: '0 1px 4px rgba(0,0,0,0.9)',
                  }}
                >
                  {q.desc}
                </div>
              </div>
            </button>
          );
        })}

        {/* Main Adventure Quest Banner (opens Yukina Dialogue) */}
        <button
          type="button"
          title="Nhấn để mở Hội thoại cốt truyện (Yukina)"
          onClick={() => {
            sfx.click();
            setShowDialogue(true);
          }}
          style={{
            position: 'relative',
            width: 492,
            height: 126,
            marginTop: 18,
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            paddingLeft: 24,
            textAlign: 'left',
          }}
        >
          <img
            src="/assets/hud/hud_quest_banner_emerald.png"
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
          />
          <img
            src="/assets/hud/hud_quest_icon_torii.png"
            alt="Torii"
            style={{ position: 'relative', zIndex: 2, width: 96, height: 96, objectFit: 'contain' }}
          />
          <div style={{ position: 'relative', zIndex: 2 }}>
            <div style={{ fontFamily: 'var(--k-font-display)', fontSize: 25, fontWeight: 700, color: '#FFF6C8', letterSpacing: 1 }}>
              [PHIÊU LƯU]
            </div>
            <div style={{ fontSize: 16, fontWeight: 600, color: '#FFFFFF', marginTop: 4, textShadow: '0 1px 6px rgba(0,0,0,0.6)' }}>
              NHỮNG KẺ QUAY LƯNG VỚI ÁNH SÁNG
            </div>
            <div style={{ fontSize: 12, color: '#D8FFF2', marginTop: 4 }}>✦ Nhấn để đối thoại cùng Yukina (G)</div>
          </div>
        </button>
      </div>

      {/* ================= BOTTOM-LEFT: 3 DIAMOND QUICK-ITEM SLOTS ================= */}
      <div style={{ position: 'absolute', left: 52, bottom: 32, width: 374, height: 190, zIndex: 30 }}>
        {[
          { idx: 0, x: 0, y: 26, size: 156, frame: '/assets/hud/hud_quickslot_idle.png', icon: '/assets/icons/item_jade_necklace.png', keyCap: 'Z', label: '+450 MP' },
          { idx: 1, x: 96, y: 0, size: 184, frame: '/assets/hud/hud_quickslot_active.png', icon: '/assets/icons/item_dragon_egg.png', keyCap: 'X', label: '+1400 HP' },
          { idx: 2, x: 212, y: 26, size: 156, frame: '/assets/hud/hud_quickslot_idle.png', icon: '/assets/icons/item_flame_crown.png', keyCap: 'C', label: '+30% ATK' },
        ].map((slot) => {
          const cd = quickCds[slot.idx];
          const count = quickCounts[slot.idx];
          return (
            <button
              key={slot.keyCap}
              type="button"
              title={`[${slot.keyCap}] ${slot.label} (còn ${count})`}
              onClick={() => useQuickSlot(slot.idx)}
              style={{
                position: 'absolute',
                left: slot.x,
                top: slot.y,
                width: slot.size,
                height: slot.size,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: count > 0 && cd <= 0 ? 'pointer' : 'not-allowed',
                zIndex: slot.idx === 1 ? 5 : 2,
                filter: count <= 0 || cd > 0 ? 'grayscale(0.75) brightness(0.65)' : 'none',
                transition: 'transform 120ms ease',
              }}
            >
              <img src={slot.frame} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'contain' }} />
              <img
                src={slot.icon}
                alt={slot.label}
                style={{ position: 'relative', zIndex: 2, maxWidth: '48%', maxHeight: '48%', objectFit: 'contain' }}
              />
              <span
                style={{
                  position: 'absolute',
                  left: '50%',
                  bottom: 20,
                  transform: 'translateX(-50%)',
                  zIndex: 3,
                  background: 'rgba(28, 16, 10, 0.9)',
                  border: '1px solid #E5C178',
                  color: '#FFF6DE',
                  fontSize: 12,
                  fontWeight: 700,
                  padding: '1px 7px',
                  borderRadius: 3,
                }}
              >
                {cd > 0 ? `${cd.toFixed(1)}s` : `${slot.keyCap} · ×${count}`}
              </span>
            </button>
          );
        })}
      </div>

      {/* ================= BOTTOM-CENTER: SUBTITLE + SIM CONTROLS ================= */}
      {settings.showSubtitles && (
        <div
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 58,
            transform: 'translateX(-50%)',
            width: 960,
            height: 112,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 84px',
            zIndex: 26,
            pointerEvents: 'none',
          }}
        >
          <img
            src="/assets/hud/hud_subtitle_plate_gold.png"
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill' }}
          />
          <div
            style={{
              position: 'relative',
              zIndex: 2,
              textAlign: 'center',
              fontSize: 16,
              lineHeight: 1.48,
              color: '#FFF9EC',
              textShadow: '0 2px 6px rgba(0, 0, 0, 0.92)',
              letterSpacing: 0.4,
            }}
          >
            {subtitleText}
          </div>
        </div>
      )}

      {/* Compact Battle Demo Action Bar (test all states in 1 click) */}
      <div
        style={{
          position: 'absolute',
          left: '50%',
          bottom: 12,
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 8,
          zIndex: 34,
        }}
      >
        {[
          { label: 'Hội thoại Yukina (G)', fn: () => setShowDialogue(true) },
          { label: 'Boss Đánh Thử', fn: triggerBossCounter },
          { label: 'Test Chiến Thắng', fn: () => finishBattle('victory') },
          { label: 'Test Thất Bại', fn: () => finishBattle('defeat') },
          { label: 'Tạm dừng (ESC)', fn: () => setShowPause(true) },
        ].map((btn) => (
          <button
            key={btn.label}
            type="button"
            onClick={() => {
              sfx.click();
              btn.fn();
            }}
            style={{
              padding: '5px 14px',
              background: 'rgba(28, 18, 12, 0.85)',
              border: '1px solid rgba(212, 174, 102, 0.58)',
              color: '#F5D993',
              fontFamily: 'var(--k-font-body)',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              borderRadius: 3,
            }}
          >
            {btn.label}
          </button>
        ))}
      </div>

      {/* ================= BOTTOM-RIGHT: COMBAT SKILL WHEEL (ui ux 13.png) ================= */}
      <div style={{ position: 'absolute', right: 32, bottom: 26, width: 416, height: 396, zIndex: 32 }}>
        {/* Decorative Sunburst Ring */}
        <img
          src="/assets/hud/hud_skill_wheel_ring.png"
          alt=""
          className="anim-spin-rev"
          style={{ position: 'absolute', left: 32, top: 36, width: 332, height: 332, pointerEvents: 'none', opacity: 0.92 }}
        />

        {/* Core Basic Attack Tiger Orb */}
        <button
          type="button"
          title="Đánh thường [J / Click] — Hồi +48 MP"
          onClick={basicAttack}
          style={{
            position: 'absolute',
            left: 112,
            top: 116,
            width: 190,
            height: 190,
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            zIndex: 6,
            transition: 'transform 90ms ease',
          }}
        >
          <img
            src="/assets/hud/hud_skill_core_tiger_normal.png"
            alt="Basic Attack"
            style={{ width: '100%', height: '100%', objectFit: 'contain', filter: 'drop-shadow(0 6px 18px rgba(0,0,0,0.6))' }}
          />
          <span
            style={{
              position: 'absolute',
              right: 14,
              bottom: 14,
              background: 'rgba(28, 16, 10, 0.9)',
              border: '1px solid #FFE296',
              color: '#FFE296',
              fontSize: 13,
              fontWeight: 700,
              padding: '1px 7px',
              borderRadius: 4,
            }}
          >
            J
          </span>
        </button>

        {/* 4 Active Skill Orbs with Radial Conic Cooldown Sweep */}
        {COMBAT_SKILLS.map((sk, idx) => {
          const cd = cooldowns[sk.id] || 0;
          const pctRemaining = (cd / sk.cooldownSec) * 360;
          const noMana = playerMp < sk.mpCost;

          return (
            <button
              key={sk.id}
              type="button"
              title={`[${sk.keyCap}] ${sk.name} — ${sk.mpCost} MP · CD ${sk.cooldownSec}s`}
              onClick={() => castSkill(idx)}
              style={{
                position: 'absolute',
                left: sk.left,
                top: sk.top,
                width: sk.size,
                height: sk.size,
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: cd > 0 || noMana ? 'not-allowed' : 'pointer',
                zIndex: 8,
                filter: noMana && cd <= 0 ? 'saturate(0.35) brightness(0.72)' : 'none',
              }}
            >
              <img src={sk.orbImg} alt={sk.name} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />

              {/* Radial Cooldown Overlay */}
              {cd > 0 && (
                <div
                  style={{
                    position: 'absolute',
                    inset: idx === 0 ? 18 : 6,
                    borderRadius: '50%',
                    background: `conic-gradient(rgba(10, 8, 8, 0.82) ${pctRemaining}deg, rgba(10, 8, 8, 0.22) 0deg)`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'var(--k-font-num)',
                    fontSize: 24,
                    fontWeight: 700,
                    color: '#FFF6DE',
                    textShadow: '0 2px 6px #000',
                  }}
                >
                  {cd.toFixed(1)}
                </div>
              )}

              {/* Keybind Cap */}
              <span
                style={{
                  position: 'absolute',
                  right: idx === 0 ? 22 : 6,
                  bottom: idx === 0 ? 18 : 4,
                  background: 'rgba(26, 15, 10, 0.92)',
                  border: '1px solid #E5C178',
                  color: '#FFF6DE',
                  fontSize: 12,
                  fontWeight: 700,
                  padding: '1px 6px',
                  borderRadius: 4,
                }}
              >
                {sk.keyCap}
              </span>
            </button>
          );
        })}

        {/* Auto-Combat Toggle Orb */}
        <button
          type="button"
          title="Bật/tắt Tự động chiến đấu (Auto AI)"
          onClick={() => {
            sfx.click();
            setAutoMode((v) => !v);
            pushToast(!autoMode ? 'Đã bật chế độ Tự Động Chiến Đấu (Auto AI)!' : 'Đã tắt Auto AI.', 'info');
          }}
          style={{
            position: 'absolute',
            right: 2,
            top: 162,
            width: 88,
            height: 88,
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            zIndex: 8,
            filter: autoMode ? 'drop-shadow(0 0 18px rgba(255, 224, 122, 0.98))' : 'none',
          }}
        >
          <img
            src={autoMode ? '/assets/hud/hud_btn_auto_hover.png' : '/assets/hud/hud_btn_auto_normal.png'}
            alt="Auto"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </button>

        {/* Interact / Shrine Cutscene Orb */}
        <button
          type="button"
          title="Tương tác / Đối thoại Yukina [G]"
          onClick={() => {
            sfx.click();
            setShowDialogue(true);
          }}
          style={{
            position: 'absolute',
            right: 54,
            bottom: 8,
            width: 84,
            height: 84,
            background: 'transparent',
            border: 'none',
            padding: 0,
            cursor: 'pointer',
            zIndex: 8,
          }}
        >
          <img
            src="/assets/hud/hud_btn_interact_normal.png"
            alt="Interact"
            style={{ width: '100%', height: '100%', objectFit: 'contain' }}
          />
        </button>
      </div>

      {/* ================= STAGE 5 OVERLAYS ================= */}
      {showDialogue && <DialogueOverlay onClose={() => setShowDialogue(false)} />}

      {showPause && (
        <PauseModal
          realmName={realm.name}
          onResume={() => {
            sfx.click();
            setShowPause(false);
          }}
          onRestart={resetBattle}
        />
      )}

      {battleResult && (
        <BattleResultOverlay
          outcome={battleResult}
          initialFaction={selectedRealm}
          stats={{ durationSec: elapsedSec, totalDamage, maxCombo }}
          onReplay={resetBattle}
        />
      )}
    </div>
  );
};
