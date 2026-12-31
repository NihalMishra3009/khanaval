import { resolveDishDiet } from '../components/DietTag';
import { getCurrentDayKey } from '../data/messes';
import { DishDiet, FilterChip, MenuItem, MessWithDistance } from '../types/mess';

export interface MatchedDishInfo {
  name: string;
  price: number;
  diet: DishDiet;
  slots: Array<'lunch' | 'dinner'>;
  isThaliMatch?: boolean;
}

export interface DishSearchResult {
  mess: MessWithDistance;
  matchedDishes: MatchedDishInfo[];
  hasExactMatch: boolean;
}

const DISH_ALIASES: Record<string, string[]> = {
  'roti bhaji': ['roti', 'chapati', 'bhaji', 'poli', 'bhakri', 'phulka'],
  'chapati bhaji': ['chapati', 'roti', 'bhaji', 'poli', 'phulka'],
  'chicken thali': ['chicken', 'malvani', 'rassa', 'biryani'],
  'egg thali': ['egg'],
  'mutton thali': ['mutton'],
  'fish thali': ['fish', 'surmai', 'bangda', 'prawns'],
  'veg thali': ['paneer', 'dal', 'aloo', 'chole', 'rajma', 'khichdi', 'bhaji'],
};

export function inferFilterChipFromQuery(query: string): FilterChip | null {
  const q = query.trim().toLowerCase();
  if (!q) return null;

  if (
    /\b(chicken|mutton|egg|fish|prawns|non-veg|nonveg|surmai|bangda|biryani)\b/.test(
      q
    )
  ) {
    return 'Non-Veg';
  }
  if (/\b(veg thali|pure veg|paneer|dal tadka|rajma|chole|khichdi)\b/.test(q)) {
    return 'Veg';
  }
  if (/\btiffin\b/.test(q)) {
    return 'Tiffin';
  }
  if (/\bstudent\b/.test(q)) {
    return 'Student Mess';
  }
  return null;
}

function getSearchTokens(query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  for (const [phrase, aliases] of Object.entries(DISH_ALIASES)) {
    if (q.includes(phrase)) {
      return [q, ...aliases];
    }
  }

  const words = q.split(/\s+/).filter((w) => w.length >= 2 && w !== 'thali');
  return words.length > 0 ? [q, ...words] : [q];
}

function itemMatchesTokens(item: MenuItem, tokens: string[]): boolean {
  const haystack = `${item.name} ${item.description} ${item.tag ?? ''}`.toLowerCase();
  return tokens.some((t) => haystack.includes(t));
}

export function matchMessesByQuery(
  messes: MessWithDistance[],
  query: string
): DishSearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return messes.map((mess) => ({
      mess,
      matchedDishes: [],
      hasExactMatch: false,
    }));
  }

  const todayKey = getCurrentDayKey();
  const tokens = getSearchTokens(q);
  const results: DishSearchResult[] = [];
  const isThaliQuery = q.includes('thali');

  for (const mess of messes) {
    const todayMenu = mess.menus[todayKey];
    const dishMap = new Map<string, MatchedDishInfo>();

    const recordSlot = (item: MenuItem, slot: 'lunch' | 'dinner') => {
      if (!itemMatchesTokens(item, tokens)) return;
      const key = item.name.toLowerCase();
      const existing = dishMap.get(key);
      if (existing) {
        if (!existing.slots.includes(slot)) {
          existing.slots.push(slot);
        }
      } else {
        dishMap.set(key, {
          name: item.name,
          price: item.price,
          diet: resolveDishDiet(item),
          slots: [slot],
          isThaliMatch: isThaliQuery,
        });
      }
    };

    for (const item of todayMenu.lunch) {
      recordSlot(item, 'lunch');
    }
    for (const item of todayMenu.dinner) {
      recordSlot(item, 'dinner');
    }

    const matchedDishes = Array.from(dishMap.values());
    const metaHaystack = `${mess.name} ${mess.area} ${mess.tagline} ${mess.categories.join(' ')}`.toLowerCase();
    const metaMatch = tokens.some((t) => metaHaystack.includes(t));

    if (matchedDishes.length > 0 || metaMatch) {
      results.push({
        mess,
        matchedDishes,
        hasExactMatch: matchedDishes.length > 0,
      });
    }
  }

  return results;
}
