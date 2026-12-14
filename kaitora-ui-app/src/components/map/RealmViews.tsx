import { MapLight } from './DragonLight';
import { RealmLight, IslandLight } from './RealmLight';
import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { REALMS, type FactionId, type RealmData } from '../../data/gameData';

interface Selection {
  select: (id: FactionId) => void;
}

interface DeckProps extends Selection {
  activeIndex: number;
  cycle: (step: number) => void;
}

export function RealmCards({ activeIndex, select, cycle }: DeckProps) {
  const deck = useRef<HTMLDivElement>(null);
  const previous = useRef(activeIndex);
  // The third card wraps between the two outer slots, behind the selected pair.
  useLayoutEffect(() => {
    const old = previous.current;
    previous.current = activeIndex;
    if (old === activeIndex || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const wrap = REALMS.find((_, i) => i !== old && i !== activeIndex);
    const card = deck.current?.querySelector<HTMLElement>('[data-id="' + wrap?.id + '"]');
    if (!card) return;
    const side = card.dataset.slot === 'right' ? 1 : -1;
    const position = (edge: number) => 'translateX(' + edge * side * 110 + 'px)';
    const art = card.querySelector('.realm-art');
    card.getAnimations().forEach((animation) => animation.finish());
    art?.animate(
      [
        { transform: position(-1), opacity: 0 },
        { transform: position(1), opacity: 0, offset: 0.32 },
        { transform: 'translateX(0)', opacity: 1 },
      ],
      { duration: 510, easing: 'ease-out' },
    );
  }, [activeIndex]);
  const start = useRef<{ x: number; y: number; pointer: number } | null>(null);
  const swiped = useRef(false);
  return (
    <div
      ref={deck}
      className="realm-deck"
      role="group"
      aria-label="Thẻ vùng đất"
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        swiped.current = false;
        start.current = { x: event.clientX, y: event.clientY, pointer: event.pointerId };
        (event.target as Element).setPointerCapture(event.pointerId);
      }}
      onPointerCancel={() => {
        start.current = null;
      }}
      onPointerUp={(event) => {
        const from = start.current;
        if (!from || from.pointer !== event.pointerId) return;
        start.current = null;
        const dx = event.clientX - from.x;
        if (Math.abs(dx) < 35 || Math.abs(dx) < Math.abs(event.clientY - from.y)) return;
        swiped.current = true;
        cycle(dx < 0 ? 1 : -1);
      }}
      onClickCapture={(event) => {
        if (swiped.current && event.detail) event.stopPropagation();
      }}
    >
      {REALMS.map((realm, i) => {
        const offset = (i - activeIndex + REALMS.length) % REALMS.length;
        const slot = offset === 0 ? 'center' : offset === 1 ? 'right' : 'left';
        return (
          <button
            className="map-region realm-card"
            key={realm.id}
            type="button"
            data-slot={slot}
            data-id={realm.id}
            aria-pressed={offset === 0}
            aria-label={realm.name}
            onClick={() => select(realm.id)}
          >
            <span className="realm-art" style={{ '--art': 'url(' + realm.cardImg + ')' } as CSSProperties}>
              <img src={realm.cardImg} alt="" draggable={false} />
              <MapLight id={realm.id}><RealmLight id={realm.id}/></MapLight>
              <span className="realm-glint" aria-hidden="true" />
              <span className="realm-title">
                <strong>{realm.name}</strong>
                <span>{realm.subtitle}</span>
              </span>
            </span>
          </button>
        );
      })}
      {([-1, 1] as const).map((step) => (
        <button
          key={step}
          type="button"
          className="realm-arrow"
          onClick={() => cycle(step)}
          aria-label={step === -1 ? 'Vùng trước' : 'Vùng tiếp theo'}
        >
          <img
            src={'/assets/frames_buttons/arrow_carousel_' + (step === -1 ? 'left' : 'right') + '.png'}
            alt=""
          />
        </button>
      ))}
    </div>
  );
}

interface IslandProps extends Selection {
  active: RealmData;
  enter: () => void;
}

export function WorldIslands({ active, select, enter }: IslandProps) {
  return (
    <div className="realm-islands" role="group" aria-label="Các đảo trên bản đồ">
      {REALMS.map((realm) => (
        <button
          key={realm.id}
          type="button"
          data-id={realm.id}
          className="map-region realm-island"
          style={{ left: realm.worldPin.x, top: realm.worldPin.y }}
          aria-label={realm.name}
          aria-pressed={realm.id === active.id}
          onClick={() => select(realm.id)}
          onDoubleClick={enter}
        >
          <MapLight id={realm.id} world><IslandLight id={realm.id}/></MapLight>
          <span className="island-tag">
            <img src={realm.victoryCrest} alt="" />
            <strong>{realm.name}</strong>
            <span>Cấp {realm.recommendedLv}</span>
          </span>
        </button>
      ))}
      <div className="island-lore" key={active.id}>
        <strong>{active.name}</strong>
        <p>{active.lore}</p>
      </div>
    </div>
  );
}
