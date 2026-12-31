import React from 'react';
import { DirectionsModal } from './components/DirectionsModal';
import { FloatingBot } from './components/FloatingBot';
import { FloatingTabBar } from './components/FloatingTabBar';
import { GlassNavbar } from './components/GlassNavbar';
import { LocationSwitcherModal } from './components/LocationSwitcherModal';
import { SplashScreen } from './components/SplashScreen';
import { AppProvider, useApp } from './context/AppContext';
import { AuthPage } from './pages/AuthPage';
import { ExplorePage } from './pages/ExplorePage';
import { FindMessPage } from './pages/FindMessPage';
import { LocationGatePage } from './pages/LocationGatePage';
import { MessDetailPage } from './pages/MessDetailPage';
import { OwnerPortalPage } from './pages/OwnerPortalPage';
import { ProfilePage } from './pages/ProfilePage';
import { SavedPage } from './pages/SavedPage';

const AppShell: React.FC = () => {
  const { currentPage, user } = useApp();

  const isOwner = user?.role === 'owner';
  const showChrome =
    currentPage !== 'location-gate' && currentPage !== 'auth';

  return (
    <div className="min-h-screen bg-[#FAF6F0] text-[#1F1C19]">
      <SplashScreen />
      {showChrome && <GlassNavbar />}

      {currentPage === 'location-gate' && <LocationGatePage />}
      {currentPage === 'auth' && <AuthPage />}
      {currentPage === 'explore' && <ExplorePage />}
      {currentPage === 'find-mess' && <FindMessPage />}
      {currentPage === 'mess-detail' && <MessDetailPage />}
      {currentPage === 'saved' && <SavedPage />}
      {currentPage === 'profile' && <ProfilePage />}
      {currentPage === 'owner-portal' &&
        (isOwner ? <OwnerPortalPage /> : <ExplorePage />)}

      {showChrome && <FloatingTabBar />}
      {showChrome && <FloatingBot />}

      <DirectionsModal />
      <LocationSwitcherModal />
    </div>
  );
};

export function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}

export default App;
