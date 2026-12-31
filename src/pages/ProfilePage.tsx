import React from 'react';
import {
  LogOut,
  MapPin,
  Palette,
  Radar,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const RADIUS_OPTIONS = [1, 3, 5, 10] as const;

export const ProfilePage: React.FC = () => {
  const {
    user,
    location,
    radiusKm,
    setRadiusKm,
    setLocationModalOpen,
    logout,
    navigateTo,
  } = useApp();

  return (
    <main className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-28 md:pb-12">
      <div className="mb-6">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1F1C19]">
          Your Profile
        </h1>
        <p className="text-sm text-[#6B635B] mt-1">
          Manage your account, discovery radius, and neighborhood preferences.
        </p>
      </div>

      {/* User Card */}
      <section className="editorial-card p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1F1C19] text-white font-display text-xl font-bold shrink-0">
            {user?.avatarInitials ?? <UserIcon className="h-6 w-6" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-xl font-bold text-[#1F1C19]">
                {user?.name ?? 'Guest Explorer'}
              </h2>
              {user?.role === 'owner' && (
                <span className="rounded-full bg-[#EAF0EC] px-2.5 py-0.5 text-[10px] font-semibold text-[#5C7363]">
                  Owner
                </span>
              )}
              {user?.isGuest && (
                <span className="rounded-full bg-[#F5EFE6] px-2.5 py-0.5 text-[10px] font-semibold text-[#6B635B]">
                  Guest Mode
                </span>
              )}
            </div>
            <p className="text-xs text-[#6B635B] mt-0.5">
              {user?.email ?? 'Not signed in'}
            </p>
            {user?.phone && (
              <p className="text-xs text-[#6B635B] mt-0.5">{user.phone}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {user?.role === 'owner' && (
            <button
              type="button"
              onClick={() => navigateTo('owner-portal')}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-[#EAF0EC] hover:bg-[#5C7363] text-[#5C7363] hover:text-white px-5 py-2.5 text-xs font-semibold transition-all"
            >
              <span>Owner Portal</span>
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#F9ECE7] hover:bg-[#C85A32] text-[#C85A32] hover:text-white px-5 py-2.5 text-xs font-semibold transition-all"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </section>

      {/* Saved Location & Default Radius */}
      <section className="editorial-card p-6 mt-5 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF0EC] text-[#5C7363] shrink-0">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-sm font-bold text-[#1F1C19]">
                Saved Neighborhood
              </h3>
              <p className="text-xs text-[#6B635B] mt-0.5">
                {location.areaLabel || 'Not set'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            className="rounded-full bg-[#F5EFE6] hover:bg-[#EDE4D7] px-4 py-1.5 text-xs font-semibold text-[#1F1C19]"
          >
            Change
          </button>
        </div>

        <div className="pt-4 border-t border-[#1F1C19]/5">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1F1C19] mb-2.5">
            <Radar className="h-4 w-4 text-[#C85A32]" />
            <span>Default Discovery Radius (Hard Cap: 10 km)</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {RADIUS_OPTIONS.map((km) => (
              <button
                key={km}
                type="button"
                onClick={() => setRadiusKm(km)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  radiusKm === km
                    ? 'bg-[#C85A32] text-white shadow-sm'
                    : 'bg-[#FAF6F0] text-[#6B635B] hover:text-[#1F1C19]'
                }`}
              >
                {km} km
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Theme & App Info */}
      <section className="editorial-card p-6 mt-5 space-y-3">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F5EFE6] text-[#C85A32] shrink-0">
            <Palette className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-[#1F1C19]">
              Warm Editorial Glass Theme
            </h3>
            <p className="text-xs text-[#6B635B] mt-0.5 leading-relaxed">
              NearBite (Project Khanaval) uses warm cream/linen surfaces,
              terracotta accents, and frosted Glass UI navigation optimized for
              daytime readability.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 pt-3 border-t border-[#1F1C19]/5">
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF0EC] text-[#5C7363] shrink-0">
            <ShieldCheck className="h-4 w-4" />
          </span>
          <div className="flex-1 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#1F1C19]">
                Location Gate
              </h3>
              <p className="text-xs text-[#6B635B] mt-0.5">
                Re-run the initial GPS permission check anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('location-gate')}
              className="rounded-full bg-[#FAF6F0] hover:bg-[#F5EFE6] px-3.5 py-1.5 text-xs font-semibold text-[#1F1C19]"
            >
              Open Gate
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};
