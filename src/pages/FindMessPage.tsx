import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Compass,
  MapPin,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import { DietMark, MessDietBadge } from '../components/DietTag';
import { useApp } from '../context/AppContext';
import { getMessOpenStatus } from '../data/messes';
import { formatDistance } from '../services/location';
import { matchMessesByQuery } from '../services/search';

export const FindMessPage: React.FC = () => {
  const {
    allAdaptedMesses,
    cartItems,
    addToCart,
    removeFromCart,
    navigateTo,
  } = useApp();
  const [query, setQuery] = useState('');

  const matchingResults = useMemo(() => {
    return matchMessesByQuery(allAdaptedMesses, query);
  }, [allAdaptedMesses, query]);

  return (
    <main className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-28 md:pb-12">
      <section className="mb-5">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EFE6] px-3 py-1 text-xs font-semibold text-[#C85A32]">
          <Compass className="h-3.5 w-3.5" />
          Search &amp; Open Specific Mess
        </span>
        <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#1F1C19] mt-2">
          Find a Specific Mess
        </h1>
        <p className="text-xs sm:text-sm text-[#6B635B] mt-1">
          Search by kitchen name, dish, or area and jump straight to its menu.
        </p>

        {/* Auto-focused Search Bar */}
        <div className="mt-4 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B635B]" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type mess name (e.g. Annapurna, Vidyarthi, Aai Khanaval)..."
            className="w-full rounded-full bg-white border border-[#1F1C19]/10 pl-11 pr-4 py-3 text-sm text-[#1F1C19] placeholder:text-[#6B635B]/75 shadow-sm"
          />
        </div>

        {/* Quick-Open Specific Mess Pills */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <span className="text-[11px] font-semibold text-[#6B635B] shrink-0">
            Quick open:
          </span>
          {allAdaptedMesses.slice(0, 5).map((mess) => (
            <button
              key={mess.id}
              type="button"
              onClick={() => navigateTo('mess-detail', mess.id)}
              className="shrink-0 rounded-full bg-white hover:bg-[#C85A32] hover:text-white border border-[#1F1C19]/10 px-3 py-1 text-xs font-semibold text-[#1F1C19] transition-colors"
            >
              {mess.name}
            </button>
          ))}
        </div>
      </section>

      {/* Matching Results List */}
      {matchingResults.length === 0 ? (
        <div className="editorial-card p-10 text-center">
          <p className="font-display text-xl font-bold text-[#1F1C19]">
            No mess found for &ldquo;{query}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="mt-3 rounded-full bg-[#C85A32] text-white px-5 py-2 text-xs font-semibold"
          >
            Show all nearby messes
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
          {matchingResults.map(({ mess, matchedDishes }) => {
            const inCart = cartItems.some((c) => c.messId === mess.id);
            const status = getMessOpenStatus(mess);

            return (
              <div
                key={mess.id}
                onClick={() => navigateTo('mess-detail', mess.id)}
                className="editorial-card p-3.5 sm:p-4 flex items-start sm:items-center gap-3 sm:gap-3.5 cursor-pointer hover:shadow-glass-lg transition-all"
              >
                <img
                  src={mess.photos[0]}
                  alt={mess.name}
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover shrink-0 bg-[#F5EFE6]"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-base font-bold text-[#1F1C19] truncate">
                      {mess.name}
                    </h2>
                    <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#1F1C19] shrink-0">
                      <Star className="h-3 w-3 fill-[#C85A32] text-[#C85A32]" />
                      {mess.rating.toFixed(1)}
                    </span>
                  </div>
                  <p className="text-xs text-[#6B635B] flex items-center gap-1 truncate mt-0.5">
                    <MapPin className="h-3 w-3 text-[#C85A32] shrink-0" />
                    {mess.area} • {formatDistance(mess.distanceKm)}
                  </p>
                  <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                    <MessDietBadge diet={mess.diet} variant="solid" />
                  </div>
                  {matchedDishes.length > 0 && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#C85A32] truncate">
                      <DietMark diet={matchedDishes[0].diet} size="sm" />
                      <span className="truncate">
                        Serving {matchedDishes[0].name} today (₹
                        {matchedDishes[0].price}) •{' '}
                        {matchedDishes[0].slots
                          .map((s) => (s === 'lunch' ? 'Lunch' : 'Dinner'))
                          .join(' & ')}
                      </span>
                    </p>
                  )}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#1F1C19]">
                        ₹{mess.pricePerMeal}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          status.isOpen
                            ? 'bg-[#EAF0EC] text-[#5C7363]'
                            : 'bg-[#1F1C19]/10 text-[#6B635B]'
                        }`}
                      >
                        {status.isOpen ? 'Open' : 'Closed'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (inCart) removeFromCart(mess.id);
                          else addToCart(mess.id, 'lunch');
                        }}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                          inCart
                            ? 'bg-[#EAF0EC] text-[#5C7363]'
                            : 'bg-[#F5EFE6] text-[#1F1C19]'
                        }`}
                      >
                        {inCart ? (
                          <>
                            <Check className="h-3 w-3" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus className="h-3 w-3" />
                            <span>Add</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigateTo('mess-detail', mess.id);
                        }}
                        className="inline-flex items-center gap-1 rounded-full bg-[#C85A32] text-white px-3 py-1 text-[11px] font-semibold"
                      >
                        <span>Open</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
};
