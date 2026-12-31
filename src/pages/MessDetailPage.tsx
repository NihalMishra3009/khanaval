import React, { useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock,
  Heart,
  MapPin,
  Star,
  Utensils,
} from 'lucide-react';
import { CurvedTabs } from '../components/CurvedTabs';
import {
  DietMark,
  DishDietPill,
  MessDietBadge,
  resolveDishDiet,
} from '../components/DietTag';
import { FloatingActionDock } from '../components/FloatingActionDock';
import { useApp } from '../context/AppContext';
import {
  DAY_LABELS,
  getCurrentDayKey,
  getMessOpenStatus,
  ORDERED_DAYS,
} from '../data/messes';
import {
  LOCAL_THALI_FALLBACK_SVG,
  resolveDishImage,
} from '../services/dishImages';
import { formatDistance } from '../services/location';
import { DayKey, MealSlot } from '../types/mess';

export const MessDetailPage: React.FC = () => {
  const {
    selectedMess,
    isMessSaved,
    toggleSaveMess,
    navigateTo,
    openDirections,
  } = useApp();

  const todayKey = getCurrentDayKey();
  const [photoIdx, setPhotoIdx] = useState(0);
  const [dayKey, setDayKey] = useState<DayKey>(todayKey);
  const [mealSlot, setMealSlot] = useState<MealSlot>('lunch');
  const [weeklyOpen, setWeeklyOpen] = useState(false);

  if (!selectedMess) {
    return (
      <main className="mx-auto max-w-[1200px] px-3 sm:px-5 py-16 text-center">
        <p className="font-display text-2xl font-bold text-[#1F1C19]">
          Select a mess to view today&apos;s menu
        </p>
        <button
          type="button"
          onClick={() => navigateTo('explore')}
          className="mt-4 rounded-full bg-[#C85A32] text-white px-6 py-2.5 text-sm font-semibold"
        >
          Back to Explore
        </button>
      </main>
    );
  }

  const saved = isMessSaved(selectedMess.id);
  const status = getMessOpenStatus(selectedMess);
  const photos = selectedMess.photos;
  const activeMenu = selectedMess.menus[dayKey]?.[mealSlot] ?? [];
  const thaliTotal = activeMenu.reduce((sum, item) => sum + item.price, 0);
  const daySchedule = selectedMess.weeklySchedule?.[dayKey];

  return (
    <main className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-4 pb-36 md:pb-24">
      {/* Hero Photo Carousel */}
      <section className="relative h-52 sm:h-72 lg:h-80 xl:h-96 w-full overflow-hidden rounded-[24px] bg-[#F5EFE6] shadow-glass">
        <img
          src={photos[photoIdx % photos.length]}
          alt={selectedMess.name}
          className="h-full w-full object-cover transition-all duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#1F1C19]/55 via-transparent to-[#1F1C19]/20" />

        {/* Top Overlay: Glass Back & Save Heart */}
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigateTo('explore')}
            aria-label="Back to nearby messes"
            className="flex h-9 w-9 items-center justify-center rounded-full glass-surface text-[#1F1C19] hover:scale-105 transition-transform"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => toggleSaveMess(selectedMess.id)}
            aria-label={saved ? 'Remove from saved' : 'Save mess'}
            className="flex h-9 w-9 items-center justify-center rounded-full glass-surface text-[#1F1C19] hover:scale-105 transition-transform"
          >
            <Heart
              className={`h-4 w-4 ${
                saved ? 'fill-[#C85A32] text-[#C85A32]' : ''
              }`}
            />
          </button>
        </div>

        {/* Carousel Controls */}
        {photos.length > 1 && (
          <>
            <button
              type="button"
              aria-label="Previous photo"
              onClick={() =>
                setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)
              }
              className="absolute left-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full glass-surface text-[#1F1C19]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)}
              className="absolute right-3 top-1/2 -translate-y-1/2 flex h-8 w-8 items-center justify-center rounded-full glass-surface text-[#1F1C19]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
              {photos.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  aria-label={`Photo ${idx + 1}`}
                  onClick={() => setPhotoIdx(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === photoIdx ? 'w-5 bg-white' : 'w-1.5 bg-white/55'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </section>

      {/* Responsive 2-Column Editorial Layout on lg+ (1-Column on Mobile/Tablet) */}
      <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
      {/* Mess Header Card */}
      <section className="editorial-card p-5 sm:p-6 lg:col-span-5 lg:sticky lg:top-20">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                status.isOpen
                  ? 'bg-[#EAF0EC] text-[#5C7363]'
                  : 'bg-[#1F1C19]/10 text-[#6B635B]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  status.isOpen ? 'bg-[#5C7363]' : 'bg-[#6B635B]'
                }`}
              />
              {status.label}
            </span>
            <MessDietBadge diet={selectedMess.diet} variant="solid" />
            <span className="text-xs text-[#6B635B]">
              {selectedMess.updatedAgo}
            </span>
          </div>

          <div className="flex items-center gap-1 rounded-full bg-[#FAF6F0] px-3 py-1 text-xs font-semibold text-[#1F1C19]">
            <Star className="h-3.5 w-3.5 fill-[#C85A32] text-[#C85A32]" />
            <span>{selectedMess.rating.toFixed(1)}</span>
            <span className="text-[#6B635B] font-normal">
              ({selectedMess.reviewCount})
            </span>
          </div>
        </div>

        <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#1F1C19] mt-2.5">
          {selectedMess.name}
        </h1>
        <p className="text-sm text-[#6B635B] mt-1">{selectedMess.tagline}</p>

        <div className="mt-3.5 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#6B635B]">
          <span className="inline-flex items-center gap-1.5 text-[#1F1C19] font-medium">
            <MapPin className="h-3.5 w-3.5 text-[#C85A32]" />
            {selectedMess.area} ({formatDistance(selectedMess.distanceKm)} away)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5 text-[#C85A32]" />
            Lunch: {selectedMess.lunchTiming}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-[#C85A32]" />
            {selectedMess.mealPlan}
          </span>
        </div>

        {/* Compact Status Strip + Expandable Weekly Timings ("Kab Chalu, Kab Band") */}
        <div className="mt-4 rounded-2xl bg-[#FAF6F0] border border-[#1F1C19]/6 overflow-hidden">
          <button
            type="button"
            onClick={() => setWeeklyOpen((o) => !o)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-semibold text-[#1F1C19]"
          >
            <span className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-[#C85A32]" />
              <span>
                Weekly Timings (Kab Chalu, Kab Band) •{' '}
                {daySchedule?.isWeeklyOff
                  ? `${DAY_LABELS[dayKey]}: Weekly Off`
                  : `${DAY_LABELS[dayKey]}: ${
                      daySchedule?.lunchOpen ?? '12:00 PM'
                    }–${daySchedule?.lunchClose ?? '3:00 PM'}`}
              </span>
            </span>
            {weeklyOpen ? (
              <ChevronUp className="h-4 w-4 text-[#6B635B]" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[#6B635B]" />
            )}
          </button>

          {weeklyOpen && selectedMess.weeklySchedule && (
            <div className="px-3 sm:px-4 pb-3 pt-1 border-t border-[#1F1C19]/5 overflow-x-auto no-scrollbar">
              <table className="w-full text-left text-xs whitespace-nowrap">
                <thead>
                  <tr className="text-[#6B635B] border-b border-[#1F1C19]/5">
                    <th className="py-1.5 font-semibold">Day</th>
                    <th className="py-1.5 font-semibold">Lunch</th>
                    <th className="py-1.5 font-semibold">Dinner</th>
                    <th className="py-1.5 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F1C19]/5">
                  {ORDERED_DAYS.map((d) => {
                    const row = selectedMess.weeklySchedule[d];
                    const isToday = d === todayKey;
                    return (
                      <tr
                        key={d}
                        className={isToday ? 'font-semibold text-[#1F1C19]' : ''}
                      >
                        <td className="py-1.5">
                          {DAY_LABELS[d]}
                          {isToday && (
                            <span className="ml-1.5 rounded-full bg-[#C85A32]/15 px-1.5 py-0.5 text-[10px] text-[#C85A32]">
                              Today
                            </span>
                          )}
                        </td>
                        <td className="py-1.5 text-[#6B635B]">
                          {row.isWeeklyOff
                            ? '—'
                            : `${row.lunchOpen} – ${row.lunchClose}`}
                        </td>
                        <td className="py-1.5 text-[#6B635B]">
                          {row.isWeeklyOff
                            ? '—'
                            : `${row.dinnerOpen} – ${row.dinnerClose}`}
                        </td>
                        <td className="py-1.5 text-right">
                          {row.isWeeklyOff ? (
                            <span className="rounded-full bg-[#F9ECE7] px-2 py-0.5 text-[10px] font-semibold text-[#C85A32]">
                              Weekly Off
                            </span>
                          ) : (
                            <span className="rounded-full bg-[#EAF0EC] px-2 py-0.5 text-[10px] font-semibold text-[#5C7363]">
                              Open
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="mt-4 pt-4 border-t border-[#1F1C19]/5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-baseline gap-1.5">
            <span className="text-2xl font-bold text-[#1F1C19]">
              ₹{selectedMess.pricePerMeal}
            </span>
            <span className="text-xs text-[#6B635B]">/ full meal thali</span>
          </div>
          {selectedMess.monthlyPlanPrice && (
            <span className="rounded-full bg-[#F5EFE6] px-3.5 py-1 text-xs font-semibold text-[#1F1C19]">
              Monthly Plan: ₹{selectedMess.monthlyPlanPrice}/mo
            </span>
          )}
        </div>
      </section>

      {/* 7-Day Menu Section */}
      <section className="editorial-card p-5 sm:p-6 lg:col-span-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#1F1C19]">
              {dayKey === todayKey
                ? "Today's Menu"
                : `${DAY_LABELS[dayKey]}'s Menu`}
            </h2>
            <p className="text-xs text-[#6B635B] mt-0.5">
              Order individual dishes or the complete homestyle thali.
            </p>
          </div>

          <CurvedTabs<MealSlot>
            size="sm"
            value={mealSlot}
            onChange={setMealSlot}
            options={[
              { value: 'lunch', label: 'Lunch' },
              { value: 'dinner', label: 'Dinner' },
            ]}
          />
        </div>

        {/* 7-Day Curved Tab Bar (Mon–Sun) */}
        <div className="mt-4 overflow-x-auto no-scrollbar pb-1">
          <CurvedTabs<DayKey>
            size="sm"
            value={dayKey}
            onChange={setDayKey}
            options={ORDERED_DAYS.map((d) => ({
              value: d,
              label: d === todayKey ? `${DAY_LABELS[d]} •` : DAY_LABELS[d],
            }))}
          />
        </div>

        {/* Dish Rows */}
        <div className="mt-4 divide-y divide-[#1F1C19]/5">
          {activeMenu.map((item) => {
            const dishDiet = resolveDishDiet(item);
            return (
              <div
                key={item.id}
                className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveDishImage({
                      ...item,
                      isVeg: dishDiet === 'veg',
                    })}
                    alt={item.name}
                    onError={(e) => {
                      e.currentTarget.src = LOCAL_THALI_FALLBACK_SVG;
                    }}
                    className="h-14 w-14 rounded-xl object-cover shrink-0 bg-[#F5EFE6] border border-[#1F1C19]/8"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                        <DietMark diet={dishDiet} />
                        <h3 className="text-sm sm:text-base font-semibold text-[#1F1C19] truncate">
                          {item.name}
                        </h3>
                      </span>
                      <DishDietPill diet={dishDiet} />
                      {item.tag && (
                        <span className="hidden sm:inline-block rounded-full bg-[#F9ECE7] px-2 py-0.5 text-[10px] font-semibold text-[#C85A32]">
                          {item.tag}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#6B635B] mt-0.5 line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span className="inline-block rounded-full bg-[#FAF6F0] px-3 py-1 text-sm font-bold text-[#1F1C19]">
                    ₹{item.price}
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Thali Price Summary */}
        <div className="mt-4 rounded-2xl bg-[#F5EFE6] p-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#C85A32]">
              <Utensils className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-semibold text-[#1F1C19]">
                Complete Thali Combo
              </p>
              <p className="text-[11px] text-[#6B635B]">
                À la carte total ₹{thaliTotal} • Combo saves ₹
                {Math.max(0, thaliTotal - selectedMess.pricePerMeal)}
              </p>
            </div>
          </div>
          <span className="text-lg font-bold text-[#C85A32]">
            ₹{selectedMess.pricePerMeal}
          </span>
        </div>
      </section>
      </div>

      {/* Docked Glass Bar: WhatsApp + Get Directions */}
      <FloatingActionDock
        mess={selectedMess}
        activeSlot={mealSlot}
        menuSummary={`${activeMenu
          .slice(0, 2)
          .map((i) => i.name)
          .join(', ')} • ₹${selectedMess.pricePerMeal}/meal`}
        onGetDirections={() => openDirections(selectedMess.id)}
      />
    </main>
  );
};
