import React, { lazy, Suspense, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  LayoutGrid,
  Map as MapIcon,
  Radar,
  Search,
} from 'lucide-react';
import { CurvedTabs } from '../components/CurvedTabs';
import { MessCard } from '../components/MessCard';
import { useApp } from '../context/AppContext';
import { DEMO_LOCATION } from '../services/location';
import {
  inferFilterChipFromQuery,
  matchMessesByQuery,
} from '../services/search';
import { DiscoveryMode, FilterChip, SortOption } from '../types/mess';

const LazyNearbyMapView = lazy(() => import('../components/NearbyMapView'));

const FILTER_CHIPS: FilterChip[] = [
  'All',
  'Veg',
  'Non-Veg',
  'Tiffin',
  'Student Mess',
  'Open now',
];

const RADIUS_OPTIONS = [1, 3, 5, 10] as const;

export const ExplorePage: React.FC = () => {
  const {
    location,
    radiusKm,
    setRadiusKm,
    nearbyMesses,
    navigateTo,
    setLocationModalOpen,
  } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeChip, setActiveChip] = useState<FilterChip>('All');
  const [sortBy, setSortBy] = useState<SortOption>('nearest');
  const [discoveryMode, setDiscoveryMode] = useState<DiscoveryMode>('list');

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    const inferred = inferFilterChipFromQuery(val);
    if (inferred) {
      setActiveChip(inferred);
    } else if (!val.trim()) {
      setActiveChip('All');
    }
  };

  const searchResults = useMemo(() => {
    const matched = matchMessesByQuery(nearbyMesses, searchQuery);

    const filtered = matched.filter(({ mess }) => {
      switch (activeChip) {
        case 'Veg':
          return mess.diet === 'veg';
        case 'Non-Veg':
          return mess.diet === 'non-veg' || mess.diet === 'both';
        case 'Tiffin':
          return mess.categories.includes('Tiffin');
        case 'Student Mess':
          return mess.categories.includes('Student Mess');
        case 'Open now':
          return mess.isOpenNow;
        default:
          return true;
      }
    });

    return [...filtered].sort((a, b) => {
      if (searchQuery.trim() && a.hasExactMatch !== b.hasExactMatch) {
        return a.hasExactMatch ? -1 : 1;
      }
      if (sortBy === 'price-asc') {
        return (
          a.mess.pricePerMeal - b.mess.pricePerMeal ||
          a.mess.distanceKm - b.mess.distanceKm
        );
      }
      if (sortBy === 'rating-desc') {
        return (
          b.mess.rating - a.mess.rating ||
          a.mess.distanceKm - b.mess.distanceKm
        );
      }
      return (
        a.mess.distanceKm - b.mess.distanceKm ||
        b.mess.rating - a.mess.rating ||
        a.mess.pricePerMeal - b.mess.pricePerMeal
      );
    });
  }, [nearbyMesses, searchQuery, activeChip, sortBy]);

  const filteredMesses = useMemo(
    () => searchResults.map((r) => r.mess),
    [searchResults]
  );

  const activeCoords = location.coordinates ?? DEMO_LOCATION.coordinates;

  return (
    <main className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-28 md:pb-12">
      {/* Row 1: Display Heading + List | Map Toggle */}
      <section className="mb-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-[#1F1C19] leading-tight">
              Homestyle meals near{' '}
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                className="text-[#C85A32] underline decoration-[#C85A32]/30 underline-offset-4 hover:decoration-[#C85A32]"
              >
                {location.areaLabel.split(',')[0] || 'Kalamboli'}
              </button>
            </h1>
          </div>

          <div className="self-start sm:self-auto">
            <CurvedTabs<DiscoveryMode>
              value={discoveryMode}
              onChange={setDiscoveryMode}
              options={[
                {
                  value: 'list',
                  label: 'List',
                  icon: <LayoutGrid className="h-3.5 w-3.5" />,
                },
                {
                  value: 'map',
                  label: 'Map',
                  icon: <MapIcon className="h-3.5 w-3.5" />,
                },
              ]}
            />
          </div>
        </div>

        {/* Row 2: Wide Unified Glass Filter & Dish Search Bar */}
        <div className="mt-4 glass-surface rounded-2xl xl:rounded-full p-2.5 sm:px-4 sm:py-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5 sm:gap-3">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B635B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search chicken thali, veg thali, biryani, messes..."
              className="w-full rounded-full bg-white/90 border border-[#1F1C19]/10 pl-10 pr-4 py-2 text-xs sm:text-sm text-[#1F1C19] placeholder:text-[#6B635B]/75"
            />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between xl:justify-end gap-2.5">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
              <Radar className="h-3.5 w-3.5 text-[#C85A32] shrink-0" />
              {RADIUS_OPTIONS.map((km) => {
                const active = radiusKm === km;
                return (
                  <button
                    key={km}
                    type="button"
                    onClick={() => setRadiusKm(km)}
                    className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      active
                        ? 'bg-[#C85A32] text-white shadow-sm'
                        : 'bg-white/80 hover:bg-white text-[#6B635B]'
                    }`}
                  >
                    {km} km
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between sm:justify-end gap-2.5">
              <span className="text-xs text-[#6B635B] whitespace-nowrap">
                <strong className="text-[#1F1C19]">
                  {filteredMesses.length}
                </strong>{' '}
                kitchens
              </span>

              <div className="relative inline-flex items-center">
                <ArrowUpDown className="h-3.5 w-3.5 text-[#6B635B] absolute left-3 pointer-events-none" />
                <select
                  aria-label="Sort messes"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="appearance-none rounded-full bg-white/90 border border-[#1F1C19]/10 pl-8 pr-7 py-1.5 text-xs font-semibold text-[#1F1C19] cursor-pointer"
                >
                  <option value="nearest">Nearest</option>
                  <option value="price-asc">Price: Low to High</option>
                  <option value="rating-desc">Highest Rated</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Row 3: Snug Single-Row Category Chips */}
        <div className="mt-3 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {FILTER_CHIPS.map((chip) => {
            const active = activeChip === chip;
            return (
              <button
                key={chip}
                type="button"
                onClick={() => setActiveChip(chip)}
                className={`shrink-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#1F1C19] text-white shadow-sm'
                    : 'bg-white/85 hover:bg-white text-[#6B635B] border border-[#1F1C19]/8'
                }`}
              >
                {chip === 'Veg' && (
                  <span className="h-2 w-2 rounded-full bg-[#15803D]" />
                )}
                {chip === 'Non-Veg' && (
                  <span className="h-2 w-2 rounded-full bg-[#B91C1C]" />
                )}
                <span>{chip}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Discovery Content: List vs Lazy-Loaded Map */}
      {discoveryMode === 'map' ? (
        <Suspense
          fallback={
            <div className="min-h-[260px] h-[380px] sm:h-[480px] lg:h-[560px] xl:h-[620px] w-full rounded-[22px] glass-surface animate-pulse" />
          }
        >
          <LazyNearbyMapView
            messes={filteredMesses}
            userCoords={activeCoords}
            radiusKm={radiusKm}
            areaLabel={location.areaLabel}
            onSelectMess={(id) => navigateTo('mess-detail', id)}
          />
        </Suspense>
      ) : searchResults.length === 0 ? (
        <div className="editorial-card p-10 text-center">
          <p className="font-display text-xl font-bold text-[#1F1C19]">
            No messes match your dish or filters within {radiusKm} km
          </p>
          <p className="text-sm text-[#6B635B] mt-1.5">
            Try expanding your radius up to 10 km or clearing your search.
          </p>
          <div className="mt-4 flex items-center justify-center gap-2">
            {radiusKm < 10 && (
              <button
                type="button"
                onClick={() => setRadiusKm(10)}
                className="rounded-full bg-[#C85A32] text-white px-5 py-2 text-xs font-semibold"
              >
                Expand to 10 km
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveChip('All');
              }}
              className="rounded-full bg-[#F5EFE6] text-[#1F1C19] px-5 py-2 text-xs font-semibold"
            >
              Reset filters
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-5">
          {searchResults.map(({ mess, matchedDishes }) => (
            <MessCard
              key={mess.id}
              mess={mess}
              matchedDishes={matchedDishes}
              onSelect={(id) => navigateTo('mess-detail', id)}
            />
          ))}
        </div>
      )}
    </main>
  );
};
