import React from 'react';
import { isEggDishName } from '../services/dishImages';
import { DietType, DishDiet } from '../types/mess';

export function resolveDishDiet(item: {
  name: string;
  isVeg: boolean;
  diet?: DishDiet;
}): DishDiet {
  if (item.diet === 'veg' || item.diet === 'egg' || item.diet === 'non-veg') {
    return item.diet;
  }
  if (isEggDishName(item.name)) return 'egg';
  return item.isVeg ? 'veg' : 'non-veg';
}

interface DietMarkProps {
  diet: DishDiet;
  size?: 'sm' | 'md';
}

/**
 * Standard Indian FSSAI-style square dietary symbol:
 * - Veg: #15803D dot inside #15803D square
 * - Egg: #B45309 dot inside #B45309 square
 * - Non-Veg: #B91C1C triangle inside #B91C1C square
 */
export const DietMark: React.FC<DietMarkProps> = ({ diet, size = 'md' }) => {
  const boxClass = size === 'sm' ? 'h-3 w-3 rounded-[2px]' : 'h-3.5 w-3.5 rounded-[3px]';
  const dotClass = size === 'sm' ? 'h-1.5 w-1.5' : 'h-1.5 w-1.5';

  if (diet === 'veg') {
    return (
      <span
        title="Veg"
        aria-label="Veg"
        className={`inline-flex ${boxClass} shrink-0 items-center justify-center border border-[#15803D] bg-white`}
      >
        <span className={`${dotClass} rounded-full bg-[#15803D]`} />
      </span>
    );
  }

  if (diet === 'egg') {
    return (
      <span
        title="Egg"
        aria-label="Egg"
        className={`inline-flex ${boxClass} shrink-0 items-center justify-center border border-[#B45309] bg-white`}
      >
        <span className={`${dotClass} rounded-full bg-[#B45309]`} />
      </span>
    );
  }

  return (
    <span
      title="Non-Veg"
      aria-label="Non-Veg"
      className={`inline-flex ${boxClass} shrink-0 items-center justify-center border border-[#B91C1C] bg-white`}
    >
      <span
        className="h-0 w-0 border-l-[3.5px] border-r-[3.5px] border-b-[6px] border-l-transparent border-r-transparent border-b-[#B91C1C]"
      />
    </span>
  );
};

interface DishDietPillProps {
  diet: DishDiet;
  showMark?: boolean;
}

export const DishDietPill: React.FC<DishDietPillProps> = ({
  diet,
  showMark = false,
}) => {
  const styles =
    diet === 'veg'
      ? 'bg-[#DCFCE7] text-[#15803D]'
      : diet === 'egg'
      ? 'bg-[#FEF3C7] text-[#B45309]'
      : 'bg-[#FEE2E2] text-[#B91C1C]';
  const label = diet === 'veg' ? 'Veg' : diet === 'egg' ? 'Egg' : 'Non-Veg';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${styles}`}
    >
      {showMark && <DietMark diet={diet} size="sm" />}
      <span>{label}</span>
    </span>
  );
};

interface MessDietBadgeProps {
  diet: DietType;
  variant?: 'glass' | 'solid';
}

export const MessDietBadge: React.FC<MessDietBadgeProps> = ({
  diet,
  variant = 'glass',
}) => {
  if (diet === 'veg') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
          variant === 'glass'
            ? 'bg-[#DCFCE7]/95 backdrop-blur-md text-[#15803D]'
            : 'bg-[#DCFCE7] text-[#15803D]'
        }`}
      >
        <DietMark diet="veg" size="sm" />
        <span>Pure Veg</span>
      </span>
    );
  }

  if (diet === 'non-veg') {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
          variant === 'glass'
            ? 'bg-[#FEE2E2]/95 backdrop-blur-md text-[#B91C1C]'
            : 'bg-[#FEE2E2] text-[#B91C1C]'
        }`}
      >
        <DietMark diet="non-veg" size="sm" />
        <span>Non-Veg</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
        variant === 'glass'
          ? 'bg-white/95 backdrop-blur-md text-[#1F1C19]'
          : 'bg-[#F5EFE6] text-[#1F1C19]'
      }`}
    >
      <span className="inline-flex items-center gap-0.5">
        <DietMark diet="veg" size="sm" />
        <DietMark diet="non-veg" size="sm" />
      </span>
      <span>Veg &amp; Non-Veg</span>
    </span>
  );
};
