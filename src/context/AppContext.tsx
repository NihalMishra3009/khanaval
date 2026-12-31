import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  getNormalizedOwnerCredential,
  SEEDED_MESSES,
} from '../data/messes';
import {
  adaptMessesToUserLocation,
  calculateHaversineKm,
  DEMO_LOCATION,
  filterMessesWithinRadius,
  HARD_RADIUS_CAP_KM,
  requestBrowserLocation,
  resolveAreaLabel,
} from '../services/location';
import {
  AppPage,
  CartItem,
  Coordinates,
  LocationState,
  MessWithDistance,
  OwnerMessPatch,
  MealSlot,
  UserProfile,
  WeeklySchedule,
} from '../types/mess';

const STORAGE_KEYS = {
  location: 'nearbite_location_v1',
  user: 'nearbite_user_v1',
  radius: 'nearbite_radius_v1',
  saved: 'nearbite_saved_v1',
  cart: 'nearbite_cart_v1',
  overrides: 'nearbite_mess_overrides_v1',
};

interface AppContextValue {
  currentPage: AppPage;
  selectedMessId: string | null;
  directionsMessId: string | null;
  isLocationModalOpen: boolean;
  location: LocationState;
  user: UserProfile | null;
  radiusKm: number;
  savedMessIds: string[];
  cartItems: CartItem[];
  nearbyMesses: MessWithDistance[];
  allAdaptedMesses: MessWithDistance[];
  selectedMess: MessWithDistance | null;
  directionsMess: MessWithDistance | null;
  ownedMess: MessWithDistance | null;
  detectLocation: () => Promise<void>;
  setManualLocation: (
    coords: Coordinates,
    areaLabel: string,
    isDemo?: boolean
  ) => void;
  setRadiusKm: (km: number) => void;
  toggleSaveMess: (messId: string) => void;
  isMessSaved: (messId: string) => boolean;
  addToCart: (messId: string, mealSlot?: MealSlot) => void;
  removeFromCart: (messId: string) => void;
  updateCartQuantity: (messId: string, quantity: number) => void;
  updateCartMealSlot: (messId: string, mealSlot: MealSlot) => void;
  clearCart: () => void;
  loginWithEmail: (email: string) => void;
  signupWithDetails: (name: string, email: string, phone?: string) => void;
  loginWithPhone: (phone: string) => void;
  loginAsOwner: (
    email: string,
    password: string
  ) => { ok: boolean; error?: string };
  continueAsGuest: () => void;
  logout: () => void;
  updateOwnerMess: (messId: string, patch: OwnerMessPatch) => Promise<void>;
  updateOwnerSchedule: (
    messId: string,
    weeklySchedule: WeeklySchedule,
    isOpenNow?: boolean
  ) => Promise<void>;
  navigateTo: (page: AppPage, messId?: string) => void;
  openDirections: (messId: string) => void;
  closeDirections: () => void;
  setLocationModalOpen: (open: boolean) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function readStoredJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return 'NB';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function isOwnerPath(pathname: string): boolean {
  const clean = pathname.replace(/\/+$/, '');
  return clean === '/owner' || clean === '/owner-portal';
}

function syncBrowserUrl(page: AppPage, replace = false): void {
  if (typeof window === 'undefined') return;
  const target = page === 'owner-portal' ? '/owner' : '/';
  if (window.location.pathname === target) return;
  try {
    if (replace) {
      window.history.replaceState(null, '', target);
    } else {
      window.history.pushState(null, '', target);
    }
  } catch {
    // ignore history errors
  }
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [location, setLocation] = useState<LocationState>(() =>
    readStoredJson<LocationState>(STORAGE_KEYS.location, {
      status: 'idle',
      coordinates: null,
      areaLabel: '',
      isDemoLocation: false,
    })
  );

  const [user, setUser] = useState<UserProfile | null>(() =>
    readStoredJson<UserProfile | null>(STORAGE_KEYS.user, null)
  );

  const [radiusKm, setRadiusKmState] = useState<number>(() => {
    const stored = readStoredJson<number>(
      STORAGE_KEYS.radius,
      HARD_RADIUS_CAP_KM
    );
    return Math.min(Math.max(stored, 1), HARD_RADIUS_CAP_KM);
  });

  const [savedMessIds, setSavedMessIds] = useState<string[]>(() =>
    readStoredJson<string[]>(STORAGE_KEYS.saved, ['annapurna-home-kitchen'])
  );

  const [cartItems, setCartItems] = useState<CartItem[]>(() =>
    readStoredJson<CartItem[]>(STORAGE_KEYS.cart, [
      { messId: 'annapurna-home-kitchen', quantity: 1, mealSlot: 'lunch' },
    ])
  );

  const [messOverrides, setMessOverrides] = useState<
    Record<string, OwnerMessPatch>
  >(() =>
    readStoredJson<Record<string, OwnerMessPatch>>(STORAGE_KEYS.overrides, {})
  );

  const [currentPage, setCurrentPage] = useState<AppPage>(() => {
    const storedLoc = readStoredJson<LocationState | null>(
      STORAGE_KEYS.location,
      null
    );
    const storedUser = readStoredJson<UserProfile | null>(
      STORAGE_KEYS.user,
      null
    );
    const requestedOwner =
      typeof window !== 'undefined' && isOwnerPath(window.location.pathname);

    if (requestedOwner) {
      if (storedUser?.role === 'owner') {
        return 'owner-portal';
      }
      // Customer/guest/unauthenticated hitting /owner -> immediate redirect to /
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '/');
      }
      if (!storedLoc?.coordinates) return 'location-gate';
      if (!storedUser) return 'auth';
      return 'explore';
    }

    if (!storedLoc?.coordinates) return 'location-gate';
    if (!storedUser) return 'auth';
    return storedUser.role === 'owner' ? 'owner-portal' : 'explore';
  });

  const [selectedMessId, setSelectedMessId] = useState<string | null>(null);
  const [directionsMessId, setDirectionsMessId] = useState<string | null>(null);
  const [isLocationModalOpen, setLocationModalOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.location, JSON.stringify(location));
    } catch {
      // ignore
    }
  }, [location]);

  useEffect(() => {
    try {
      if (user) {
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
      } else {
        localStorage.removeItem(STORAGE_KEYS.user);
      }
    } catch {
      // ignore
    }
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.radius, JSON.stringify(radiusKm));
    } catch {
      // ignore
    }
  }, [radiusKm]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedMessIds));
    } catch {
      // ignore
    }
  }, [savedMessIds]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cartItems));
    } catch {
      // ignore
    }
  }, [cartItems]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.overrides,
        JSON.stringify(messOverrides)
      );
    } catch {
      // ignore
    }
  }, [messOverrides]);

  // Strict route guard for /owner and popstate URL sync
  useEffect(() => {
    if (currentPage === 'owner-portal' && user?.role !== 'owner') {
      const fallbackPage: AppPage = user ? 'explore' : 'auth';
      setCurrentPage(fallbackPage);
      syncBrowserUrl(fallbackPage, true);
      return;
    }
    syncBrowserUrl(currentPage, true);
  }, [currentPage, user]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      if (isOwnerPath(window.location.pathname)) {
        if (user?.role === 'owner') {
          setCurrentPage('owner-portal');
        } else {
          const fallbackPage: AppPage = user ? 'explore' : 'auth';
          setCurrentPage(fallbackPage);
          syncBrowserUrl(fallbackPage, true);
        }
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [user]);

  // Live watchPosition tracking (throttled) when real GPS is granted
  useEffect(() => {
    if (
      location.status !== 'granted' ||
      location.isDemoLocation ||
      typeof navigator === 'undefined' ||
      !('geolocation' in navigator)
    ) {
      return;
    }

    let lastUpdateMs = 0;
    let lastCoords: Coordinates | null = null;
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const now = Date.now();
        if (now - lastUpdateMs < 250) return;
        const nextCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        if (lastCoords && calculateHaversineKm(lastCoords, nextCoords) < 0.025) {
          return;
        }
        lastUpdateMs = now;
        lastCoords = nextCoords;
        setLocation((prev) => ({
          ...prev,
          coordinates: nextCoords,
          areaLabel: resolveAreaLabel(nextCoords),
        }));
      },
      () => {
        // ignore passive watch errors
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [location.status, location.isDemoLocation]);

  const detectLocation = useCallback(async () => {
    setLocation((prev) => ({
      ...prev,
      status: 'requesting',
      errorMessage: undefined,
    }));

    try {
      const coords = await requestBrowserLocation();
      const areaLabel = resolveAreaLabel(coords);
      setLocation({
        status: 'granted',
        coordinates: coords,
        areaLabel,
        isDemoLocation: false,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Could not detect your location.';
      setLocation((prev) => ({
        ...prev,
        status: 'denied',
        errorMessage: message,
      }));
    }
  }, []);

  const setManualLocation = useCallback(
    (coords: Coordinates, areaLabel: string, isDemo = false) => {
      setLocation({
        status: 'granted',
        coordinates: coords,
        areaLabel,
        isDemoLocation: isDemo,
        errorMessage: undefined,
      });
    },
    []
  );

  const setRadiusKm = useCallback((km: number) => {
    const clamped = Math.min(Math.max(km, 1), HARD_RADIUS_CAP_KM);
    setRadiusKmState(clamped);
  }, []);

  const toggleSaveMess = useCallback((messId: string) => {
    setSavedMessIds((prev) =>
      prev.includes(messId)
        ? prev.filter((id) => id !== messId)
        : [...prev, messId]
    );
    setCartItems((prev) => {
      const exists = prev.some((c) => c.messId === messId);
      if (exists) return prev.filter((c) => c.messId !== messId);
      return [...prev, { messId, quantity: 1, mealSlot: 'lunch' }];
    });
  }, []);

  const isMessSaved = useCallback(
    (messId: string) => savedMessIds.includes(messId),
    [savedMessIds]
  );

  const addToCart = useCallback((messId: string, mealSlot: MealSlot = 'lunch') => {
    setSavedMessIds((prev) =>
      prev.includes(messId) ? prev : [...prev, messId]
    );
    setCartItems((prev) => {
      const existing = prev.find((c) => c.messId === messId);
      if (existing) {
        return prev.map((c) =>
          c.messId === messId ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { messId, quantity: 1, mealSlot }];
    });
  }, []);

  const removeFromCart = useCallback((messId: string) => {
    setSavedMessIds((prev) => prev.filter((id) => id !== messId));
    setCartItems((prev) => prev.filter((c) => c.messId !== messId));
  }, []);

  const updateCartQuantity = useCallback((messId: string, quantity: number) => {
    if (quantity <= 0) {
      setSavedMessIds((prev) => prev.filter((id) => id !== messId));
      setCartItems((prev) => prev.filter((c) => c.messId !== messId));
      return;
    }
    setCartItems((prev) =>
      prev.map((c) => (c.messId === messId ? { ...c, quantity } : c))
    );
  }, []);

  const updateCartMealSlot = useCallback((messId: string, mealSlot: MealSlot) => {
    setCartItems((prev) =>
      prev.map((c) => (c.messId === messId ? { ...c, mealSlot } : c))
    );
  }, []);

  const clearCart = useCallback(() => {
    setSavedMessIds([]);
    setCartItems([]);
  }, []);

  const loginWithEmail = useCallback((email: string) => {
    const nameFromEmail = email.split('@')[0]?.replace(/[._-]/g, ' ') || 'User';
    const formattedName = nameFromEmail.replace(/\b\w/g, (c) => c.toUpperCase());
    setUser({
      id: `user-${Date.now()}`,
      name: formattedName,
      email,
      role: 'user',
      isGuest: false,
      avatarInitials: getInitials(formattedName),
    });
    setCurrentPage('explore');
  }, []);

  const signupWithDetails = useCallback(
    (name: string, email: string, phone?: string) => {
      const cleanName = name.trim() || 'NearBite Member';
      setUser({
        id: `user-${Date.now()}`,
        name: cleanName,
        email,
        phone: phone?.trim() || undefined,
        role: 'user',
        isGuest: false,
        avatarInitials: getInitials(cleanName),
      });
      setCurrentPage('explore');
    },
    []
  );

  const loginWithPhone = useCallback((phone: string) => {
    const cleanPhone = phone.trim();
    setUser({
      id: `phone-${Date.now()}`,
      name: 'Mobile Diner',
      email: `${cleanPhone.replace(/\D/g, '')}@phone.nearbite.app`,
      phone: cleanPhone,
      role: 'user',
      isGuest: false,
      avatarInitials: 'MD',
    });
    setCurrentPage('explore');
  }, []);

  const loginAsOwner = useCallback((email: string, password: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim().toLowerCase();

    const matchedMess = SEEDED_MESSES.find((mess) => {
      const creds = getNormalizedOwnerCredential(mess.name);
      return creds.email === cleanEmail && creds.password === cleanPass;
    });

    if (!matchedMess) {
      return {
        ok: false,
        error:
          'Invalid owner credentials. Use the Quick-Fill helper below (e.g. annapurna@gmail.com / annapurna@gmail.com).',
      };
    }

    setUser({
      id: `owner-${matchedMess.id}`,
      name: `${matchedMess.name} Owner`,
      email: cleanEmail,
      role: 'owner',
      ownedMessId: matchedMess.id,
      isGuest: false,
      avatarInitials: getInitials(matchedMess.name),
    });
    setCurrentPage('owner-portal');
    return { ok: true };
  }, []);

  const continueAsGuest = useCallback(() => {
    setUser({
      id: 'guest-user',
      name: 'Guest Explorer',
      email: 'guest@nearbite.app',
      role: 'guest',
      isGuest: true,
      avatarInitials: 'GE',
    });
    setCurrentPage('explore');
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    setSelectedMessId(null);
    setDirectionsMessId(null);
    setCurrentPage('auth');
  }, []);

  const updateOwnerMess = useCallback(
    async (messId: string, patch: OwnerMessPatch) => {
      const stampedPatch: OwnerMessPatch = {
        ...patch,
        updatedAgo: 'Updated just now',
      };

      setMessOverrides((prev) => ({
        ...prev,
        [messId]: {
          ...(prev[messId] || {}),
          ...stampedPatch,
        },
      }));

      try {
        await fetch(`/api/v1/messes/${encodeURIComponent(messId)}/menu`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(stampedPatch),
        });
      } catch {
        // localStorage fallback already persisted above
      }
    },
    []
  );

  const updateOwnerSchedule = useCallback(
    async (
      messId: string,
      weeklySchedule: WeeklySchedule,
      isOpenNow?: boolean
    ) => {
      const stampedPatch: OwnerMessPatch = {
        weeklySchedule,
        ...(typeof isOpenNow === 'boolean' ? { isOpenNow } : {}),
        updatedAgo: 'Updated just now',
      };

      setMessOverrides((prev) => ({
        ...prev,
        [messId]: {
          ...(prev[messId] || {}),
          ...stampedPatch,
        },
      }));

      try {
        await fetch(`/api/v1/messes/${encodeURIComponent(messId)}/schedule`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(stampedPatch),
        });
      } catch {
        // localStorage fallback already persisted above
      }
    },
    []
  );

  const navigateTo = useCallback(
    (page: AppPage, messId?: string) => {
      if (page === 'owner-portal' && user?.role !== 'owner') {
        const fallbackPage: AppPage = user ? 'explore' : 'auth';
        setCurrentPage(fallbackPage);
        syncBrowserUrl(fallbackPage, true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (messId) {
        setSelectedMessId(messId);
      }
      setCurrentPage(page);
      syncBrowserUrl(page);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [user]
  );

  const openDirections = useCallback((messId: string) => {
    setDirectionsMessId(messId);
  }, []);

  const closeDirections = useCallback(() => {
    setDirectionsMessId(null);
  }, []);

  const activeCoords = location.coordinates ?? DEMO_LOCATION.coordinates;

  const mergedMesses = useMemo(() => {
    return SEEDED_MESSES.map((m) => ({
      ...m,
      ...(messOverrides[m.id] || {}),
    }));
  }, [messOverrides]);

  const allAdaptedMesses = useMemo(() => {
    const adapted = adaptMessesToUserLocation(mergedMesses, activeCoords);
    return filterMessesWithinRadius(adapted, activeCoords, HARD_RADIUS_CAP_KM);
  }, [mergedMesses, activeCoords]);

  const nearbyMesses = useMemo(() => {
    return allAdaptedMesses.filter((m) => m.distanceKm <= radiusKm);
  }, [allAdaptedMesses, radiusKm]);

  const selectedMess = useMemo(
    () => allAdaptedMesses.find((m) => m.id === selectedMessId) ?? null,
    [allAdaptedMesses, selectedMessId]
  );

  const directionsMess = useMemo(
    () => allAdaptedMesses.find((m) => m.id === directionsMessId) ?? null,
    [allAdaptedMesses, directionsMessId]
  );

  const ownedMess = useMemo(() => {
    if (!user?.ownedMessId) return null;
    return allAdaptedMesses.find((m) => m.id === user.ownedMessId) ?? null;
  }, [allAdaptedMesses, user]);

  const value: AppContextValue = {
    currentPage,
    selectedMessId,
    directionsMessId,
    isLocationModalOpen,
    location,
    user,
    radiusKm,
    savedMessIds,
    cartItems,
    nearbyMesses,
    allAdaptedMesses,
    selectedMess,
    directionsMess,
    ownedMess,
    detectLocation,
    setManualLocation,
    setRadiusKm,
    toggleSaveMess,
    isMessSaved,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    updateCartMealSlot,
    clearCart,
    loginWithEmail,
    signupWithDetails,
    loginWithPhone,
    loginAsOwner,
    continueAsGuest,
    logout,
    updateOwnerMess,
    updateOwnerSchedule,
    navigateTo,
    openDirections,
    closeDirections,
    setLocationModalOpen,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return ctx;
}
