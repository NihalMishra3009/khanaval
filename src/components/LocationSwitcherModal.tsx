import React, { useState } from 'react';
import { Crosshair, MapPin, Search, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_LOCATION, PRESET_AREAS } from '../services/location';

export const LocationSwitcherModal: React.FC = () => {
  const {
    isLocationModalOpen,
    setLocationModalOpen,
    location,
    detectLocation,
    setManualLocation,
  } = useApp();
  const [query, setQuery] = useState('');

  if (!isLocationModalOpen) return null;

  const filteredAreas = PRESET_AREAS.filter((a) =>
    a.label.toLowerCase().includes(query.toLowerCase())
  );

  const handleUseDetected = async () => {
    await detectLocation();
    setLocationModalOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Update delivery and discovery location"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1F1C19]/45 backdrop-blur-sm p-4"
      onClick={() => setLocationModalOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md glass-surface-strong rounded-[26px] p-5 sm:p-6 shadow-glass-lg"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#1F1C19]">
              Your Neighborhood
            </h2>
            <p className="text-xs text-[#6B635B] mt-0.5">
              Messes are strictly filtered within ≤ 10 km of this point.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLocationModalOpen(false)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 text-[#1F1C19]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleUseDetected}
          disabled={location.status === 'requesting'}
          className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#C85A32] hover:bg-[#B04B27] disabled:opacity-60 text-white px-4 py-2.5 text-sm font-semibold transition-all"
        >
          <Crosshair className="h-4 w-4" />
          <span>
            {location.status === 'requesting'
              ? 'Detecting GPS...'
              : 'Re-detect Current GPS Location'}
          </span>
        </button>

        <div className="mt-4 relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#6B635B]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Kalamboli, Kamothe, Kharghar, Panvel..."
            className="w-full rounded-full bg-white/85 border border-[#1F1C19]/10 pl-10 pr-4 py-2.5 text-sm text-[#1F1C19] placeholder:text-[#6B635B]/70"
          />
        </div>

        <div className="mt-3 space-y-2 max-h-56 overflow-y-auto">
          {filteredAreas.map((area) => {
            const active = location.areaLabel === area.label;
            return (
              <button
                key={area.label}
                type="button"
                onClick={() => {
                  setManualLocation(
                    area.coordinates,
                    area.label,
                    area.label === DEMO_LOCATION.areaLabel
                  );
                  setLocationModalOpen(false);
                }}
                className={`w-full flex items-center justify-between rounded-2xl px-3.5 py-2.5 text-left text-sm transition-all ${
                  active
                    ? 'bg-[#EAF0EC] text-[#5C7363] font-semibold border border-[#5C7363]/20'
                    : 'bg-white/75 hover:bg-white text-[#1F1C19]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-[#C85A32]" />
                  {area.label}
                </span>
                {active && (
                  <span className="text-[11px] font-semibold">Active</span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
