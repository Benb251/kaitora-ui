import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import {
  FactionId,
  HeroData,
  INITIAL_HEROES,
  INITIAL_INVENTORY,
  INITIAL_SKILLS,
  InventoryItem,
  ScreenId,
  SkillNode,
} from '../data/gameData';
import { livePortraitPreview } from '../components/portrait/preview';
import { sfx } from '../audio/sfx';

const preview = new URLSearchParams(window.location.search);
type CombatView = 'cinematic' | 'victory' | 'defeat';
const initialResult = preview.get('result');
const initialCombatView: CombatView = preview.get('screen') === 'combat' && (initialResult === 'victory' || initialResult === 'defeat')
  ? initialResult : 'cinematic';
const previewRealm = preview.get('realm');
const initialRealm: FactionId = previewRealm === 'dragon' || previewRealm === 'deer' || previewRealm === 'spider'
  ? previewRealm : preview.get('screen') === 'combat' ? 'spider' : 'dragon';

export interface CreatorConfig {
  category: 'preset' | 'hair' | 'face' | 'body' | 'voice';
  subCategory: 'brow' | 'eye' | 'nose' | 'lips';
  eyeStyle: number; // 0..3
  irisColor: string;
  brightness: number; // 0..100
  saturation: number; // 0..100
  irisSize: number; // 0..100
  lockGaze: boolean;
}

export interface SettingsConfig {
  // Đồ họa
  resolution: string;
  displayMode: string;
  renderScale: number;
  vramBudget: number;
  overallQuality: string;
  objectQuality: string;
  textureFiltering: string;
  // Trò chơi
  difficulty: string;
  language: string;
  autoLockTarget: boolean;
  cameraShake: boolean;
  // Giao diện
  showDamageNumbers: boolean;
  showMinimap: boolean;
  showSubtitles: boolean;
  hudScale: number;
  // Âm thanh
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  voiceVolume: number;
  // Tay cầm
  vibration: boolean;
  invertCameraY: boolean;
  aimAssist: boolean;
}

export const DEFAULT_SETTINGS: SettingsConfig = {
  resolution: '1920 × 1080',
  displayMode: 'Toàn màn hình',
  renderScale: 75,
  vramBudget: 80,
  overallQuality: 'Tùy chỉnh',
  objectQuality: 'Trung bình',
  textureFiltering: '1× (Lọc ba tuyến)',
  difficulty: 'Cân bằng',
  language: 'Tiếng Việt',
  autoLockTarget: true,
  cameraShake: true,
  showDamageNumbers: true,
  showMinimap: true,
  showSubtitles: true,
  hudScale: 100,
  masterVolume: 80,
  sfxVolume: 85,
  musicVolume: 70,
  voiceVolume: 90,
  vibration: true,
  invertCameraY: false,
  aimAssist: true,
};

export const DEFAULT_CREATOR: CreatorConfig = {
  category: 'face',
  subCategory: 'eye',
  eyeStyle: 0,
  irisColor: '#81429E',
  brightness: 65,
  saturation: 35,
  irisSize: 65,
  lockGaze: false,
};

interface ToastMsg {
  id: number;
  text: string;
  kind: 'info' | 'success' | 'warn';
}

interface GameContextValue {
  screen: ScreenId;
  prevScreen: ScreenId;
  loadingTarget: ScreenId;
  navigate: (target: ScreenId, withLoading?: boolean) => void;
  goBack: () => void;

  // Currencies
  gold: number;
  crystal: number;
  shard: number;
  addCurrencies: (dGold: number, dCrystal: number, dShard: number) => void;

  // Heroes
  heroes: HeroData[];
  selectedHeroId: string;
  setSelectedHeroId: (id: string) => void;
  selectedHero: HeroData;
  levelUpSelectedHero: () => boolean;

  // Inventory & Enhancement
  inventory: InventoryItem[];
  selectedEnhanceItemId: string;
  setSelectedEnhanceItemId: (id: string) => void;
  enhanceSelectedItem: (useCatalyst: boolean) => { ok: boolean; reason?: string; newLevel?: number };

  // Skill Tree
  skills: SkillNode[];
  skillPoints: number;
  upgradeSkillNode: (id: string) => boolean;

  // Creator
  creator: CreatorConfig;
  setCreator: React.Dispatch<React.SetStateAction<CreatorConfig>>;
  resetCreator: () => void;

  // Realm & Map
  selectedRealm: FactionId;
  setSelectedRealm: (f: FactionId) => void;
  combatView: CombatView;
  rollCombatResult: () => void;
  returnToCombat: () => void;

  // Settings
  settings: SettingsConfig;
  applySettings: (next: SettingsConfig) => void;

  // Dev & QA overlays
  showSafeArea: boolean;
  setShowSafeArea: React.Dispatch<React.SetStateAction<boolean>>;
  muted: boolean;
  toggleMute: () => void;

  // Modal & Toast
  helpModal: { title: string; body: string } | null;
  openHelp: (title: string, body: string) => void;
  closeHelp: () => void;
  toasts: ToastMsg[];
  pushToast: (text: string, kind?: ToastMsg['kind']) => void;
}

