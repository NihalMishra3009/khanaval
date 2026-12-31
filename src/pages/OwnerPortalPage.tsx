import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  CheckCircle2,
  ChefHat,
  Clock,
  Copy,
  ExternalLink,
  ImagePlus,
  Link2,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CurvedTabs } from '../components/CurvedTabs';
import {
  DietMark,
  DishDietPill,
  resolveDishDiet,
} from '../components/DietTag';
import { useApp } from '../context/AppContext';
import {
  DAY_LABELS,
  getCurrentDayKey,
  ORDERED_DAYS,
} from '../data/messes';
import {
  DISH_IMAGE_PRESETS,
  isEggDishName,
  isNonVegDishName,
  LOCAL_THALI_FALLBACK_SVG,
  resolveDishImage,
  uploadDishImage,
} from '../services/dishImages';
import {
  DayKey,
  DishDiet,
  MealSlot,
  MenuItem,
  WeeklySchedule,
} from '../types/mess';

export const OwnerPortalPage: React.FC = () => {
  const {
    user,
    ownedMess,
    updateOwnerMess,
    updateOwnerSchedule,
    navigateTo,
  } = useApp();

  const todayKey = getCurrentDayKey();
  const [dayKey, setDayKey] = useState<DayKey>(todayKey);
  const [mealSlot, setMealSlot] = useState<MealSlot>('lunch');
  const [isOpenNow, setIsOpenNow] = useState(true);
  const [lunchTiming, setLunchTiming] = useState('');
  const [dinnerTiming, setDinnerTiming] = useState('');
  const [menusDraft, setMenusDraft] = useState(ownedMess?.menus ?? null);
  const [scheduleDraft, setScheduleDraft] = useState<WeeklySchedule | null>(
    ownedMess?.weeklySchedule ?? null
  );
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Add Dish form state
  const [dishName, setDishName] = useState('');
  const [dishDesc, setDishDesc] = useState('');
  const [dishPrice, setDishPrice] = useState('35');
  const [dishDiet, setDishDiet] = useState<DishDiet>('veg');
  const [dietManuallySet, setDietManuallySet] = useState(false);
  const [dishImageUrl, setDishImageUrl] = useState('');
  const [uploadingAddImage, setUploadingAddImage] = useState(false);
  const addFileInputRef = useRef<HTMLInputElement | null>(null);

  // Edit Dish modal/drawer state
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPrice, setEditPrice] = useState('35');
  const [editDiet, setEditDiet] = useState<DishDiet>('veg');
  const [editDietManuallySet, setEditDietManuallySet] = useState(false);
  const [editImageUrl, setEditImageUrl] = useState('');
  const [uploadingEditImage, setUploadingEditImage] = useState(false);
  const editFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!ownedMess) return;
    setIsOpenNow(ownedMess.isOpenNow);
    setLunchTiming(ownedMess.lunchTiming);
    setDinnerTiming(ownedMess.dinnerTiming);
    setMenusDraft(ownedMess.menus);
    setScheduleDraft(ownedMess.weeklySchedule);
  }, [ownedMess]);

  if (
    !user ||
    user.role !== 'owner' ||
    !ownedMess ||
    !menusDraft ||
    !scheduleDraft
  ) {
    return null;
  }

  const currentItems = menusDraft[dayKey]?.[mealSlot] ?? [];
  const computedThaliPrice = Math.max(
    40,
    currentItems.reduce((sum, item) => sum + Number(item.price || 0), 0)
  );

  const showToast = (msg: string) => {
    setSavedBanner(msg);
    setTimeout(() => setSavedBanner(null), 3200);
  };

  const persistMenuState = async (
    nextMenus: typeof menusDraft,
    nextOpen = isOpenNow,
    nextLunch = lunchTiming,
    nextDinner = dinnerTiming,
    customToast = 'Menu, images & prices synced to live cards and n8n API'
  ) => {
    setSaving(true);
    const todayMenu = nextMenus[todayKey]?.lunch ?? [];
    const lunchTotal = todayMenu.reduce(
      (s, i) => s + Number(i.price || 0),
      0
    );
    const recalculatedMealPrice =
      lunchTotal > 0 ? lunchTotal : ownedMess.pricePerMeal;

    await updateOwnerMess(ownedMess.id, {
      isOpenNow: nextOpen,
      lunchTiming: nextLunch,
      dinnerTiming: nextDinner,
      pricePerMeal: recalculatedMealPrice,
      menus: nextMenus,
    });
    setSaving(false);
    showToast(customToast);
  };

  const resetAddForm = () => {
    setDishName('');
    setDishDesc('');
    setDishPrice('35');
    setDishDiet('veg');
    setDietManuallySet(false);
    setDishImageUrl('');
    if (addFileInputRef.current) addFileInputRef.current.value = '';
  };

  const inferDietFromName = (val: string): DishDiet => {
    if (isEggDishName(val)) return 'egg';
    if (isNonVegDishName(val)) return 'non-veg';
    return 'veg';
  };

  const handleDishNameChange = (val: string) => {
    setDishName(val);
    if (!dietManuallySet) {
      setDishDiet(inferDietFromName(val));
    }
  };

  const handleAddFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAddImage(true);
    try {
      const { imageUrl } = await uploadDishImage(file);
      setDishImageUrl(imageUrl);
    } finally {
      setUploadingAddImage(false);
    }
  };

  const handleAddDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dishName.trim()) return;
    const priceNum = Math.max(1, Math.round(Number(dishPrice) || 20));
    const effectiveDiet: DishDiet = dietManuallySet
      ? dishDiet
      : inferDietFromName(dishName);
    const effectiveIsVeg = effectiveDiet === 'veg';

    const resolvedImg = resolveDishImage({
      name: dishName.trim(),
      imageUrl: dishImageUrl.trim(),
      isVeg: effectiveIsVeg,
    });

    const newItem: MenuItem = {
      id: `dish-${Date.now()}`,
      name: dishName.trim(),
      description: dishDesc.trim() || 'Freshly prepared homestyle dish',
      price: priceNum,
      isVeg: effectiveIsVeg,
      diet: effectiveDiet,
      image: resolvedImg,
      imageUrl: resolvedImg,
    };

    const nextList = [...menusDraft[dayKey][mealSlot], newItem];
    const nextMenus = {
      ...menusDraft,
      [dayKey]: {
        ...menusDraft[dayKey],
        [mealSlot]: nextList,
      },
    };
    setMenusDraft(nextMenus);
    resetAddForm();
    await persistMenuState(nextMenus);
  };

  const openEditModal = (item: MenuItem) => {
    const detected = resolveDishDiet(item);
    setEditingItem(item);
    setEditName(item.name);
    setEditDesc(item.description);
    setEditPrice(String(item.price));
    setEditDiet(detected);
    setEditDietManuallySet(false);
    setEditImageUrl(item.imageUrl || item.image || '');
  };

  const closeEditModal = () => {
    setEditingItem(null);
    if (editFileInputRef.current) editFileInputRef.current.value = '';
  };

  const handleEditNameChange = (val: string) => {
    setEditName(val);
    if (!editDietManuallySet) {
      setEditDiet(inferDietFromName(val));
    }
  };

  const handleEditFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingEditImage(true);
    try {
      const { imageUrl } = await uploadDishImage(file);
      setEditImageUrl(imageUrl);
    } finally {
      setUploadingEditImage(false);
    }
  };

  const handleSaveEditedDish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem || !editName.trim()) return;
    const priceNum = Math.max(1, Math.round(Number(editPrice) || 20));
    const effectiveIsVeg = editDiet === 'veg';
    const resolvedImg = resolveDishImage({
      name: editName.trim(),
      imageUrl: editImageUrl.trim(),
      isVeg: effectiveIsVeg,
    });

    const nextList = menusDraft[dayKey][mealSlot].map((item) =>
      item.id === editingItem.id
        ? {
            ...item,
            name: editName.trim(),
            description: editDesc.trim() || 'Freshly prepared homestyle dish',
            price: priceNum,
            isVeg: effectiveIsVeg,
            diet: editDiet,
            image: resolvedImg,
            imageUrl: resolvedImg,
          }
        : item
    );

    const nextMenus = {
      ...menusDraft,
      [dayKey]: {
        ...menusDraft[dayKey],
        [mealSlot]: nextList,
      },
    };
    setMenusDraft(nextMenus);
    closeEditModal();
    await persistMenuState(nextMenus);
  };

  const handleDeleteDish = async (dishId: string) => {
    const nextList = menusDraft[dayKey][mealSlot].filter(
      (i) => i.id !== dishId
    );
    const nextMenus = {
      ...menusDraft,
      [dayKey]: {
        ...menusDraft[dayKey],
        [mealSlot]: nextList,
      },
    };
    setMenusDraft(nextMenus);
    if (editingItem?.id === dishId) {
      closeEditModal();
    }
    await persistMenuState(nextMenus);
  };

  const handleMoveDish = async (idx: number, dir: -1 | 1) => {
    const list = [...menusDraft[dayKey][mealSlot]];
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(idx, 1);
    list.splice(targetIdx, 0, moved);

    const nextMenus = {
      ...menusDraft,
      [dayKey]: {
        ...menusDraft[dayKey],
        [mealSlot]: list,
      },
    };
    setMenusDraft(nextMenus);
    await persistMenuState(nextMenus);
  };

  const handleCopyDayMenuToAll = async () => {
    const sourceDay = menusDraft[dayKey];
    const nextMenus = { ...menusDraft };
    ORDERED_DAYS.forEach((d) => {
      nextMenus[d] = {
        lunch: sourceDay.lunch.map((item, i) => ({
          ...item,
          id: `${d}-l-${i}-${Date.now()}`,
        })),
        dinner: sourceDay.dinner.map((item, i) => ({
          ...item,
          id: `${d}-d-${i}-${Date.now()}`,
        })),
      };
    });
    setMenusDraft(nextMenus);
    await persistMenuState(
      nextMenus,
      isOpenNow,
      lunchTiming,
      dinnerTiming,
      `Copied ${DAY_LABELS[dayKey]}'s menu & dish images to all 7 days`
    );
  };

  const handleScheduleChange = (
    day: DayKey,
    field:
      | 'lunchOpen'
      | 'lunchClose'
      | 'dinnerOpen'
      | 'dinnerClose'
      | 'isWeeklyOff',
    val: string | boolean
  ) => {
    setScheduleDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [day]: {
          ...prev[day],
          [field]: val,
        },
      };
    });
  };

  const handleApplyToAllWeekdays = () => {
    const source = scheduleDraft[dayKey];
    const weekdays: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri'];
    setScheduleDraft((prev) => {
      if (!prev) return prev;
      const next = { ...prev };
      weekdays.forEach((d) => {
        next[d] = { ...source };
      });
      return next;
    });
  };

  const handleSaveSchedule = async () => {
    setSaving(true);
    await updateOwnerSchedule(ownedMess.id, scheduleDraft, isOpenNow);
    setSaving(false);
    showToast('7-day weekly schedule saved & synced');
  };

  const addPreviewSrc = resolveDishImage({
    name: dishName || 'Veg Thali',
    imageUrl: dishImageUrl.trim(),
    isVeg: dishDiet === 'veg',
  });

  const editPreviewSrc = resolveDishImage({
    name: editName || 'Veg Thali',
    imageUrl: editImageUrl.trim(),
    isVeg: editDiet === 'veg',
  });

  const editingIdx = editingItem
    ? currentItems.findIndex((i) => i.id === editingItem.id)
    : -1;

  return (
    <main className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-28 md:pb-12 space-y-4">
      {/* Owner Header Card */}
      <section className="editorial-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF0EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#5C7363]">
              <ChefHat className="h-3 w-3" />
              Manage My Menu
            </span>
            <span className="text-[11px] text-[#6B635B]">
              {ownedMess.updatedAgo}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#1F1C19] mt-1.5">
            {ownedMess.name}
          </h1>
          <p className="text-xs text-[#6B635B]">
            Base thali price auto-calculated:{' '}
            <strong className="text-[#C85A32]">
              ₹{ownedMess.pricePerMeal} / meal
            </strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !isOpenNow;
              setIsOpenNow(next);
              persistMenuState(menusDraft, next);
            }}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
              isOpenNow
                ? 'bg-[#EAF0EC] text-[#5C7363] border border-[#5C7363]/25'
                : 'bg-[#1F1C19] text-white'
            }`}
          >
            {isOpenNow ? '● Open now (Tap to Close)' : '○ Closed (Tap to Open)'}
          </button>

          <button
            type="button"
            onClick={() => navigateTo('mess-detail', ownedMess.id)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EFE6] hover:bg-[#EDE4D7] px-4 py-2 text-xs font-semibold text-[#1F1C19]"
          >
            <span>View Public Card</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>

      {savedBanner && (
        <div className="rounded-full bg-[#EAF0EC] border border-[#5C7363]/30 px-4 py-2 text-xs font-semibold text-[#5C7363] flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{savedBanner}</span>
        </div>
      )}

      {/* Responsive xl+ 2-Column Workspace (Menu CRUD + Weekly Schedule) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 sm:gap-5 items-start">
      {/* 7-Day Menu CRUD Section */}
      <section className="editorial-card p-4 sm:p-5 xl:col-span-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="overflow-x-auto no-scrollbar pb-1">
            <CurvedTabs<DayKey>
              size="sm"
              value={dayKey}
              onChange={setDayKey}
              options={ORDERED_DAYS.map((d) => ({
                value: d,
                label: d === todayKey ? `${DAY_LABELS[d]} •` : DAY_LABELS[d],
              }))}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <CurvedTabs<MealSlot>
              size="sm"
              value={mealSlot}
              onChange={setMealSlot}
              options={[
                { value: 'lunch', label: 'Lunch' },
                { value: 'dinner', label: 'Dinner' },
              ]}
            />
            <button
              type="button"
              onClick={handleCopyDayMenuToAll}
              title="Copy this day's menu to all 7 days"
              className="inline-flex items-center gap-1 rounded-full bg-[#F5EFE6] hover:bg-[#EDE4D7] px-3 py-1.5 text-xs font-semibold text-[#1F1C19] shrink-0"
            >
              <Copy className="h-3 w-3 text-[#C85A32]" />
              <span>Copy day menu</span>
            </button>
          </div>
        </div>

        {/* ADD DISH Card with Image Upload, URL Input, Quick Presets & Live Thumbnail */}
        <form
          onSubmit={handleAddDish}
          className="rounded-2xl bg-[#FAF6F0] border border-[#1F1C19]/8 p-4 mb-5 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#1F1C19]">
              ADD DISH ({DAY_LABELS[dayKey]} •{' '}
              {mealSlot === 'lunch' ? 'Lunch' : 'Dinner'})
            </h3>
            {dishImageUrl && (
              <button
                type="button"
                onClick={() => {
                  setDishImageUrl('');
                  if (addFileInputRef.current) addFileInputRef.current.value = '';
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C85A32] hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset photo</span>
              </button>
            )}
          </div>

          {/* Image Preview + File Upload + Image URL */}
          <div className="rounded-2xl bg-white/85 border border-[#1F1C19]/8 p-3 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              {/* Live 56x56 Thumbnail Preview */}
              <div className="flex items-center gap-3 shrink-0">
                <img
                  src={addPreviewSrc}
                  alt={dishName || 'Dish preview'}
                  onError={(e) => {
                    e.currentTarget.src = LOCAL_THALI_FALLBACK_SVG;
                  }}
                  className="w-14 h-14 rounded-xl object-cover border border-[#1F1C19]/10 bg-[#F5EFE6] shrink-0"
                />
                <div className="sm:hidden">
                  <p className="text-xs font-semibold text-[#1F1C19]">
                    Dish Photo Preview
                  </p>
                  <p className="text-[11px] text-[#6B635B]">
                    {dishImageUrl ? 'Custom photo ready' : 'Auto food fallback'}
                  </p>
                </div>
              </div>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                <div className="sm:col-span-4">
                  <input
                    ref={addFileInputRef}
                    type="file"
                    accept="image/*"
                    aria-label="Upload dish photo"
                    onChange={handleAddFileUpload}
                    className="hidden"
                    id="add-dish-file-input"
                  />
                  <label
                    htmlFor="add-dish-file-input"
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F5EFE6] hover:bg-[#EDE4D7] border border-[#1F1C19]/10 px-3 py-2 text-xs font-semibold text-[#1F1C19] cursor-pointer transition-colors whitespace-nowrap"
                  >
                    {uploadingAddImage ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C85A32]" />
                        <span>Compressing...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5 text-[#C85A32]" />
                        <span>Upload Photo</span>
                      </>
                    )}
                  </label>
                </div>

                <div className="sm:col-span-8 relative">
                  <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6B635B]" />
                  <input
                    type="url"
                    value={dishImageUrl}
                    onChange={(e) => setDishImageUrl(e.target.value)}
                    placeholder="Or paste dish image URL (https://...)"
                    aria-label="Dish image URL"
                    className="w-full rounded-xl bg-[#FAF6F0] border border-[#1F1C19]/10 pl-8 pr-8 py-2 text-xs text-[#1F1C19] placeholder:text-[#6B635B]/75"
                  />
                  {dishImageUrl && (
                    <button
                      type="button"
                      aria-label="Clear image URL"
                      onClick={() => setDishImageUrl('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B635B] hover:text-[#C85A32]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Thali / Dish Presets */}
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#6B635B] shrink-0 mr-0.5">
                <ImagePlus className="h-3 w-3 text-[#C85A32]" />
                Presets:
              </span>
              {DISH_IMAGE_PRESETS.map((preset) => {
                const selected = dishImageUrl === preset.imageUrl;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setDishImageUrl(preset.imageUrl);
                      if (!dietManuallySet && !dishName.trim()) {
                        setDishDiet(
                          preset.id === 'egg-curry'
                            ? 'egg'
                            : preset.isVeg
                            ? 'veg'
                            : 'non-veg'
                        );
                      }
                    }}
                    className={`shrink-0 inline-flex items-center gap-1.5 rounded-full pl-1 pr-2.5 py-0.5 text-[11px] font-semibold border transition-all ${
                      selected
                        ? 'bg-[#C85A32] border-[#C85A32] text-white shadow-sm'
                        : 'bg-[#FAF6F0] hover:bg-[#F5EFE6] border-[#1F1C19]/10 text-[#1F1C19]'
                    }`}
                  >
                    <img
                      src={preset.imageUrl}
                      alt={preset.label}
                      className="h-5 w-5 rounded-full object-cover"
                    />
                    <span>{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Dish Name, Description, Price */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={dishName}
              onChange={(e) => handleDishNameChange(e.target.value)}
              placeholder="Dish name (e.g. Homestyle Egg Curry)"
              aria-label="Dish name"
              className="sm:col-span-5 rounded-xl bg-white border border-[#1F1C19]/10 px-3 py-2 text-xs text-[#1F1C19]"
              required
            />
            <input
              type="text"
              value={dishDesc}
              onChange={(e) => setDishDesc(e.target.value)}
              placeholder="Short description"
              aria-label="Short description"
              className="sm:col-span-4 rounded-xl bg-white border border-[#1F1C19]/10 px-3 py-2 text-xs text-[#1F1C19]"
            />
            <input
              type="number"
              min={1}
              value={dishPrice}
              onChange={(e) => setDishPrice(e.target.value)}
              placeholder="₹ Price"
              aria-label="Dish price"
              className="sm:col-span-3 rounded-xl bg-white border border-[#1F1C19]/10 px-3 py-2 text-xs text-[#1F1C19]"
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(['veg', 'egg', 'non-veg'] as const).map((opt) => {
                const active = dishDiet === opt;
                const activeClasses =
                  opt === 'veg'
                    ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                    : opt === 'egg'
                    ? 'bg-[#FEF3C7] border-[#B45309] text-[#B45309]'
                    : 'bg-[#FEE2E2] border-[#B91C1C] text-[#B91C1C]';
                const label =
                  opt === 'veg' ? 'Veg' : opt === 'egg' ? 'Egg' : 'Non-Veg';

                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setDishDiet(opt);
                      setDietManuallySet(true);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                      active
                        ? activeClasses
                        : 'bg-white border-[#1F1C19]/10 text-[#6B635B]'
                    }`}
                  >
                    <DietMark diet={opt} size="sm" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            <button
              type="submit"
              disabled={saving || uploadingAddImage}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C85A32] hover:bg-[#B04B27] disabled:opacity-60 text-white px-4 py-2 text-xs font-semibold shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Dish</span>
            </button>
          </div>
        </form>

        {/* Dish List with 56x56px Thumbnails + Standard Veg/Egg/Non-Veg Tags */}
        <div className="divide-y divide-[#1F1C19]/5">
          {currentItems.map((item, idx) => {
            const dishDiet = resolveDishDiet(item);
            const thumbSrc = resolveDishImage({
              ...item,
              isVeg: dishDiet === 'veg',
            });

            return (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={thumbSrc}
                    alt={item.name}
                    onError={(e) => {
                      e.currentTarget.src = LOCAL_THALI_FALLBACK_SVG;
                    }}
                    className="w-14 h-14 rounded-xl object-cover border border-[#1F1C19]/10 bg-[#F5EFE6] shrink-0"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      <DietMark diet={dishDiet} />
                      <p className="text-sm font-semibold text-[#1F1C19] truncate">
                        {item.name}
                      </p>
                      <DishDietPill diet={dishDiet} />
                      <span className="rounded-full bg-[#FAF6F0] border border-[#1F1C19]/8 px-2.5 py-0.5 text-xs font-bold text-[#1F1C19]">
                        ₹{item.price}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B635B] truncate mt-0.5">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-1 shrink-0 pl-16 sm:pl-0">
                  <button
                    type="button"
                    aria-label="Move up"
                    disabled={idx === 0}
                    onClick={() => handleMoveDish(idx, -1)}
                    className="p-1.5 rounded-full hover:bg-[#F5EFE6] disabled:opacity-30 text-[#6B635B]"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Move down"
                    disabled={idx === currentItems.length - 1}
                    onClick={() => handleMoveDish(idx, 1)}
                    className="p-1.5 rounded-full hover:bg-[#F5EFE6] disabled:opacity-30 text-[#6B635B]"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => openEditModal(item)}
                    className="p-1.5 rounded-full hover:bg-[#F5EFE6] text-[#1F1C19]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => handleDeleteDish(item.id)}
                    className="p-1.5 rounded-full hover:bg-[#F9ECE7] text-[#C85A32]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 pt-3 border-t border-[#1F1C19]/5 flex items-center justify-between text-xs text-[#6B635B]">
          <span>
            {currentItems.length} dishes in {DAY_LABELS[dayKey]} {mealSlot}
          </span>
          <span>
            Slot Total:{' '}
            <strong className="text-[#1F1C19]">₹{computedThaliPrice}</strong>
          </span>
        </div>
      </section>

      {/* 7-Day Weekly Schedule ("Kab Chalu, Kab Band") */}
      <section className="editorial-card p-4 sm:p-5 xl:col-span-5 xl:sticky xl:top-20">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#1F1C19] flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-[#C85A32]" />
              7-Day Open/Close Schedule
            </h2>
            <p className="text-xs text-[#6B635B]">
              Set daily Lunch/Dinner open-close hours &amp; Weekly Off days.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleApplyToAllWeekdays}
              className="rounded-full bg-[#F5EFE6] hover:bg-[#EDE4D7] px-3.5 py-1.5 text-xs font-semibold text-[#1F1C19]"
            >
              Apply {DAY_LABELS[dayKey]} to all weekdays
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveSchedule}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C85A32] hover:bg-[#B04B27] text-white px-4 py-1.5 text-xs font-semibold"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Save Schedule</span>
            </button>
          </div>
        </div>

        <div className="space-y-2">
          {ORDERED_DAYS.map((d) => {
            const row = scheduleDraft[d];
            return (
              <div
                key={d}
                className="rounded-2xl bg-[#FAF6F0] px-3.5 py-2.5 grid grid-cols-1 sm:grid-cols-12 xl:grid-cols-1 items-center gap-2 text-xs"
              >
                <div className="sm:col-span-2 xl:col-span-1 font-bold text-[#1F1C19] flex items-center justify-between gap-2">
                  <span>{DAY_LABELS[d]}</span>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6B635B] sm:hidden xl:inline-flex cursor-pointer">
                    <input
                      type="checkbox"
                      checked={row.isWeeklyOff}
                      onChange={(e) =>
                        handleScheduleChange(d, 'isWeeklyOff', e.target.checked)
                      }
                      className="accent-[#C85A32]"
                    />
                    <span>Weekly Off</span>
                  </label>
                </div>

                <div className="sm:col-span-10 xl:col-span-1 grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div className="flex items-center gap-1.5">
                    <Clock className="h-3 w-3 text-[#6B635B] shrink-0 sm:hidden xl:inline" />
                    <span className="text-[10px] font-semibold text-[#6B635B] w-10 shrink-0 sm:hidden xl:inline">
                      Lunch
                    </span>
                    <input
                      type="text"
                      disabled={row.isWeeklyOff}
                      value={row.lunchOpen}
                      onChange={(e) =>
                        handleScheduleChange(d, 'lunchOpen', e.target.value)
                      }
                      aria-label={`${DAY_LABELS[d]} lunch open`}
                      className="w-full min-w-0 rounded-lg bg-white border border-[#1F1C19]/10 px-2 py-1 text-[11px] disabled:opacity-50"
                    />
                    <span>–</span>
                    <input
                      type="text"
                      disabled={row.isWeeklyOff}
                      value={row.lunchClose}
                      onChange={(e) =>
                        handleScheduleChange(d, 'lunchClose', e.target.value)
                      }
                      aria-label={`${DAY_LABELS[d]} lunch close`}
                      className="w-full min-w-0 rounded-lg bg-white border border-[#1F1C19]/10 px-2 py-1 text-[11px] disabled:opacity-50"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-semibold text-[#6B635B] w-10 shrink-0 sm:hidden xl:inline">
                      Dinner
                    </span>
                    <input
                      type="text"
                      disabled={row.isWeeklyOff}
                      value={row.dinnerOpen}
                      onChange={(e) =>
                        handleScheduleChange(d, 'dinnerOpen', e.target.value)
                      }
                      aria-label={`${DAY_LABELS[d]} dinner open`}
                      className="w-full min-w-0 rounded-lg bg-white border border-[#1F1C19]/10 px-2 py-1 text-[11px] disabled:opacity-50"
                    />
                    <span>–</span>
                    <input
                      type="text"
                      disabled={row.isWeeklyOff}
                      value={row.dinnerClose}
                      onChange={(e) =>
                        handleScheduleChange(d, 'dinnerClose', e.target.value)
                      }
                      aria-label={`${DAY_LABELS[d]} dinner close`}
                      className="w-full min-w-0 rounded-lg bg-white border border-[#1F1C19]/10 px-2 py-1 text-[11px] disabled:opacity-50"
                    />
                  </div>
                </div>

                <div className="hidden sm:flex xl:hidden sm:col-span-12 justify-end">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#6B635B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={row.isWeeklyOff}
                      onChange={(e) =>
                        handleScheduleChange(d, 'isWeeklyOff', e.target.checked)
                      }
                      className="accent-[#C85A32]"
                    />
                    <span>Weekly Off</span>
                  </label>
                </div>
              </div>
            );
          })}
        </div>
      </section>
      </div>

      {/* Edit Dish Modal / Drawer (Swap/Remove Image + Reorder + Delete) */}
      {editingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Edit ${editingItem.name}`}
          onClick={closeEditModal}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F1C19]/45 backdrop-blur-sm p-0 sm:p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveEditedDish}
            className="w-full sm:max-w-lg glass-surface-strong rounded-t-[26px] sm:rounded-[26px] p-5 sm:p-6 max-h-[92vh] overflow-y-auto shadow-glass-lg space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#C85A32]">
                  Edit Dish • {DAY_LABELS[dayKey]} ({mealSlot})
                </span>
                <h2 className="font-display text-xl font-bold text-[#1F1C19] mt-0.5">
                  {editingItem.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                aria-label="Close edit dish modal"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white/80 hover:bg-white text-[#1F1C19] border border-[#1F1C19]/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Swap / Remove Image Section */}
            <div className="rounded-2xl bg-white/85 border border-[#1F1C19]/8 p-3.5 space-y-3">
              <div className="flex items-center gap-3.5">
                <img
                  src={editPreviewSrc}
                  alt={editName || 'Dish thumbnail'}
                  onError={(e) => {
                    e.currentTarget.src = LOCAL_THALI_FALLBACK_SVG;
                  }}
                  className="w-14 h-14 rounded-xl object-cover border border-[#1F1C19]/10 bg-[#F5EFE6] shrink-0"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={editFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleEditFileUpload}
                      className="hidden"
                      id="edit-dish-file-input"
                    />
                    <label
                      htmlFor="edit-dish-file-input"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EFE6] hover:bg-[#EDE4D7] px-3 py-1.5 text-xs font-semibold text-[#1F1C19] cursor-pointer"
                    >
                      {uploadingEditImage ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C85A32]" />
                          <span>Uploading...</span>
                        </>
                      ) : (
                        <>
                          <Upload className="h-3.5 w-3.5 text-[#C85A32]" />
                          <span>Swap Photo</span>
                        </>
                      )}
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        setEditImageUrl('');
                        if (editFileInputRef.current)
                          editFileInputRef.current.value = '';
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-[#F9ECE7] hover:bg-[#C85A32] text-[#C85A32] hover:text-white px-3 py-1.5 text-xs font-semibold transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Remove Image</span>
                    </button>
                  </div>

                  <div className="relative">
                    <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#6B635B]" />
                    <input
                      type="url"
                      value={editImageUrl}
                      onChange={(e) => setEditImageUrl(e.target.value)}
                      placeholder="Paste custom image URL (https://...)"
                      aria-label="Edit dish image URL"
                      className="w-full rounded-xl bg-[#FAF6F0] border border-[#1F1C19]/10 pl-8 pr-3 py-1.5 text-xs text-[#1F1C19]"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
                {DISH_IMAGE_PRESETS.map((preset) => {
                  const selected = editImageUrl === preset.imageUrl;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setEditImageUrl(preset.imageUrl)}
                      className={`shrink-0 inline-flex items-center gap-1.5 rounded-full pl-1 pr-2.5 py-0.5 text-[11px] font-semibold border transition-all ${
                        selected
                          ? 'bg-[#C85A32] border-[#C85A32] text-white'
                          : 'bg-[#FAF6F0] hover:bg-[#F5EFE6] border-[#1F1C19]/10 text-[#1F1C19]'
                      }`}
                    >
                      <img
                        src={preset.imageUrl}
                        alt={preset.label}
                        className="h-5 w-5 rounded-full object-cover"
                      />
                      <span>{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dish Fields */}
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-[#1F1C19] mb-1">
                  Dish Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => handleEditNameChange(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#1F1C19]/10 px-3 py-2 text-sm text-[#1F1C19]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1F1C19] mb-1">
                  Short Description
                </label>
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full rounded-xl bg-white border border-[#1F1C19]/10 px-3 py-2 text-sm text-[#1F1C19]"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="w-32">
                  <label className="block text-xs font-semibold text-[#1F1C19] mb-1">
                    Price (₹)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full rounded-xl bg-white border border-[#1F1C19]/10 px-3 py-2 text-sm text-[#1F1C19]"
                    required
                  />
                </div>

                <div className="flex items-center gap-1.5 pt-5">
                  {(['veg', 'egg', 'non-veg'] as const).map((opt) => {
                    const active = editDiet === opt;
                    const activeClasses =
                      opt === 'veg'
                        ? 'bg-[#DCFCE7] border-[#15803D] text-[#15803D]'
                        : opt === 'egg'
                        ? 'bg-[#FEF3C7] border-[#B45309] text-[#B45309]'
                        : 'bg-[#FEE2E2] border-[#B91C1C] text-[#B91C1C]';
                    const label =
                      opt === 'veg'
                        ? 'Veg'
                        : opt === 'egg'
                        ? 'Egg'
                        : 'Non-Veg';

                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setEditDiet(opt);
                          setEditDietManuallySet(true);
                        }}
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold border transition-colors ${
                          active
                            ? activeClasses
                            : 'bg-white border-[#1F1C19]/10 text-[#6B635B]'
                        }`}
                      >
                        <DietMark diet={opt} size="sm" />
                        <span>{label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer: Reorder + Delete + Save */}
            <div className="pt-3 border-t border-[#1F1C19]/8 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={editingIdx <= 0}
                  onClick={() => editingIdx > 0 && handleMoveDish(editingIdx, -1)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#F5EFE6] hover:bg-[#EDE4D7] disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-[#1F1C19]"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                  <span>Up</span>
                </button>
                <button
                  type="button"
                  disabled={
                    editingIdx < 0 || editingIdx >= currentItems.length - 1
                  }
                  onClick={() =>
                    editingIdx >= 0 && handleMoveDish(editingIdx, 1)
                  }
                  className="inline-flex items-center gap-1 rounded-full bg-[#F5EFE6] hover:bg-[#EDE4D7] disabled:opacity-40 px-3 py-1.5 text-xs font-semibold text-[#1F1C19]"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                  <span>Down</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteDish(editingItem.id)}
                  className="inline-flex items-center gap-1 rounded-full bg-[#F9ECE7] hover:bg-[#C85A32] text-[#C85A32] hover:text-white px-3 py-1.5 text-xs font-semibold transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={saving || uploadingEditImage}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C85A32] hover:bg-[#B04B27] disabled:opacity-60 text-white px-5 py-2 text-xs font-semibold shadow-sm"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save Changes</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
};
