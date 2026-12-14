const items = [
  { x: 0, y: 26, size: 156, frame: 'idle', icon: 'jade_necklace', key: 'Z', count: 3, label: 'Ngọc Bích' },
  { x: 96, y: 0, size: 184, frame: 'active', icon: 'dragon_egg', key: 'X', count: 2, label: 'Long Châu' },
  { x: 212, y: 26, size: 156, frame: 'idle', icon: 'flame_crown', key: 'C', count: 4, label: 'Hỏa Quan' },
];
const skills = [
  { x: 112, y: -12, size: 144, image: 'lightning', key: '1', name: 'Kiếm Hành Quyết' },
  { x: 244, y: 28, size: 116, image: 'vortex', key: '2', name: 'Tam Đao Luân Hồi' },
  { x: 2, y: 120, size: 118, image: 'wave', key: '3', name: 'Thủy Triều Phá' },
  { x: 34, y: 262, size: 116, image: 'fate', key: '4', name: 'Định Mệnh Xúc Xắc' },
];

interface StaticCombatHudProps {
  onSkill: () => void;
  disabled: boolean;
}

export function StaticCombatHud({ onSkill, disabled }: StaticCombatHudProps) {
  return <>
    <div className="combat-items cinematic-items" aria-label="Vật phẩm">
      {items.map((item, index) => <div className="cinematic-item" key={item.key}
        style={{ left: item.x, top: item.y, width: item.size, height: item.size, zIndex: index === 1 ? 5 : 2 }}>
        <img className="cinematic-slot-frame" src={`/assets/hud/hud_quickslot_${item.frame}.png`} alt="" />
        <img className="cinematic-item-icon" src={`/assets/icons/item_${item.icon}.png`} alt={item.label} />
        <span className="cinematic-keycap">{item.key} · ×{item.count}</span>
      </div>)}
    </div>
    <div className="combat-skills cinematic-skills" aria-label="Kỹ năng">
      <button type="button" className="cinematic-skill cinematic-core" aria-label="Đánh thường"
        onClick={onSkill} disabled={disabled} style={{ left: 112, top: 116, width: 190, height: 190 }}>
        <img src="/assets/hud/hud_skill_core_tiger_normal.png" alt="Đánh thường" /><span className="cinematic-keycap">J</span>
      </button>
      {skills.map(skill => <button type="button" className="cinematic-skill" key={skill.key}
        aria-label={skill.name} onClick={onSkill} disabled={disabled}
        style={{ left: skill.x, top: skill.y, width: skill.size, height: skill.size }}>
        <img src={`/assets/hud/hud_skill_orb_${skill.image}.png`} alt={skill.name} />
        <span className="cinematic-keycap" style={{ right: skill.key === '1' ? 22 : 6, bottom: skill.key === '1' ? 18 : 4 }}>{skill.key}</span>
      </button>)}
      <div className="cinematic-skill cinematic-auto"><img src="/assets/hud/hud_btn_auto_normal.png" alt="Tự động" /></div>
      <div className="cinematic-skill cinematic-interact"><img src="/assets/hud/hud_btn_interact_normal.png" alt="Tương tác" /></div>
    </div>
  </>;
}
