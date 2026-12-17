import React from 'react';

interface StudioSwitchProps {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const StudioSwitch: React.FC<StudioSwitchProps> = ({
  id,
  label,
  description,
  checked,
  onChange,
}) => {
  return (
    <div className="flex items-center justify-between gap-3 min-h-[44px] py-1">
      <label htmlFor={id} className="cursor-pointer select-none flex-1 min-w-0">
        <span className="block text-sm font-medium text-[#f3ede2]">{label}</span>
        {description && (
          <span className="block text-xs text-[#9c8f7e] mt-0.5 leading-snug">{description}</span>
        )}
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`tactile-btn relative inline-flex items-center shrink-0 w-12 h-7 min-w-[48px] min-h-[44px] px-1 rounded-full cursor-pointer ${
          checked ? 'bg-transparent' : 'bg-transparent'
        }`}
        aria-label={label}
      >
        <span
          className={`w-12 h-7 rounded-full border transition-colors duration-200 flex items-center px-1 ${
            checked
              ? 'bg-[#d97736] border-[#e5a94e]/70 shadow-[inset_0_1px_2px_rgba(0,0,0,0.25)]'
              : 'bg-[#100e0c] border-[#f3ede2]/15 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]'
          }`}
        >
          <span
            className={`w-5 h-5 rounded-full bg-[#f5efe4] shadow-md transform transition-transform duration-200 ${
              checked ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </span>
      </button>
    </div>
  );
};
