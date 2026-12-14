import { useEffect, useRef, useState, type PointerEvent } from 'react';
import './creatorWheel.css';

import { WheelIcon, type WheelSymbol } from './WheelIcon';

export const menus = [
  { id: 'preset', label: 'Mẫu sẵn', children: [] },
  { id: 'hair', label: 'Tóc', children: [
    { id: 'style', label: 'Kiểu tóc' },
    { id: 'color', label: 'Màu tóc' },
  ] },
  { id: 'face', label: 'Khuôn mặt', children: [
    { id: 'brow', label: 'Lông mày' },
    { id: 'eye', label: 'Mắt' },
    { id: 'nose', label: 'Mũi' },
    { id: 'lips', label: 'Môi' },
  ] },
  { id: 'body', label: 'Trang phục', children: [
    { id: 'outfit', label: 'Y phục' },
    { id: 'trim', label: 'Phụ kiện' },
  ] },
  { id: 'voice', label: 'Giọng nói', children: [] },
] as const;

type Item = { readonly id: WheelSymbol; readonly label: string };
type Props = { category: string; subCategory: string; onSelect: (category: string, subCategory: string) => void };
const wrap = (value: number, count: number) => ((value % count) + count) % count;
const distance = (value: number, count: number) => wrap(value + count / 2, count) - count / 2;

function Arc({ items, selected, secondary = false, onChange }: {
  items: readonly Item[]; selected: string; secondary?: boolean; onChange: (id: string) => void;
}) {
  const index = Math.max(0, items.findIndex(item => item.id === selected));
  const [phase, setPhase] = useState(index);
  const [moving, setMoving] = useState(false);
  const current = useRef(index);
  const frame = useRef(0);
  const element = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: number; y: number; phase: number; moved: boolean; scale: number } | null>(null);
  const suppressClick = useRef(false);
  const lastWheel = useRef(0);
  const callbacks = useRef({ onChange, items, index });
  callbacks.current = { onChange, items, index };
  const update = (value: number) => { current.current = value; setPhase(value); };
  const animate = (target: number) => {
    cancelAnimationFrame(frame.current);
    if (Math.abs(target - current.current) < 0.001 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { update(target); setMoving(false); return; }
    setMoving(true);
    const from = current.current;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 460);
      update(from + (target - from) * (1 - Math.pow(1 - t, 4)));
      if (t < 1) frame.current = requestAnimationFrame(tick);
      else setMoving(false);
    };
    frame.current = requestAnimationFrame(tick);
  };
  useEffect(() => {
    animate(current.current + distance(index - current.current, items.length));
    return () => cancelAnimationFrame(frame.current);
  // Selection changes determine the nearest cyclic destination.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, items.length]);
  useEffect(() => {
    const node = element.current;
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      const delta = Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
      if (Math.abs(delta) < 4 || performance.now() - lastWheel.current < 190) return;
      lastWheel.current = performance.now();
      const { items: options, index: active, onChange: change } = callbacks.current;
      change(options[wrap(active + Math.sign(delta), options.length)].id);
    };
    node?.addEventListener('wheel', wheel, { passive: false });
    return () => node?.removeEventListener('wheel', wheel);
  }, []);
  const finishDrag = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId) return;
    drag.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    if (gesture.moved) {
      suppressClick.current = true;
      const destination = cancelled ? index : Math.round(current.current);
      animate(current.current + distance(destination - current.current, items.length));
      if (!cancelled) onChange(items[wrap(destination, items.length)].id);
    }
  };
  return <div ref={element} className={`creator-wheel__arc ${secondary ? 'creator-wheel__arc--secondary' : ''} ${moving ? 'is-moving' : ''}`}
    role="group" aria-label={secondary ? 'Chi tiết ngoại hình' : 'Danh mục ngoại hình'}
    onPointerDown={event => {
      if (event.button !== 0 || !event.isPrimary) return;
      suppressClick.current = false;
      drag.current = { id: event.pointerId, y: event.clientY, phase: current.current, moved: false,
        scale: Math.max(.01, event.currentTarget.getBoundingClientRect().height / 750) };
    }}
    onPointerMove={event => {
      const gesture = drag.current;
      if (!gesture || gesture.id !== event.pointerId) return;
      const delta = (event.clientY - gesture.y) / gesture.scale;
      if (Math.abs(delta) < 8 && !gesture.moved) return;
      gesture.moved = true;
      setMoving(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      cancelAnimationFrame(frame.current);
      update(gesture.phase - delta / 153);
    }}
    onPointerUp={event => finishDrag(event)} onPointerCancel={event => finishDrag(event, true)}
    onLostPointerCapture={event => { if (event.target === event.currentTarget) finishDrag(event, true); }}
    onPointerLeave={event => { if (drag.current && !drag.current.moved) drag.current = null; }}>
    {items.map((item, i) => {
      const offset = secondary ? distance(i - phase - .5, items.length) + .5 : distance(i - phase, items.length);
      const angle = offset * (secondary ? 0.265 : 0.34);
      const radius = secondary ? 586 : 450;
      const x = -260 + Math.cos(angle) * radius;
      const y = 495 + Math.sin(angle) * radius;
      const active = item.id === selected;
      const opacity = moving ? Math.max(0, Math.min(1, (items.length / 2 - Math.abs(offset - (secondary ? .5 : 0))) / 0.32)) : 1;
      return <button key={item.id} type="button" className={`creator-wheel__item ${active ? 'is-selected' : ''}`}
        style={{ left: x, top: y - 130, opacity, transform: `translate(-50%, -50%) scale(${1 - Math.min(1, Math.abs(offset)) * 0.2})` }}
        aria-label={item.label} aria-pressed={active} data-option={item.id}
        onDragStart={event => event.preventDefault()}
        onClick={event => { if (suppressClick.current && event.detail !== 0) { suppressClick.current = false; return; } onChange(item.id); }}
        onKeyDown={event => {
          const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : event.key === 'ArrowUp' || event.key === 'ArrowLeft' ? -1 : 0;
          if (!step && event.key !== 'Home' && event.key !== 'End') return;
          event.preventDefault();
          const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : wrap(index + step, items.length);
          event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus({ preventScroll: true });
          onChange(items[next].id);
        }}>
        <WheelIcon id={item.id}/>
        <span className="creator-wheel__item-label">{item.label}</span>
      </button>;
    })}
  </div>;
}

export function CreatorWheel({ category, subCategory, onSelect }: Props) {
  const menu = menus.find(item => item.id === category) ?? menus[2];
  const selected = menu.children.find(item => item.id === subCategory) ?? menu.children[0];
  return <nav className="creator-wheel" aria-label="Tùy chỉnh nhân vật">
    <svg className="creator-wheel__ornament" width="430" height="750" viewBox="0 130 430 750" aria-hidden="true">
      <circle cx="-260" cy="495" r="450" />
      {selected && <circle cx="-260" cy="495" r="586" />}
    </svg>
    <div className={`creator-wheel__capsule ${selected ? '' : 'creator-wheel__capsule--single'}`} />
    <Arc items={menus} selected={menu.id} onChange={id => {
      const next = menus.find(item => item.id === id)!;
      onSelect(id, id === 'face' ? 'eye' : next.children[0]?.id ?? '');
    }} />
    {selected && <Arc key={menu.id} secondary items={menu.children} selected={selected.id} onChange={id => onSelect(menu.id, id)} />}
    <span className="creator-wheel__hint">KÉO HOẶC CUỘN ĐỂ CHỌN</span>
  </nav>;
}
