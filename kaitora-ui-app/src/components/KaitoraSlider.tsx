import React from 'react';

interface KaitoraSliderProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (val: number) => void;
}

export const KaitoraSlider: React.FC<KaitoraSliderProps> = ({
  value,
  min = 0,
  max = 100,
  onChange,
}) => {
  const pct = ((value - min) / Math.max(1, max - min)) * 100;
  return (
    <div className="k-slider-wrap">
      <div className="k-slider-track" />
      <div className="k-slider-fill" style={{ width: `${pct}%` }} />
      <img
        className="k-slider-knob"
        src="/assets/frames_buttons/slider_diamond_knob.png"
        alt=""
        style={{ left: `${pct}%` }}
      />
      <input
        className="k-slider-input"
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
};
