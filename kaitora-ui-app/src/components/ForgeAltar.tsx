import type { InventoryItem } from '../data/gameData';
import { sfx } from '../audio/sfx';
import './forgeAltar.css';

interface MaterialProps {
  egg?: boolean;
  active: boolean;
  onToggle: () => void;
}

function Material({ egg, active, onToggle }: MaterialProps) {
  const label = egg ? 'Trứng Rồng' : 'Cuộn Phong Ấn';
  const hint = egg ? 'Bật hoặc tắt hào quang của Trứng Rồng. Không thay đổi chỉ số.'
    : 'Gắn hoặc tháo xúc tác. Mỗi lần cường hóa tăng thêm 2 Tấn công và 2 Tốc đánh khi gắn.';
  return <button type="button" className="forge-material" data-side={egg ? 'left' : 'right'}
    title={hint} aria-label={label} aria-pressed={active}
    onClick={() => { sfx.click(); onToggle(); }} onMouseEnter={() => sfx.hover()}>
    <span className="forge-socket">
      <img src={egg ? '/assets/icons/item_dragon_egg.png' : '/assets/icons/item_bound_scroll.png'} alt="" />
      <i aria-hidden="true" />
    </span>
    <span>{label}</span>
    <small>{egg ? (active ? 'Tắt hào quang' : 'Bật hào quang') : (active ? 'Tháo xúc tác' : 'Gắn xúc tác')}</small>
  </button>;
}

interface ForgeAltarProps {
  item: InventoryItem;
  light: boolean;
  catalyst: boolean;
  sequence?: number;
  toggleLight: () => void;
  toggleCatalyst: () => void;
}

export function ForgeAltar({ item, light, catalyst, sequence, toggleLight, toggleCatalyst }: ForgeAltarProps) {
  return <section className="forge-altar" aria-label="Lò rèn" data-rarity={item.rarity} data-light={light}>
    <img className="forge-mandala" src="/assets/hud/skilltree_mandala_rings.png" alt="" />
    <svg className="forge-engraving" viewBox="-500 -260 1000 520" aria-hidden="true">
      <circle r="236" strokeWidth="1"/><circle r="230" strokeDasharray="1 7" strokeWidth="5" />
      {[0, 180].map(angle => <g key={angle} transform={'rotate(' + angle + ')'}>
        <path d="M202 0H329M227 -5H298L305 0 298 5H227"/>
        <path d="M267 -9l7 9-7 9-7-9Z" fill="#fce6a3"/>
      </g>)}
    </svg>
    <Material egg active={light} onToggle={toggleLight} />
    <Material active={catalyst} onToggle={toggleCatalyst} />
    <div className="forge-gem" key={item.id}>
      <img className="forge-rim" src="/assets/hud/enhance_diamond_frame.png" alt="" />
      <div className="forge-enamel">
        {light && <img src="/assets/characters_maps/char_dragon_halo_emblem.png" alt="" />}
      </div>
      <svg viewBox="-210 -210 420 420" aria-hidden="true">
        <path d="M0 -202L202 0 0 202 -202 0Z" stroke="#f3d392" strokeWidth="2"/>
        {[0, 90, 180, 270].map(angle => <g key={angle} transform={'rotate(' + angle + ')'}>
          <path d="M-79 -118L-37 -160H-24L0 -184L24 -160H37L79 -118"/>
          <path d="M-12 -183L0 -202L12 -183L0 -164Z" fill="#734020"/>
          <path d="M-5 -183L0 -193L5 -183L0 -173Z" fill="#ffe6a1"/>
        </g>)}
      </svg>
      <div className="forge-float"><img className="forge-object" src={item.icon} data-item={item.id} alt="" /></div>
      {light && <div className="forge-sparks" aria-hidden="true">{[0,1,2,3,4,5].map(i => <i key={i}/>)}</div>}
    </div>
    {sequence && <div className="forge-burst" key={sequence} aria-hidden="true">
      {Array.from({length: 16}, (_, i) => <i key={i} style={{ rotate: (22.5 * i) + 'deg' }}/>) }
    </div>}
    <h2>{item.name}</h2>
  </section>;
}
