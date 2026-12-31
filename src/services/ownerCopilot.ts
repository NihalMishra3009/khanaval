import { resolveDishDiet } from '../components/DietTag';
import { DAY_LABELS, getCurrentDayKey, ORDERED_DAYS } from '../data/messes';
import {
  isEggDishName,
  isNonVegDishName,
  resolveDishImage,
} from './dishImages';
import {
  DayKey,
  DailyMenuBySlot,
  DishDiet,
  MealSlot,
  MenuItem,
  MessWithDistance,
  WeeklySchedule,
} from '../types/mess';

export type OwnerDraftKind =
  | 'add-dish'
  | 'update-price'
  | 'copy-day'
  | 'copy-mess'
  | 'schedule-update';

export interface OwnerDraftPreviewItem {
  name: string;
  image: string;
  isVeg: boolean;
  diet: DishDiet;
  price: number;
  oldPrice?: number;
  dayLabel: string;
  slotLabel: string;
}

export interface OwnerStagedDraft {
  id: string;
  kind: OwnerDraftKind;
  title: string;
  summary: string;
  status: 'pending' | 'applied' | 'discarded';
  previewItems: OwnerDraftPreviewItem[];
  scheduleSummary?: string;
  nextMenus?: Record<DayKey, DailyMenuBySlot>;
  nextSchedule?: WeeklySchedule;
  syncActionLabel: string;
}

const DAY_NAME_MAP: Record<string, DayKey> = {
  mon: 'mon',
  monday: 'mon',
  tue: 'tue',
  tues: 'tue',
  tuesday: 'tue',
  wed: 'wed',
  wednesday: 'wed',
  thu: 'thu',
  thur: 'thu',
  thurs: 'thu',
  thursday: 'thu',
  fri: 'fri',
  friday: 'fri',
  sat: 'sat',
  saturday: 'sat',
  sun: 'sun',
  sunday: 'sun',
};

function parseDayTokens(text: string): DayKey[] {
  const lower = text.toLowerCase();
  if (/\bweekdays?\b/.test(lower)) {
    return ['mon', 'tue', 'wed', 'thu', 'fri'];
  }
  if (/\bweekends?\b/.test(lower)) {
    return ['sat', 'sun'];
  }
  if (/\b(all days|every day|everyday|daily)\b/.test(lower)) {
    return [...ORDERED_DAYS];
  }

  const found: DayKey[] = [];
  const regex =
    /\b(monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thur|thu|friday|fri|saturday|sat|sunday|sun)\b/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(lower)) !== null) {
    const key = DAY_NAME_MAP[match[1].toLowerCase()];
    if (key && !found.includes(key)) {
      found.push(key);
    }
  }
  return found;
}

function parseSlot(text: string): MealSlot | null {
  const lower = text.toLowerCase();
  const hasLunch = /\blunch\b/.test(lower);
  const hasDinner = /\bdinner\b/.test(lower);
  if (hasLunch && !hasDinner) return 'lunch';
  if (hasDinner && !hasLunch) return 'dinner';
  return null;
}

function cloneMenuList(items: MenuItem[], prefix: string): MenuItem[] {
  return items.map((item, idx) => {
    const img = resolveDishImage(item);
    return {
      ...item,
      id: `${prefix}-${idx}-${Date.now()}`,
      image: img,
      imageUrl: img,
    };
  });
}

function cloneMenus(
  menus: Record<DayKey, DailyMenuBySlot>
): Record<DayKey, DailyMenuBySlot> {
  const copy = {} as Record<DayKey, DailyMenuBySlot>;
  for (const day of ORDERED_DAYS) {
    copy[day] = {
      lunch: [...(menus[day]?.lunch || [])],
      dinner: [...(menus[day]?.dinner || [])],
    };
  }
  return copy;
}

function cloneSchedule(schedule: WeeklySchedule): WeeklySchedule {
  const copy = {} as WeeklySchedule;
  for (const day of ORDERED_DAYS) {
    copy[day] = { ...schedule[day] };
  }
  return copy;
}

