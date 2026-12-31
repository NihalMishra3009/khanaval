import React from 'react';
import { MapPin, User as UserIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppPage } from '../types/mess';

export const GlassNavbar: React.FC = () => {
  const {
    currentPage,
    location,
    user,
    cartItems,
    navigateTo,
    setLocationModalOpen,
  } = useApp();

  const totalCartQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const isOwner = user?.role === 'owner';

  const navItems: Array<{ label: string; page: AppPage; badge?: number }> = [
    { label: 'Home', page: 'explore' },
    { label: 'Find Mess', page: 'find-mess' },
    { label: 'Saved', page: 'saved', badge: totalCartQty },
    ...(isOwner
      ? [{ label: 'Owner Portal', page: 'owner-portal' as AppPage }]
      : []),
  ];

  const roleLabel = isOwner
    ? 'Owner'
    : user?.role === 'guest'
    ? 'Guest'
    : user
    ? user.name.split(' ')[0]
    : 'Sign in';

  return (
    <header className="sticky top-0 z-40 h-16 w-full bg-[#FFFCF7]/76 backdrop-blur-xl border-b border-[#1F1C19]/8">
      <div className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 h-full flex items-center justify-between gap-3">
        {/* Left: Khanaval Brand + Location Pill */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigateTo('explore')}
            className="flex items-center gap-2 group text-left shrink-0"
          >
            <img
              src="/khanaval-logo.jpg"
              alt="Khanaval logo"
              className="h-9 w-9 rounded-full object-cover border border-[#C85A32]/25 shadow-sm transition-transform duration-200 group-hover:scale-105"
            />
            <div className="leading-none">
              <span className="font-display text-base sm:text-lg font-bold tracking-tight text-[#1F1C19] block">
                Khanaval
              </span>
              <span className="hidden lg:block text-[9px] font-semibold tracking-[0.06em] text-[#6B635B] mt-0.5">
                Aaj ka menu, 10 km ke andar.
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setLocationModalOpen(true)}
            title="Change neighborhood"
            className="flex items-center gap-1.5 rounded-full bg-white/90 hover:bg-white border border-[#1F1C19]/10 px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#1F1C19] shadow-sm transition-all min-w-0"
          >
            <MapPin className="h-3.5 w-3.5 text-[#C85A32] shrink-0" />
            <span className="max-w-[115px] sm:max-w-[160px] md:max-w-[135px] lg:max-w-[210px] truncate">
              {location.areaLabel || 'Kalamboli, Navi Mumbai'}
            </span>
          </button>
        </div>

        {/* Center: Compact Curved Pill Links (Home | Find Mess | Saved | Owner Portal) */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-0.5 rounded-full bg-[#EFE7DB]/80 p-1 border border-white/70 shrink-0"
        >
          {navItems.map((item) => {
            const isActive =
              (item.page === 'explore' && currentPage === 'explore') ||
              (item.page === 'find-mess' &&
                (currentPage === 'find-mess' ||
                  currentPage === 'mess-detail')) ||
              (item.page === 'saved' && currentPage === 'saved') ||
              (item.page === 'owner-portal' && currentPage === 'owner-portal');

            return (
              <button
                key={item.label}
                type="button"
                onClick={() => navigateTo(item.page)}
                className={`relative flex items-center gap-1.5 rounded-full px-2.5 lg:px-3.5 py-1 text-xs font-semibold whitespace-nowrap transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-[#1F1C19] shadow-sm'
                    : 'text-[#6B635B] hover:text-[#1F1C19]'
                }`}
              >
                <span>{item.label}</span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C85A32]/15 px-1 text-[10px] font-bold text-[#C85A32]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right: Role Badge (Owner only) / Customer Name & Profile Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigateTo(user ? 'profile' : 'auth')}
            aria-label={user ? 'Open profile' : 'Log in'}
            className="inline-flex items-center gap-2 rounded-full bg-white/85 hover:bg-white border border-[#1F1C19]/10 pl-2.5 pr-1 py-1 text-xs font-semibold text-[#1F1C19] shadow-sm transition-all"
          >
            {isOwner ? (
              <span className="hidden sm:inline-flex items-center rounded-full bg-[#EAF0EC] px-2 py-0.5 text-[10px] font-bold text-[#5C7363]">
                {roleLabel}
              </span>
            ) : (
              <span className="hidden sm:inline text-[11px] font-semibold text-[#6B635B]">
                {roleLabel}
              </span>
            )}
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#1F1C19] text-white text-[10px] font-bold">
              {user ? user.avatarInitials : <UserIcon className="h-3.5 w-3.5" />}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
};