const GameContext = createContext<GameContextValue | null>(null);

export const GameProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [screen, setScreen] = useState<ScreenId>(() => {
    const target = preview.get('screen');
    if (target === 'loading' || target === 'mapselect' || target === 'combat') return target;
    return livePortraitPreview ? 'character' : 'title';
  });
  const [prevScreen, setPrevScreen] = useState<ScreenId>('title');
  const [loadingTarget, setLoadingTarget] = useState<ScreenId>('character');

  const [gold, setGold] = useState(220924);
  const [crystal, setCrystal] = useState(141124);
  const [shard, setShard] = useState(5724);

  const [heroes, setHeroes] = useState<HeroData[]>(INITIAL_HEROES);
  const [selectedHeroId, setSelectedHeroId] = useState<string>('akihiro');

  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [selectedEnhanceItemId, setSelectedEnhanceItemId] = useState<string>('mikaela_blade');

  const [skills, setSkills] = useState<SkillNode[]>(INITIAL_SKILLS);
  const [skillPoints, setSkillPoints] = useState<number>(3);

  const [creator, setCreator] = useState<CreatorConfig>(DEFAULT_CREATOR);
  const [selectedRealm, setSelectedRealm] = useState<FactionId>(initialRealm);
  const [combatView, setCombatView] = useState<CombatView>(initialCombatView);
  const rollCombatResult = useCallback(() => {
    setCombatView(Math.random() < 0.5 ? 'victory' : 'defeat');
  }, []);
  const returnToCombat = useCallback(() => setCombatView('cinematic'), []);
  const [settings, setSettings] = useState<SettingsConfig>(DEFAULT_SETTINGS);

  const [showSafeArea, setShowSafeArea] = useState(false);
  const [muted, setMuted] = useState(false);
  const [helpModal, setHelpModal] = useState<{ title: string; body: string } | null>(null);
  const [toasts, setToasts] = useState<ToastMsg[]>([]);
  const toastSeq = useRef(1);

  const pushToast = useCallback((text: string, kind: ToastMsg['kind'] = 'info') => {
    const id = toastSeq.current++;
    setToasts((prev) => [...prev.slice(-3), { id, text, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const navigate = useCallback(
    (target: ScreenId, withLoading = false) => {
      if (target === screen) return;
      // URL previews apply only on entry; normal navigation returns to the static battle scene.
      if (target === 'combat' || screen === 'combat') setCombatView('cinematic');
      setPrevScreen(screen);
      if (withLoading) {
        setLoadingTarget(target);
        setScreen('loading');
      } else {
        setScreen(target);
      }
    },
    [screen]
  );

  const goBack = useCallback(() => {
    sfx.back();
    if (screen === 'skilltree' || screen === 'enhance') {
      setScreen('character');
    } else if (screen === 'combat') {
      setCombatView('cinematic');
      setScreen('mapselect');
    } else if (screen === 'mapselect' || screen === 'settings' || screen === 'creator') {
      setScreen(prevScreen === 'loading' || prevScreen === screen ? 'title' : prevScreen);
    } else {
      setScreen('title');
    }
  }, [screen, prevScreen]);

  const addCurrencies = useCallback((dGold: number, dCrystal: number, dShard: number) => {
    setGold((g) => Math.max(0, g + dGold));
    setCrystal((c) => Math.max(0, c + dCrystal));
    setShard((s) => Math.max(0, s + dShard));
  }, []);

  const selectedHero = heroes.find((h) => h.id === selectedHeroId) || heroes[0];

  const levelUpSelectedHero = useCallback(() => {
    const cost = 4500;
    if (gold < cost) {
      sfx.error();
      pushToast('Không đủ Vàng (cần 4.500) để nâng cấp nhân vật!', 'warn');
      return false;
    }
    setGold((g) => g - cost);
    setHeroes((prev) =>
      prev.map((h) =>
        h.id !== selectedHeroId
          ? h
          : {
              ...h,
              level: h.level + 1,
              maxHp: h.maxHp + 180,
              hp: h.maxHp + 180,
              maxMp: h.maxMp + 60,
              mp: h.maxMp + 60,
              stats: {
                ...h.stats,
                str: h.stats.str + 6,
                vit: h.stats.vit + 9,
                int: h.stats.int + 7,
                def: h.stats.def + 4,
              },
            }
      )
    );
    setSkillPoints((p) => p + 1);
    sfx.upgrade();
    pushToast(`${selectedHero.name} tăng lên Cấp ${selectedHero.level + 1}! (+1 Điểm Kỹ Năng)`, 'success');
    return true;
  }, [gold, selectedHeroId, selectedHero.name, selectedHero.level, pushToast]);

  const enhanceSelectedItem = useCallback(
    (useCatalyst: boolean) => {
      const item = inventory.find((it) => it.id === selectedEnhanceItemId);
      if (!item) return { ok: false, reason: 'Chưa chọn trang bị.' };
      if (item.level >= item.maxLevel) {
        sfx.error();
        pushToast(`${item.name} đã đạt cấp cường hóa tối đa (+${item.maxLevel})!`, 'warn');
        return { ok: false, reason: 'Đã tối đa.' };
      }
      const cost = item.enhanceCost + (item.level - 5) * 1200;
      const finalCost = Math.max(4000, cost);
      if (crystal < finalCost) {
        sfx.error();
        pushToast(`Không đủ Pha Lê (cần ${finalCost.toLocaleString('vi-VN')})!`, 'warn');
        return { ok: false, reason: 'Thiếu pha lê.' };
      }
      setCrystal((c) => c - finalCost);
      const bonusAtk = useCatalyst ? 6 : 4;
      const bonusCrit = 2;
      const bonusSpd = useCatalyst ? 7 : 5;
      const nextLv = item.level + 1;
      setInventory((prev) =>
        prev.map((it) =>
          it.id !== item.id
            ? it
            : {
                ...it,
                level: nextLv,
                attack: it.attack + bonusAtk,
                critRate: it.critRate + bonusCrit,
                attackSpeed: it.attackSpeed + bonusSpd,
              }
        )
      );
      // Reflect power gain on active hero bonus stats
      setHeroes((prev) =>
        prev.map((h) =>
          h.id !== selectedHeroId
            ? h
            : {
                ...h,
                stats: {
                  ...h.stats,
                  strBonus: h.stats.strBonus + bonusAtk,
                  defBonus: h.stats.defBonus + 2,
                },
              }
        )
      );
      sfx.enhanceForge();
      pushToast(`Cường hóa thành công: +${nextLv} ${item.name}!`, 'success');
      return { ok: true, newLevel: nextLv };
    },
    [inventory, selectedEnhanceItemId, crystal, selectedHeroId, pushToast]
  );

  const upgradeSkillNode = useCallback(
    (id: string) => {
      const node = skills.find((s) => s.id === id);
      if (!node) return false;
      if (skillPoints <= 0) {
        sfx.error();
        pushToast('Hết Điểm Kỹ Năng! Hãy nâng cấp nhân vật để nhận thêm.', 'warn');
        return false;
      }
      if (node.level >= node.maxLevel) {
        sfx.error();
        pushToast(`${node.name} đã đạt cấp tối đa!`, 'warn');
        return false;
      }
      setSkillPoints((p) => p - 1);
      setSkills((prev) =>
        prev.map((s) =>
          s.id !== id
            ? s
            : {
                ...s,
                unlocked: true,
                level: s.level + 1,
                damagePct: s.unlocked ? s.damagePct + s.damageStep : s.damagePct,
                manaCost: s.unlocked ? Math.max(0, s.manaCost + s.manaStep) : s.manaCost,
              }
        )
      );
      sfx.upgrade();
      pushToast(
        node.unlocked
          ? `Đã nâng ${node.name} lên Cấp ${node.level + 1}!`
          : `Đã mở khóa nhánh kỹ năng: ${node.name}!`,
        'success'
      );
      return true;
    },
    [skills, skillPoints, pushToast]
  );

  const resetCreator = useCallback(() => {
    setCreator(DEFAULT_CREATOR);
    sfx.click();
    pushToast('Đã khôi phục thông số ngoại hình mặc định.', 'info');
  }, [pushToast]);

  const applySettings = useCallback(
    (next: SettingsConfig) => {
      setSettings(next);
      sfx.masterVolume = next.masterVolume / 100;
      sfx.sfxVolume = next.sfxVolume / 100;
      sfx.upgrade();
      pushToast('Đã lưu và áp dụng cài đặt trò chơi.', 'success');
    },
    [pushToast]
  );

  const toggleMute = useCallback(() => {
    setMuted((m) => {
      sfx.muted = !m;
      return !m;
    });
  }, []);

  const openHelp = useCallback((title: string, body: string) => {
    sfx.click();
    setHelpModal({ title, body });
  }, []);

  const closeHelp = useCallback(() => {
    sfx.back();
    setHelpModal(null);
  }, []);

  return (
    <GameContext.Provider
      value={{
        screen,
        prevScreen,
        loadingTarget,
        navigate,
        goBack,
        gold,
        crystal,
        shard,
        addCurrencies,
        heroes,
        selectedHeroId,
        setSelectedHeroId,
        selectedHero,
        levelUpSelectedHero,
        inventory,
        selectedEnhanceItemId,
        setSelectedEnhanceItemId,
        enhanceSelectedItem,
        skills,
        skillPoints,
        upgradeSkillNode,
        creator,
        setCreator,
        resetCreator,
        selectedRealm,
        setSelectedRealm,
        combatView,
        rollCombatResult,
        returnToCombat,
        settings,
        applySettings,
        showSafeArea,
        setShowSafeArea,
        muted,
        toggleMute,
        helpModal,
        openHelp,
        closeHelp,
        toasts,
        pushToast,
      }}
    >
      {children}
    </GameContext.Provider>
  );
};

export function useGame(): GameContextValue {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used inside GameProvider');
  return ctx;
}
