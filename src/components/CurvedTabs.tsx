import React from 'react';

export interface CurvedTabOption<T extends string> {
  value: T;
  label: string;
  icon?: React.ReactNode;
}

interface CurvedTabsProps<T extends string> {
  options: CurvedTabOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: 'sm' | 'md';
  fullWidth?: boolean;
  className?: string;
}

export function CurvedTabs<T extends string>({
  options,
  value,
  onChange,
  size = 'md',
  fullWidth = false,
  className = '',
}: CurvedTabsProps<T>) {
  const paddingClass =
    size === 'sm' ? 'px-3 py-1 text-xs' : 'px-3.5 py-1.5 text-xs sm:text-sm';

  return (
    <div
      role="tablist"
      className={`inline-flex items-center gap-1 rounded-full bg-[#EFE7DB]/85 p-1 border border-white/70 backdrop-blur-md ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.value)}
            className={`relative inline-flex items-center justify-center gap-1.5 rounded-full font-semibold whitespace-nowrap transition-all duration-200 ${paddingClass} ${
              fullWidth ? 'flex-1' : ''
            } ${
              isActive
                ? 'bg-white text-[#1F1C19] shadow-sm'
                : 'text-[#6B635B] hover:text-[#1F1C19]'
            }`}
          >
            {opt.icon}
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}
