export interface Coordinates {
  lat: number;
  lng: number;
}

export type TravelMode = 'car' | 'bike' | 'walking';

export type MealSlot = 'lunch' | 'dinner';

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export interface DaySchedule {
  lunchOpen: string;
  lunchClose: string;
  dinnerOpen: string;
  dinnerClose: string;
  isWeeklyOff: boolean;
}

export type WeeklySchedule = Record<DayKey, DaySchedule>;

export type DietType = 'veg' | 'non-veg' | 'both';

export type FilterChip =
  | 'All'
  | 'Veg'
  | 'Non-Veg'
  | 'Tiffin'
  | 'Student Mess'
  | 'Open now';

export type SortOption = 'nearest' | 'price-asc' | 'rating-desc';

export type DiscoveryMode = 'list' | 'map';

export type AppPage =
  | 'location-gate'
  | 'auth'
  | 'explore'
  | 'find-mess'
  | 'mess-detail'
  | 'saved'
  | 'profile'
  | 'owner-portal';

export interface CartItem {
  messId: string;
  quantity: number;
  mealSlot: MealSlot;
}

export type UserRole = 'user' | 'guest' | 'owner';

export type DishDiet = 'veg' | 'egg' | 'non-veg';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  diet?: DishDiet;
  image: string;
  imageUrl?: string;
  tag?: string;
}

export type DailyMenuBySlot = Record<MealSlot, MenuItem[]>;

export interface Mess {
  id: string;
  name: string;
  tagline: string;
  area: string;
  address: string;
  coordinates: Coordinates;
  whatsappNumber: string; // digits with country code, e.g. 919820012345
  rating: number;
  reviewCount: number;
  pricePerMeal: number;
  monthlyPlanPrice?: number;
  diet: DietType;
  categories: Array<'Tiffin' | 'Student Mess' | 'Home Kitchen'>;
  isOpenNow: boolean;
  hasLunch: boolean;
  hasDinner: boolean;
  lunchTiming: string;
  dinnerTiming: string;
  mealPlan: 'Daily / Monthly' | 'Daily Only' | 'Monthly Tiffin';
  updatedAgo: string;
  photos: string[];
  menus: Record<DayKey, DailyMenuBySlot>;
  weeklySchedule: WeeklySchedule;
}

export interface MessWithDistance extends Mess {
  distanceKm: number;
}

export interface LocationState {
  status: 'idle' | 'requesting' | 'granted' | 'denied';
  coordinates: Coordinates | null;
  areaLabel: string;
  isDemoLocation: boolean;
  errorMessage?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  ownedMessId?: string;
  isGuest: boolean;
  avatarInitials: string;
}

export interface OwnerMessPatch {
  isOpenNow?: boolean;
  lunchTiming?: string;
  dinnerTiming?: string;
  pricePerMeal?: number;
  menus?: Record<DayKey, DailyMenuBySlot>;
  weeklySchedule?: WeeklySchedule;
  updatedAgo?: string;
}

export interface RouteStep {
  instruction: string;
  distanceText: string;
  durationText: string;
}

export interface RouteResult {
  mode: TravelMode;
  distanceKm: number;
  distanceText: string;
  durationMins: number;
  arrivalTimeText: string;
  steps: RouteStep[];
  isFallback: boolean;
  fallbackReason?: string;
}
