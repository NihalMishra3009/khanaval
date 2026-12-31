import React from 'react';
import { MessageCircle, Navigation } from 'lucide-react';
import { buildWhatsAppUrl, recordWhatsAppSession } from '../services/maps';
import { MealSlot, MessWithDistance } from '../types/mess';

interface FloatingActionDockProps {
  mess: MessWithDistance;
  activeSlot: MealSlot;
  menuSummary: string;
  onGetDirections: () => void;
}

export const FloatingActionDock: React.FC<FloatingActionDockProps> = ({
  mess,
  activeSlot,
  menuSummary,
  onGetDirections,
}) => {
  const slotLabel = activeSlot === 'lunch' ? 'Lunch' : 'Dinner';
  const whatsappUrl = buildWhatsAppUrl(
    mess.whatsappNumber,
    mess.name,
    slotLabel,
    menuSummary
  );

  const handleWhatsAppClick = () => {
    recordWhatsAppSession({
      messId: mess.id,
      messName: mess.name,
      phone: mess.whatsappNumber,
      mealSlot: activeSlot,
      message: `${mess.name} • ${slotLabel} (${menuSummary})`,
    });
  };

  return (
    <div className="fixed bottom-20 md:bottom-5 left-0 right-0 z-30 px-3 pointer-events-none">
      <div className="pointer-events-auto mx-auto max-w-[460px] glass-surface-strong rounded-full p-1.5 flex items-center gap-2">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={handleWhatsAppClick}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#1F9D55] hover:bg-[#188346] text-white px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-sm transition-all"
        >
          <MessageCircle className="h-4 w-4" />
          <span>WhatsApp</span>
        </a>

        <button
          type="button"
          onClick={onGetDirections}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#C85A32] hover:bg-[#B04B27] text-white px-4 py-2.5 text-xs sm:text-sm font-semibold shadow-sm transition-all"
        >
          <Navigation className="h-4 w-4" />
          <span>Get Directions</span>
        </button>
      </div>
    </div>
  );
};