function formatTimeRange(rawStart: string, rawEnd: string): {
  open: string;
  close: string;
} {
  const norm = (t: string) => t.trim().toUpperCase().replace(/\s+/g, ' ');
  return { open: norm(rawStart), close: norm(rawEnd) };
}

export function parseOwnerCopilotCommand(
  rawText: string,
  ownedMess: MessWithDistance,
  allMesses: MessWithDistance[]
): { draft?: OwnerStagedDraft; replyText: string } {
  const text = rawText.trim();
  const lower = text.toLowerCase();
  const todayKey = getCurrentDayKey();

  // 1. Schedule Updates ("Set lunch 12:00 PM - 3:00 PM on weekdays", "Mark Sun dinner off")
  const markOffMatch = lower.match(/\b(mark|set|make)\b.*\boff\b/);
  const timeRangeMatch = text.match(
    /(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)\s*(?:-|–|to)\s*(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/i
  );

  if (
    markOffMatch ||
    (/\b(set|update|change)\b/.test(lower) &&
      /\b(lunch|dinner|hours|timings?)\b/.test(lower) &&
      timeRangeMatch)
  ) {
    const days = parseDayTokens(text);
    const targetDays = days.length > 0 ? days : [todayKey];
    const slot = parseSlot(text);
    const nextSchedule = cloneSchedule(ownedMess.weeklySchedule);
    const dayNames = targetDays.map((d) => DAY_LABELS[d]).join(', ');

    if (markOffMatch) {
      for (const d of targetDays) {
        if (slot === 'dinner') {
          nextSchedule[d] = {
            ...nextSchedule[d],
            dinnerOpen: '—',
            dinnerClose: '—',
          };
        } else if (slot === 'lunch') {
          nextSchedule[d] = {
            ...nextSchedule[d],
            lunchOpen: '—',
            lunchClose: '—',
          };
        } else {
          nextSchedule[d] = {
            ...nextSchedule[d],
            isWeeklyOff: true,
          };
        }
      }

      const slotLabel = slot
        ? `${slot === 'lunch' ? 'Lunch' : 'Dinner'} Off`
        : 'Weekly Off';

      return {
        replyText: `Staged schedule change for ${ownedMess.name}. Review and click Apply Changes to publish.`,
        draft: {
          id: `draft-${Date.now()}`,
          kind: 'schedule-update',
          title: `Mark ${dayNames} ${slotLabel}`,
          summary: `${dayNames}: ${slotLabel}`,
          status: 'pending',
          previewItems: [],
          scheduleSummary: `${dayNames} • ${slotLabel}`,
          nextSchedule,
          syncActionLabel: `Schedule updated (${dayNames}: ${slotLabel})`,
        },
      };
    }

    if (timeRangeMatch) {
      const { open, close } = formatTimeRange(
        timeRangeMatch[1],
        timeRangeMatch[2]
      );
      const targetSlot: MealSlot = slot || 'lunch';
      for (const d of targetDays) {
        nextSchedule[d] = {
          ...nextSchedule[d],
          isWeeklyOff: false,
          ...(targetSlot === 'lunch'
            ? { lunchOpen: open, lunchClose: close }
            : { dinnerOpen: open, dinnerClose: close }),
        };
      }
      const slotCap = targetSlot === 'lunch' ? 'Lunch' : 'Dinner';
      return {
        replyText: `Staged ${slotCap} hours for ${dayNames}. Click Apply Changes to save & sync.`,
        draft: {
          id: `draft-${Date.now()}`,
          kind: 'schedule-update',
          title: `Set ${slotCap} Hours (${dayNames})`,
          summary: `${slotCap}: ${open} – ${close}`,
          status: 'pending',
          previewItems: [],
          scheduleSummary: `${dayNames} • ${slotCap} ${open} – ${close}`,
          nextSchedule,
          syncActionLabel: `${slotCap} hours set to ${open} – ${close} (${dayNames})`,
        },
      };
    }
  }

  // 2. Copy From Mess ("Copy Veg Thali items from Annapurna Home Kitchen")
  if (/\bcopy\b/.test(lower) && /\bfrom\b/.test(lower)) {
    const fromSplit = text.split(/\bfrom\b/i);
    const afterFrom = fromSplit[1]?.trim() || '';
    const sourceMess = allMesses.find((m) => {
      const mLower = m.name.toLowerCase();
      const firstWord = mLower.split(/\s+/)[0];
      return (
        afterFrom.toLowerCase().includes(mLower) ||
        (firstWord.length >= 3 && afterFrom.toLowerCase().includes(firstWord))
      );
    });

    if (sourceMess) {
      const beforeFrom = fromSplit[0] || '';
      const targetDays = parseDayTokens(afterFrom);
      const targetDay = targetDays[0] || todayKey;
      const targetSlot = parseSlot(text) || 'lunch';

      const wantVegOnly =
        /\bveg\b/.test(beforeFrom.toLowerCase()) &&
        !/\bnon[-\s]?veg\b/.test(beforeFrom.toLowerCase());
      const wantNonVegOnly = /\bnon[-\s]?veg|chicken|mutton|fish|egg\b/.test(
        beforeFrom.toLowerCase()
      );

      let sourceItems = sourceMess.menus[targetDay]?.[targetSlot] || [];
      if (wantVegOnly) {
        const vegFiltered = sourceItems.filter(
          (i) => i.isVeg && !isEggDishName(i.name)
        );
        if (vegFiltered.length > 0) sourceItems = vegFiltered;
      } else if (wantNonVegOnly) {
        const nvFiltered = sourceItems.filter(
          (i) => !i.isVeg || isEggDishName(i.name)
        );
        if (nvFiltered.length > 0) sourceItems = nvFiltered;
      }

      const cloned = cloneMenuList(
        sourceItems,
        `copy-${sourceMess.id.slice(0, 6)}-${targetDay}`
      );
      const nextMenus = cloneMenus(ownedMess.menus);
      nextMenus[targetDay][targetSlot] = cloned;

      const dayLabel = DAY_LABELS[targetDay];
      const slotLabel = targetSlot === 'lunch' ? 'Lunch' : 'Dinner';

      return {
        replyText: `Cloned ${cloned.length} items from ${sourceMess.name} into ${dayLabel} ${slotLabel}. Review the draft below and click Apply Changes.`,
        draft: {
          id: `draft-${Date.now()}`,
          kind: 'copy-mess',
          title: `Copy from ${sourceMess.name}`,
          summary: `${cloned.length} items → ${dayLabel} ${slotLabel}`,
          status: 'pending',
          previewItems: cloned.map((item) => {
            const diet = resolveDishDiet(item);
            return {
              name: item.name,
              image: resolveDishImage(item),
              isVeg: diet === 'veg',
              diet,
              price: item.price,
              dayLabel,
              slotLabel,
            };
          }),
          nextMenus,
          syncActionLabel: `Copied ${cloned.length} items from ${sourceMess.name} to ${dayLabel} ${slotLabel}`,
        },
      };
    }
  }

  // 3. Copy From Day ("Copy Wed lunch to Thu lunch" / "Copy Mon to Fri")
  if (/\bcopy\b/.test(lower) && /\bto\b/.test(lower)) {
    const parts = text.split(/\bto\b/i);
    const srcDays = parseDayTokens(parts[0] || '');
    const dstDays = parseDayTokens(parts[1] || '');
    if (srcDays.length > 0 && dstDays.length > 0) {
      const srcDay = srcDays[0];
      const dstDay = dstDays[0];
      const srcSlot = parseSlot(parts[0] || '') || 'lunch';
      const dstSlot = parseSlot(parts[1] || '') || srcSlot;

      const sourceItems = ownedMess.menus[srcDay]?.[srcSlot] || [];
      const cloned = cloneMenuList(sourceItems, `${dstDay}-${dstSlot[0]}`);
      const nextMenus = cloneMenus(ownedMess.menus);
      nextMenus[dstDay][dstSlot] = cloned;

      const dstDayLabel = DAY_LABELS[dstDay];
      const dstSlotLabel = dstSlot === 'lunch' ? 'Lunch' : 'Dinner';

      return {
        replyText: `Ready to copy ${DAY_LABELS[srcDay]} ${srcSlot} (${cloned.length} dishes) to ${dstDayLabel} ${dstSlotLabel}.`,
        draft: {
          id: `draft-${Date.now()}`,
          kind: 'copy-day',
          title: `Copy ${DAY_LABELS[srcDay]} ${srcSlot} → ${dstDayLabel} ${dstSlotLabel}`,
          summary: `${cloned.length} dishes staged for ${dstDayLabel} ${dstSlotLabel}`,
          status: 'pending',
          previewItems: cloned.map((item) => {
            const diet = resolveDishDiet(item);
            return {
              name: item.name,
              image: resolveDishImage(item),
              isVeg: diet === 'veg',
              diet,
              price: item.price,
              dayLabel: dstDayLabel,
              slotLabel: dstSlotLabel,
            };
          }),
          nextMenus,
          syncActionLabel: `Copied ${DAY_LABELS[srcDay]} ${srcSlot} to ${dstDayLabel} ${dstSlotLabel}`,
        },
      };
    }
  }

  // 4. Add Dish ("Add Aloo Matar ₹35 veg for Thu dinner")
  if (/^\s*(add|\+)/i.test(text)) {
    const priceMatch = text.match(/(?:₹|rs\.?\s*)?(\d{1,4})/i);
    const price = priceMatch ? Math.max(1, Number(priceMatch[1])) : 40;

    const days = parseDayTokens(text);
    const targetDay = days[0] || todayKey;
    const targetSlot = parseSlot(text) || 'lunch';

    const hasExplicitVeg = /\bveg\b/i.test(text) && !/\bnon[-\s]?veg\b/i.test(text);
    const hasExplicitNonVeg = /\bnon[-\s]?veg\b/i.test(text);

    // Strip command words, price, diet words, and trailing "for/on <day> <slot>"
    let dishName = text
      .replace(/^\s*(add|\+)\s*/i, '')
      .replace(/\b(for|on|in)\s+.*$/i, '')
      .replace(/(?:₹|rs\.?\s*)\d+/gi, '')
      .replace(/\b\d+\b(?=\s*(?:veg|non-veg|nonveg)?\s*$)/i, '')
      .replace(/\b(pure\s+veg|veg|non[-\s]?veg|nonveg)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

    if (!dishName) {
      dishName = 'Homestyle Special';
    }

    const effectiveDiet: DishDiet = hasExplicitNonVeg
      ? isEggDishName(dishName)
        ? 'egg'
        : 'non-veg'
      : hasExplicitVeg && !isEggDishName(dishName)
      ? 'veg'
      : isEggDishName(dishName)
      ? 'egg'
      : isNonVegDishName(dishName)
      ? 'non-veg'
      : 'veg';
    const effectiveIsVeg = effectiveDiet === 'veg';

    const img = resolveDishImage({ name: dishName, isVeg: effectiveIsVeg });
    const newItem: MenuItem = {
      id: `dish-${Date.now()}`,
      name: dishName,
      description: 'Freshly prepared homestyle dish',
      price,
      isVeg: effectiveIsVeg,
      diet: effectiveDiet,
      image: img,
      imageUrl: img,
    };

    const nextMenus = cloneMenus(ownedMess.menus);
    nextMenus[targetDay][targetSlot] = [
      ...nextMenus[targetDay][targetSlot],
      newItem,
    ];

    const dayLabel = DAY_LABELS[targetDay];
    const slotLabel = targetSlot === 'lunch' ? 'Lunch' : 'Dinner';

    return {
      replyText: `Drafted new dish for ${dayLabel} ${slotLabel}. Review below and click Apply Changes to save.`,
      draft: {
        id: `draft-${Date.now()}`,
        kind: 'add-dish',
        title: `Add ${dishName}`,
        summary: `${dayLabel} ${slotLabel} • ₹${price}`,
        status: 'pending',
        previewItems: [
          {
            name: dishName,
            image: img,
            isVeg: effectiveIsVeg,
            diet: effectiveDiet,
            price,
            dayLabel,
            slotLabel,
          },
        ],
        nextMenus,
        syncActionLabel: `Added ${dishName} (₹${price}) to ${dayLabel} ${slotLabel}`,
      },
    };
  }

  // 5. Update Price ("Set 3 Phulka Rotis to ₹30" / "Update Dal Tadka to ₹35")
  const updatePriceMatch = text.match(
    /\b(?:set|update|change|price)\b\s+(.+?)\s+(?:to|at|=)\s*(?:₹|rs\.?\s*)?(\d{1,4})/i
  );
  if (updatePriceMatch) {
    const rawTarget = updatePriceMatch[1]
      .replace(/\bprice\b/gi, '')
      .trim()
      .toLowerCase();
    const newPrice = Math.max(1, Number(updatePriceMatch[2]));
    const days = parseDayTokens(text);
    const targetDay = days[0] || todayKey;
    const explicitSlot = parseSlot(text);
    const candidateSlots: MealSlot[] = explicitSlot
      ? [explicitSlot]
      : ['lunch', 'dinner'];

    const nextMenus = cloneMenus(ownedMess.menus);
    const previewItems: OwnerDraftPreviewItem[] = [];

    for (const slot of candidateSlots) {
      nextMenus[targetDay][slot] = nextMenus[targetDay][slot].map((item) => {
        if (item.name.toLowerCase().includes(rawTarget)) {
          const diet = resolveDishDiet(item);
          previewItems.push({
            name: item.name,
            image: resolveDishImage(item),
            isVeg: diet === 'veg',
            diet,
            price: newPrice,
            oldPrice: item.price,
            dayLabel: DAY_LABELS[targetDay],
            slotLabel: slot === 'lunch' ? 'Lunch' : 'Dinner',
          });
          return { ...item, price: newPrice };
        }
        return item;
      });
    }

    if (previewItems.length > 0) {
      return {
        replyText: `Staged price update for ${previewItems[0].name}. Click Apply Changes to update live cards.`,
        draft: {
          id: `draft-${Date.now()}`,
          kind: 'update-price',
          title: `Update ${previewItems[0].name} → ₹${newPrice}`,
          summary: `${DAY_LABELS[targetDay]} • ${previewItems.length} slot(s)`,
          status: 'pending',
          previewItems,
          nextMenus,
          syncActionLabel: `Updated ${previewItems[0].name} to ₹${newPrice}`,
        },
      };
    }

    return {
      replyText: `I couldn't find "${updatePriceMatch[1].trim()}" in ${DAY_LABELS[targetDay]}'s menu. Try typing the exact dish name, e.g. "Set 3 Phulka Rotis to ₹30".`,
    };
  }

  return {
    replyText: `Try an owner command like:\n• "Add Aloo Matar ₹35 veg for Thu dinner"\n• "Set 3 Phulka Rotis to ₹30"\n• "Copy Wed lunch to Thu lunch"\n• "Copy Veg Thali items from Annapurna Home Kitchen"\n• "Set lunch 12:00 PM - 3:00 PM on weekdays"`,
  };
}

export async function postOwnerN8nSyncEvent(payload: {
  messId: string;
  messName: string;
  action: string;
}): Promise<void> {
  try {
    await fetch('/api/v1/n8n/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking sync hook
  }
}
