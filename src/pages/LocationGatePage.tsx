import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Loader2,
  Lock,
  MapPin,
  Radar,
  Search,
  Sparkles,
  Star,
  Utensils,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_LOCATION, PRESET_AREAS } from '../services/location';

const PREVIEW_KITCHENS = [
  {
    name: 'Annapurna Home Kitchen',
    area: 'Kalamboli, Sector 1E',
    distance: '0.4 km',
    price: 95,
    rating: '4.8',
    highlight: 'Pure Veg • Matar Paneer & Bhakri',
  },
  {
    name: 'Vidyarthi Bhojanalaya',
    area: 'Kalamboli, Steel Market Rd',
    distance: '1.2 km',
    price: 75,
    rating: '4.5',
    highlight: 'Student Mess • Unlimited Thali',
  },
  {
    name: 'Aai Khanaval & Tiffin',
    area: 'Kamothe, Sector 7',
    distance: '1.9 km',
    price: 110,
    rating: '4.7',
    highlight: 'Non-Veg & Veg • Malvani Chicken',
  },
];

export const LocationGatePage: React.FC = () => {
  const { location, user, detectLocation, setManualLocation, navigateTo } =
    useApp();
  const [manualQuery, setManualQuery] = useState('');

  const filteredAreas = PRESET_AREAS.filter((area) =>
    area.label.toLowerCase().includes(manualQuery.toLowerCase())
  );

  const handleContinue = () => {
    if (!user) {
      navigateTo('auth');
      return;
    }
    navigateTo(user.role === 'owner' ? 'owner-portal' : 'explore');
  };

  return (
    <div className="min-h-screen w-full bg-[#FAF6F0] relative overflow-hidden flex flex-col">
      {/* Warm ambient terracotta & sage glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 -right-24 h-[28rem] w-[28rem] rounded-full bg-[#C85A32]/12 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-24 h-[28rem] w-[28rem] rounded-full bg-[#5C7363]/12 blur-3xl"
      />

      {/* Full-bleed top bar */}
      <header className="relative z-10 w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-2 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <img
            src="/khanaval-logo.jpg"
            alt="Khanaval logo"
            className="h-10 w-10 rounded-full object-cover border border-[#C85A32]/25 shadow-sm"
          />
          <div>
            <span className="font-display text-xl sm:text-2xl font-bold text-[#1F1C19] leading-none block">
              Khanaval
            </span>
            <span className="text-[11px] font-medium text-[#6B635B]">
              Aaj ka menu, 10 km ke andar.
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full glass-surface px-3.5 py-1.5 text-xs font-semibold text-[#5C7363]">
          <Radar className="h-3.5 w-3.5 text-[#C85A32]" />
          <span>Strict ≤ 10 km Radius</span>
        </span>
      </header>

      {/* Full-bleed 2-column split on lg+ */}
      <main className="relative z-10 flex-1 w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 py-6 lg:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left Column: Frosted Glass Permission Controls */}
          <section className="lg:col-span-6 glass-surface-strong rounded-[28px] p-6 sm:p-8 lg:p-10">
            <div className="flex items-center gap-4 mb-6">
              {/* Frosted glass compass badge with pulse ring */}
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full glass-surface">
                <span
                  aria-hidden="true"
                  className={`absolute inset-1 rounded-full ${
                    location.status === 'requesting'
                      ? 'bg-[#C85A32]/25 animate-pulse-ring'
                      : 'bg-[#C85A32]/12 animate-pulse-ring'
                  }`}
                />
                <div
                  className={`relative flex h-12 w-12 items-center justify-center rounded-full shadow-sm transition-colors ${
                    location.status === 'granted'
                      ? 'bg-[#5C7363] text-white'
                      : 'bg-[#C85A32] text-white'
                  }`}
                >
                  {location.status === 'requesting' ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : location.status === 'granted' ? (
                    <CheckCircle2 className="h-6 w-6" />
                  ) : (
                    <Compass className="h-6 w-6" />
                  )}
                </div>
              </div>

              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EFE6] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C85A32]">
                  Step 1 • Neighborhood Discovery
                </span>
                <p className="text-xs text-[#6B635B] mt-1.5">
                  {location.status === 'requesting'
                    ? 'Locating your neighborhood...'
                    : location.status === 'granted'
                    ? 'Neighborhood locked within 10 km'
                    : 'Enable GPS or pick a demo neighborhood'}
                </p>
              </div>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl xl:text-5xl font-bold text-[#1F1C19] leading-tight">
              Find home-style food near you.
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#6B635B] max-w-xl leading-relaxed">
              We show verified tiffins, khanavals, and student messes strictly
              within <strong>10 km</strong> of your neighborhood—complete with
              live daily menus and honest per-meal prices.
            </p>

            {/* Idle / Requesting Actions */}
            {location.status !== 'granted' && (
              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={detectLocation}
                  disabled={location.status === 'requesting'}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-[#C85A32] hover:bg-[#B04B27] disabled:opacity-70 text-white px-5 py-3.5 text-sm font-semibold shadow-sm transition-all text-center"
                >
                  {location.status === 'requesting' ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                      <span>Detecting your neighborhood...</span>
                    </>
                  ) : (
                    <>
                      <MapPin className="h-4 w-4 shrink-0" />
                      <span>Allow Location Access</span>
                    </>
                  )}
                </button>

                {location.status === 'idle' && (
                  <button
                    type="button"
                    onClick={() =>
                      setManualLocation(
                        DEMO_LOCATION.coordinates,
                        DEMO_LOCATION.areaLabel,
                        true
                      )
                    }
                    className="flex-1 inline-flex items-center justify-center rounded-full glass-surface hover:bg-white text-[#1F1C19] px-4 py-3.5 text-xs sm:text-sm font-semibold transition-all text-center leading-snug"
                  >
                    Use Demo Location ({DEMO_LOCATION.areaLabel})
                  </button>
                )}
              </div>
            )}

            {/* Granted: Human-readable locality ONLY (never raw coordinates) */}
            {location.status === 'granted' && (
              <div className="mt-6 space-y-4">
                <div className="rounded-2xl bg-[#EAF0EC] border border-[#5C7363]/20 p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <MapPin className="h-5 w-5 text-[#5C7363] shrink-0" />
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C7363]">
                        {location.isDemoLocation
                          ? 'Demo Neighborhood Active'
                          : 'Neighborhood Detected'}
                      </p>
                      <p className="text-base font-bold text-[#1F1C19] mt-0.5">
                        {location.areaLabel || DEMO_LOCATION.areaLabel}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setManualLocation(
                        DEMO_LOCATION.coordinates,
                        DEMO_LOCATION.areaLabel,
                        true
                      )
                    }
                    className="rounded-full bg-white/85 px-3 py-1 text-[11px] font-semibold text-[#6B635B] hover:text-[#1F1C19]"
                  >
                    Switch
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleContinue}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C85A32] hover:bg-[#B04B27] text-white px-6 py-3.5 text-sm font-semibold shadow-sm transition-all"
                >
                  <span>Continue to Khanaval</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}

            {/* Denied / Manual Fallback */}
            {location.status === 'denied' && (
              <div className="mt-5 rounded-2xl bg-[#FAF6F0]/90 border border-[#C85A32]/20 p-4 space-y-3">
                <p className="text-xs text-[#6B635B] leading-relaxed">
                  {location.errorMessage ||
                    'Location access is unavailable. Pick your neighborhood below to continue.'}
                </p>

                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B635B]" />
                  <input
                    type="text"
                    value={manualQuery}
                    onChange={(e) => setManualQuery(e.target.value)}
                    placeholder="Search area (e.g. Kalamboli, Kamothe, Kharghar)..."
                    className="w-full rounded-full bg-white border border-[#1F1C19]/10 pl-10 pr-4 py-2.5 text-xs sm:text-sm text-[#1F1C19]"
                  />
                </div>

                <div className="flex flex-wrap gap-2">
                  {filteredAreas.map((area) => (
                    <button
                      key={area.label}
                      type="button"
                      onClick={() =>
                        setManualLocation(
                          area.coordinates,
                          area.label,
                          area.label === DEMO_LOCATION.areaLabel
                        )
                      }
                      className="rounded-full bg-white hover:bg-[#F5EFE6] border border-[#1F1C19]/10 px-3.5 py-1.5 text-xs font-medium text-[#1F1C19] transition-colors"
                    >
                      {area.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setManualLocation(
                      DEMO_LOCATION.coordinates,
                      DEMO_LOCATION.areaLabel,
                      true
                    )
                  }
                  className="w-full rounded-full bg-[#1F1C19] hover:bg-[#C85A32] text-white px-4 py-2.5 text-xs font-semibold transition-colors"
                >
                  Use Demo Location ({DEMO_LOCATION.areaLabel})
                </button>
              </div>
            )}

            {/* 1-line privacy note */}
            <p className="mt-5 pt-4 border-t border-[#1F1C19]/8 flex items-center gap-2 text-xs text-[#6B635B]">
              <Lock className="h-3.5 w-3.5 text-[#5C7363] shrink-0" />
              <span>
                Privacy first: only your neighborhood name is shown—never raw
                GPS coordinates.
              </span>
            </p>
          </section>

          {/* Right Column: Khanaval Brand Story + Subtle Live 10 km Preview Card */}
          <section className="lg:col-span-6 space-y-5">
            <div className="glass-surface rounded-[28px] p-6 sm:p-8">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF0EC] px-3 py-1 text-xs font-semibold text-[#5C7363]">
                  <Sparkles className="h-3.5 w-3.5" />
                  Live 10 km Neighborhood Preview
                </span>
                <span className="text-xs font-semibold text-[#C85A32]">
                  Kalamboli • Kamothe • Kharghar
                </span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1C19] mt-3 leading-snug">
                Ghar-ka-khana from kitchens down your lane.
              </h2>
              <p className="mt-2 text-sm text-[#6B635B] leading-relaxed">
                From ₹75 unlimited student messes to small-batch family
                khanavals—compare today&apos;s Lunch &amp; Dinner menus, check
                7-day open/close timings, and route straight to the kitchen.
              </p>

              {/* Subtle Live 10 km Preview Cards */}
              <div className="mt-5 space-y-2.5">
                {PREVIEW_KITCHENS.map((k) => (
                  <div
                    key={k.name}
                    className="rounded-2xl bg-white/85 border border-white px-4 py-3 flex items-center justify-between gap-3 shadow-sm"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F5EFE6] text-[#C85A32]">
                        <Utensils className="h-4 w-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-display text-sm sm:text-base font-bold text-[#1F1C19] truncate">
                            {k.name}
                          </p>
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1F1C19] shrink-0">
                            <Star className="h-3 w-3 fill-[#C85A32] text-[#C85A32]" />
                            {k.rating}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#6B635B] truncate">
                          {k.area} • {k.distance} • {k.highlight}
                        </p>
                      </div>
                    </div>

                    <span className="shrink-0 rounded-full bg-[#FAF6F0] border border-[#1F1C19]/8 px-3 py-1 text-xs font-bold text-[#1F1C19]">
                      ₹{k.price}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B635B]">
                <span>9 verified kitchens seeded within 10 km</span>
                <span className="font-semibold text-[#5C7363]">
                  Satellite Price Pins • WhatsApp 1–5 Bot
                </span>
              </div>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
