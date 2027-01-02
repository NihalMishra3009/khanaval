import React from 'react';
import { ArrowRight, Check, Heart, MapPin, Plus, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getMessOpenStatus } from '../data/messes';
import { formatDistance } from '../services/location';
import { MatchedDishInfo } from '../services/search';
import { MessWithDistance } from '../types/mess';
import { DietMark, MessDietBadge } from './DietTag';

interface MessCardProps {
  mess: MessWithDistance;
  matchedDishes?: MatchedDishInfo[];
  onSelect: (messId: string) => void;
}

export const MessCard: React.FC<MessCardProps> = ({
  mess,
  matchedDishes,
  onSelect,
}) => {
  const { isMessSaved, toggleSaveMess, cartItems, addToCart, removeFromCart } =
    useApp();
  const saved = isMessSaved(mess.id);
  const inCart = cartItems.some((c) => c.messId === mess.id);
  const status = getMessOpenStatus(mess);

  return (
    <article
      onClick={() => onSelect(mess.id)}
      className="group editorial-card overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-glass-lg flex flex-col"
    >
      {/* Photo Thumbnail */}
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#F5EFE6]">
        <img
          src={mess.photos[0]}
          alt={mess.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1F1C19]/45 via-transparent to-transparent" />

        {/* Top Row: Status + Heart */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md ${
              status.isOpen
                ? 'bg-[#EAF0EC]/95 text-[#5C7363]'
                : 'bg-[#1F1C19]/75 text-white'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status.isOpen ? 'bg-[#5C7363]' : 'bg-white/60'
              }`}
            />
            {status.label}
          </span>

          <button
            type="button"
            aria-label={saved ? 'Remove from saved' : 'Save mess'}
            onClick={(e) => {
              e.stopPropagation();
              toggleSaveMess(mess.id);
            }}
            className="flex h-9 w-9 items-center justify-center rounded-full glass-surface text-[#1F1C19] transition-transform hover:scale-110"
          >
            <Heart
              className={`h-4 w-4 transition-colors ${
                saved ? 'fill-[#C85A32] text-[#C85A32]' : 'text-[#1F1C19]'
              }`}
            />
          </button>
        </div>

        {/* Bottom Left: Diet pill + Distance */}
        <div className="absolute bottom-3 left-3 flex items-center gap-1.5">
          <MessDietBadge diet={mess.diet} variant="glass" />
          <span className="rounded-full bg-white/95 backdrop-blur-md px-2.5 py-0.5 text-[11px] font-medium text-[#6B635B]">
            {formatDistance(mess.distanceKm)}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex flex-1 flex-col justify-between gap-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="font-display text-lg sm:text-xl font-semibold text-[#1F1C19] leading-snug group-hover:text-[#C85A32] transition-colors">
              {mess.name}
            </h3>
            <div className="flex items-center gap-1 rounded-full bg-[#FAF6F0] px-2.5 py-1 text-xs font-semibold text-[#1F1C19] shrink-0">
              <Star className="h-3.5 w-3.5 fill-[#C85A32] text-[#C85A32]" />
              <span>{mess.rating.toFixed(1)}</span>
              <span className="text-[#6B635B] font-normal">
                ({mess.reviewCount})
              </span>
            </div>
          </div>

          <p className="mt-1 flex items-center gap-1 text-xs text-[#6B635B]">
            <MapPin className="h-3.5 w-3.5 text-[#C85A32] shrink-0" />
            <span className="truncate">{mess.area}</span>
          </p>

          <p className="mt-2 text-xs text-[#6B635B] line-clamp-2">
            {mess.tagline}
          </p>

          {matchedDishes && matchedDishes.length > 0 && (
            <div className="mt-2 rounded-xl bg-[#F9ECE7] border border-[#C85A32]/20 px-2.5 py-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#C85A32]">
              <DietMark diet={matchedDishes[0].diet} size="sm" />
              <span className="truncate">
                {matchedDishes[0].isThaliMatch ? 'Serving' : 'Matching dish:'}{' '}
                {matchedDishes[0].name} today (₹{matchedDishes[0].price}) •{' '}
                {matchedDishes[0].slots
                  .map((s) => (s === 'lunch' ? 'Lunch' : 'Dinner'))
                  .join(' & ')}
              </span>
            </div>
          )}
        </div>

        {/* Aligned Footer Row: ₹/meal + Add/Remove Cart + View menu */}
        <div className="pt-2.5 border-t border-[#1F1C19]/5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-baseline gap-0.5 shrink-0">
              <span className="text-base font-bold text-[#1F1C19]">
                ₹{mess.pricePerMeal}
              </span>
              <span className="text-[11px] text-[#6B635B]">/meal</span>
            </div>
            <span className="hidden sm:inline text-[11px] font-medium text-[#6B635B] truncate">
              {[mess.hasLunch && 'Lunch', mess.hasDinner && 'Dinner']
                .filter(Boolean)
                .join(' · ')}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (inCart) {
                  removeFromCart(mess.id);
                } else {
                  addToCart(mess.id, 'lunch');
                }
              }}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold transition-all ${
                inCart
                  ? 'bg-[#EAF0EC] text-[#5C7363] hover:bg-[#F9ECE7] hover:text-[#C85A32]'
                  : 'bg-[#F5EFE6] text-[#1F1C19] hover:bg-[#EDE4D7]'
              }`}
              title={inCart ? 'Remove from Saved Cart' : 'Add to Saved Cart'}
            >
              {inCart ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>Added</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(mess.id);
              }}
              className="inline-flex items-center gap-1 rounded-full bg-[#C85A32] hover:bg-[#B04B27] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition-all whitespace-nowrap"
            >
              <span>View menu</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
};
