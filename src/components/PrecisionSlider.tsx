import React from 'react';
import {RotateCcw} from 'lucide-react';

interface PrecisionSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  unit?: string;
  onChange: (val: number) => void;
  onCommit?: (label: string) => void;
}

export const PrecisionSlider: React.FC<PrecisionSliderProps> = ({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue = 0,
  unit = '',
  onChange,
  onCommit,
}) => {
  const isModified = Math.abs(value - defaultValue) > 0.001;
  const formatted = step < 1 ? value.toFixed(2) : Math.round(value).toString();
  const pct = ((value - min) / Math.max(0.0001, max - min)) * 100;

  return (
    <div className="space-y-1.5 py-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-medium text-[#2C3730] dark:text-[#F1F0E8] truncate">
          {label}
        </span>
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className={`font-mono-tabular text-[11px] ${
              isModified
                ? 'text-[#536D5C] dark:text-[#B7C5B4] font-medium'
                : 'text-[#6B776F] dark:text-[#A7B2A8]'
            }`}
          >
            {value > 0 && min < 0 ? `+${formatted}` : formatted}
            {unit}
          </span>
          {isModified && (
            <button
              type="button"
              title={`Reset ${label}`}
              onClick={() => {
                onChange(defaultValue);
                onCommit?.(`Reset ${label}`);
              }}
              className="rounded p-0.5 text-[#6B776F] hover:text-[#151D18] dark:text-[#A7B2A8] dark:hover:text-[#F1F0E8] transition-colors"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        style={{
          background: `linear-gradient(to right, #78947D 0%, #78947D ${pct}%, rgba(167, 178, 168, 0.24) ${pct}%, rgba(167, 178, 168, 0.24) 100%)`,
        }}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        onMouseUp={() => onCommit?.(`Adjust ${label}`)}
        onTouchEnd={() => onCommit?.(`Adjust ${label}`)}
        onDoubleClick={() => {
          onChange(defaultValue);
          onCommit?.(`Reset ${label}`);
        }}
        className="studio-slider w-full"
        aria-label={label}
      />
    </div>
  );
};
