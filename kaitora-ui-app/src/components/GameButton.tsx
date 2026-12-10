import React, { useState } from 'react';
import { sfx } from '../audio/sfx';

export type ButtonVariant =
  | 'cta_primary'
  | 'cta_crimson'
  | 'menu_active'
  | 'menu_teal'
  | 'dark_secondary'
  | 'gold_confirm'
  | 'help_diamond';

const VARIANT_BASE: Record<ButtonVariant, string> = {
  cta_primary: '/assets/frames_buttons/btn_cta_primary',
  cta_crimson: '/assets/frames_buttons/btn_cta_crimson',
  menu_active: '/assets/frames_buttons/btn_menu_active',
  menu_teal: '/assets/frames_buttons/btn_menu_teal',
  dark_secondary: '/assets/frames_buttons/btn_dark_secondary',
  gold_confirm: '/assets/frames_buttons/btn_gold_confirm',
  help_diamond: '/assets/frames_buttons/btn_help_diamond',
};

interface GameButtonProps {
  variant: ButtonVariant;
  width: number;
  height: number;
  onClick?: () => void;
  disabled?: boolean;
  children?: React.ReactNode;
  fontSize?: number;
  style?: React.CSSProperties;
  className?: string;
  title?: string;
  silent?: boolean;
}

export const GameButton: React.FC<GameButtonProps> = ({
  variant,
  width,
  height,
  onClick,
  disabled = false,
  children,
  fontSize = 26,
  style,
  className = '',
  title,
  silent = false,
}) => {
  const [hovered, setHovered] = useState(false);
  const [pressed, setPressed] = useState(false);

  const state = disabled ? 'disabled' : pressed ? 'pressed' : hovered ? 'hover' : 'normal';
  const imgSrc = `${VARIANT_BASE[variant]}_${state}.png`;

  return (
    <button
      type="button"
      disabled={disabled}
      title={title}
      className={`g-btn ${className}`}
      style={{ width, height, ...style }}
      onMouseEnter={() => {
        if (!disabled) {
          setHovered(true);
          if (!silent) sfx.hover();
        }
      }}
      onMouseLeave={() => {
        setHovered(false);
        setPressed(false);
      }}
      onMouseDown={() => {
        if (!disabled) setPressed(true);
      }}
      onMouseUp={() => setPressed(false)}
      onClick={() => {
        if (!disabled) {
          if (!silent) sfx.click();
          onClick?.();
        }
      }}
    >
      <img className="g-btn-bg" src={imgSrc} alt="" draggable={false} />
      {children !== undefined && (
        <span
          className="g-btn-label"
          style={{
            fontSize,
            opacity: disabled ? 0.65 : 1,
            color: variant === 'gold_confirm' ? '#F6D788' : '#FFF7E2',
          }}
        >
          {children}
        </span>
      )}
    </button>
  );
};
