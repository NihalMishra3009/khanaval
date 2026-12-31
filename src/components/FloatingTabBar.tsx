import React from 'react';
import { Bookmark, ChefHat, Compass, Home, User } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AppPage } from '../types/mess';

export const FloatingTabBar: React.FC = () => {
  const { currentPage, user, navigateTo, cartItems } = useApp();
  const totalCartQty = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const isOwner = user?.role === 'owner';

  const tabs: Array<{
    id: string;
    label: string;
    page: AppPage;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    {
      id: 'home',
      label: 'Home',
      page: 'explore',
      icon: <Home className="h-4 w-4" />,
    },
    {
      id: 'find',
      label: 'Find food',
      page: 'find-mess',
      icon: <Compass className="h-4 w-4" />,
    },
    {
      id: 'saved',
      label: 'Saved',
      page: 'saved',
      icon: <Bookmark className="h-4 w-4" />,
      badge: totalCartQty,
    },
    ...(isOwner
      ? [
          {
            id: 'owner',
            label: 'Owner',
            page: 'owner-portal' as AppPage,
            icon: <ChefHat className="h-4 w-4" />,
          },
        ]
      : []),
    {
      id: 'profile',
      label: 'Profile',
      page: 'profile',
      icon: <User className="h-4 w-4" />,
    },
  ];

  return (
    <div className="md:hidden fixed bottom-3 left-0 right-0 z-40 px-2.5 sm:px-3 pointer-events-none">
      <nav
        aria-label="Mobile bottom navigation"
        className="pointer-events-auto mx-auto max-w-[430px] glass-surface-strong rounded-full px-1 py-1 flex items-center justify-between gap-0.5"
      >
        {tabs.map((tab) => {
          const isActive =
            (tab.id === 'home' && currentPage === 'explore') ||
            (tab.id === 'find' &&
              (currentPage === 'find-mess' ||
                currentPage === 'mess-detail')) ||
            (tab.id !== 'home' &&
              tab.id !== 'find' &&
              currentPage === tab.page);

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => navigateTo(tab.page)}
              className={`relative flex flex-1 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full py-1.5 px-1 text-[9.5px] sm:text-[10px] font-semibold transition-all duration-200 ${
                isActive
                  ? 'bg-white text-[#1F1C19] shadow-sm'
                  : 'text-[#6B635B] hover:text-[#1F1C19]'
              }`}
            >
              <div className="relative">
                {tab.icon}
                {typeof tab.badge === 'number' && tab.badge > 0 && (
                  <span className="absolute -right-2 -top-1 flex h-3.5 min-w-[14px] items-center justify-center rounded-full bg-[#C85A32] px-1 text-[9px] font-bold text-white">
                    {tab.badge}
                  </span>
                )}
              </div>
              <span className="whitespace-nowrap">{tab.label}</span>
              {isActive && (
                <span className="h-1 w-1 rounded-full bg-[#C85A32]" />
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};
