import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Bot,
  CalendarClock,
  Check,
  ChefHat,
  Loader2,
  Navigation,
  Plus,
  Send,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCurrentDayKey, getMessOpenStatus } from '../data/messes';
import { LOCAL_THALI_FALLBACK_SVG } from '../services/dishImages';
import { formatDistance } from '../services/location';
import {
  getKhanavalChatSessionId,
  KhanavalChatPayload,
  sendKhanavalChatMessage,
} from '../services/n8nChat';
import {
  OwnerStagedDraft,
  parseOwnerCopilotCommand,
  postOwnerN8nSyncEvent,
} from '../services/ownerCopilot';
import { MessWithDistance } from '../types/mess';
import { DietMark, DishDietPill } from './DietTag';

interface ChatAction {
  type: 'open-mess' | 'add-cart' | 'directions' | 'open-saved' | 'owner-login';
  label: string;
  messId?: string;
}

interface ChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  time: string;
  actions?: ChatAction[];
  draft?: OwnerStagedDraft;
}

function nowTime(): string {
  return new Date().toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function renderFormattedMessageText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, lineIdx) => {
    const bulletNorm = line.replace(/^\s*\*\s+/, '• ');
    const parts = bulletNorm.split(/(\*\*[^*]+\*\*)/g);
    return (
      <React.Fragment key={lineIdx}>
        {parts.map((part, idx) =>
          part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
            <strong key={idx} className="font-semibold">
              {part.slice(2, -2)}
            </strong>
          ) : (
            <React.Fragment key={idx}>{part}</React.Fragment>
          )
        )}
        {lineIdx < lines.length - 1 && <br />}
      </React.Fragment>
    );
  });
}

const BUYER_QUICK_PROMPTS = [
  "What's open now?",
  'Cheapest thali',
  '1: Lunch',
  '2: Dinner',
  '4: Route',
  'My Cart',
];

const OWNER_QUICK_CHIPS: Array<{ label: string; template: string }> = [
  { label: '+ Add Dish', template: 'Add Aloo Matar ₹35 veg for Thu dinner' },
  { label: 'Update Prices', template: 'Set 3 Phulka Rotis to ₹30' },
  { label: 'Copy From Day', template: 'Copy Wed lunch to Thu lunch' },
  {
    label: 'Copy From Mess',
    template: 'Copy Veg Thali items from Annapurna Home Kitchen',
  },
  {
    label: 'Set Hours',
    template: 'Set lunch 12:00 PM - 3:00 PM on weekdays',
  },
];

export const FloatingBot: React.FC = () => {
  const {
    currentPage,
    user,
    ownedMess,
    allAdaptedMesses,
    location,
    radiusKm,
    nearbyMesses,
    cartItems,
    addToCart,
    updateOwnerMess,
    updateOwnerSchedule,
    logout,
    navigateTo,
    openDirections,
  } = useApp();

  const isOwnerMode = user?.role === 'owner';

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [applyingDraftId, setApplyingDraftId] = useState<string | null>(null);
  const [activeMessId, setActiveMessId] = useState<string | null>(
    nearbyMesses[0]?.id ?? null
  );

  const [buyerMessages, setBuyerMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'buyer-welcome',
      sender: 'bot',
      text: `Namaste! I'm Khanaval Bot (WhatsApp 1–5 guide). Showing ${nearbyMesses.length} kitchens within ${radiusKm} km of ${
        location.areaLabel || 'Kalamboli, Navi Mumbai'
      }. Pick a dish or reply 1: Lunch, 2: Dinner, 3: Owner Contact, 4: Directions, 5: Change Search!`,
      time: nowTime(),
    },
  ]);

  const [ownerMessages, setOwnerMessages] = useState<ChatMessage[]>([]);

  // Reset/seed owner welcome when ownedMess changes
  useEffect(() => {
    if (!isOwnerMode) return;
    if (ownedMess) {
      setOwnerMessages([
        {
          id: `owner-welcome-${ownedMess.id}`,
          sender: 'bot',
          text: `Namaste! I'm your Owner Copilot for ${ownedMess.name}. Tell me to add a dish, update prices, copy from another day or kitchen, or set hours — I'll preview changes for approval before saving.`,
          time: nowTime(),
        },
      ]);
    } else {
      setOwnerMessages([
        {
          id: 'owner-login-prompt',
          sender: 'bot',
          text: 'Sign in with a Mess Owner account (e.g. annapurna@gmail.com or panvel@gmail.com) to draft menu, price, and schedule updates with Owner Copilot.',
          time: nowTime(),
          actions: [{ type: 'owner-login', label: 'Go to Owner Login' }],
        },
      ]);
    }
  }, [isOwnerMode, ownedMess?.id, ownedMess?.name]);

  const messages = isOwnerMode ? ownerMessages : buyerMessages;
  const setMessages = isOwnerMode ? setOwnerMessages : setBuyerMessages;

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen, isOwnerMode]);

  const buildBuyerReply = (queryRaw: string): ChatMessage => {
    const q = queryRaw.trim().toLowerCase();
    const todayKey = getCurrentDayKey();
    const currentMess =
      nearbyMesses.find((m) => m.id === activeMessId) ?? nearbyMesses[0];

    // n8n WhatsApp 1-5 Workflow commands
    const choiceMatch = q.match(/^([1-5])(?:\s*[:.\-]|$)/);
    if (choiceMatch && currentMess) {
      const choice = choiceMatch[1];
      fetch('/api/v1/whatsapp/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messId: currentMess.id,
          messName: currentMess.name,
          choice,
        }),
      }).catch(() => {});

      if (choice === '1') {
        const items = currentMess.menus[todayKey].lunch
          .map((d) => `${d.name} (₹${d.price})`)
          .join(', ');
        return {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: `1️⃣ ${currentMess.name} — Today's Lunch (${currentMess.lunchTiming}): ${items}. Combo: ₹${currentMess.pricePerMeal}.`,
          time: nowTime(),
          actions: [
            { type: 'open-mess', label: 'Open Menu', messId: currentMess.id },
            { type: 'add-cart', label: '+ Add Lunch', messId: currentMess.id },
          ],
        };
      }
      if (choice === '2') {
        const items = currentMess.menus[todayKey].dinner
          .map((d) => `${d.name} (₹${d.price})`)
          .join(', ');
        return {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: `2️⃣ ${currentMess.name} — Today's Dinner (${currentMess.dinnerTiming}): ${items}. Combo: ₹${currentMess.pricePerMeal}.`,
          time: nowTime(),
          actions: [
            { type: 'open-mess', label: 'Open Menu', messId: currentMess.id },
          ],
        };
      }
      if (choice === '3') {
        return {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: `3️⃣ Owner Contact for ${currentMess.name}: WhatsApp +${currentMess.whatsappNumber}.`,
          time: nowTime(),
          actions: [
            {
              type: 'open-mess',
              label: 'Open WhatsApp Dock',
              messId: currentMess.id,
            },
          ],
        };
      }
      if (choice === '4') {
        return {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: `4️⃣ Car / Bike / Walking directions ready for ${currentMess.name} (${formatDistance(
            currentMess.distanceKm
          )} away).`,
          time: nowTime(),
          actions: [
            {
              type: 'directions',
              label: 'Open Satellite Route',
              messId: currentMess.id,
            },
          ],
        };
      }
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: `5️⃣ Send another dish name (like "chicken thali", "veg thali", "roti bhaji") or tap the location pill in the navbar to switch neighborhoods!`,
        time: nowTime(),
      };
    }

    if (q.includes('cart') || q.includes('saved')) {
      if (cartItems.length === 0) {
        return {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: 'Your Saved Cart is currently empty. Ask me for a mess to add one!',
          time: nowTime(),
        };
      }
      const total = cartItems.reduce((sum, item) => {
        const m = nearbyMesses.find((x) => x.id === item.messId);
        return sum + (m ? m.pricePerMeal * item.quantity : 0);
      }, 0);
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: `You have ${cartItems.length} mess(es) in your Saved Cart totaling ₹${total}.`,
        time: nowTime(),
        actions: [{ type: 'open-saved', label: 'Open Saved Cart' }],
      };
    }

    if (q.includes('cheap') || q.includes('budget') || q.includes('low')) {
      const sorted = [...nearbyMesses].sort(
        (a, b) => a.pricePerMeal - b.pricePerMeal
      );
      const best = sorted[0];
      if (best) {
        return {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: `Most budget-friendly nearby: ${best.name} at ₹${best.pricePerMeal}/meal (${formatDistance(
            best.distanceKm
          )} away in ${best.area}).`,
          time: nowTime(),
          actions: [
            { type: 'open-mess', label: 'View Menu', messId: best.id },
            { type: 'add-cart', label: '+ Add to Cart', messId: best.id },
          ],
        };
      }
    }

    if (q.includes('open')) {
      const openList = nearbyMesses.filter((m) => getMessOpenStatus(m).isOpen);
      const top = openList.slice(0, 2);
      if (top.length === 0) {
        return {
          id: `bot-${Date.now()}`,
          sender: 'bot',
          text: 'No kitchens are currently marked open within your radius. Try expanding up to 10 km.',
          time: nowTime(),
        };
      }
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: `${openList.length} kitchens are open right now. Top picks: ${top
          .map((m) => `${m.name} (₹${m.pricePerMeal})`)
          .join(' & ')}.`,
        time: nowTime(),
        actions: top.map((m) => ({
          type: 'open-mess',
          label: m.name.split(' ')[0],
          messId: m.id,
        })),
      };
    }

    if (q.includes('veg') && !q.includes('non')) {
      const vegList = nearbyMesses.filter((m) => m.diet === 'veg').slice(0, 2);
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text:
          vegList.length > 0
            ? `Pure Veg kitchens near you: ${vegList
                .map((m) => `${m.name} (₹${m.pricePerMeal})`)
                .join(', ')}.`
            : 'No Pure Veg kitchens found in your current radius.',
        time: nowTime(),
        actions: vegList.map((m) => ({
          type: 'open-mess',
          label: m.name.split(' ')[0],
          messId: m.id,
        })),
      };
    }

    const matchedMess: MessWithDistance | undefined = nearbyMesses.find((m) => {
      const inName = m.name.toLowerCase().includes(q);
      const inArea = m.area.toLowerCase().includes(q);
      const inDish = m.menus[todayKey].lunch
        .concat(m.menus[todayKey].dinner)
        .some((d) => d.name.toLowerCase().includes(q));
      return inName || inArea || inDish;
    });

    if (matchedMess) {
      setActiveMessId(matchedMess.id);
      const todayLunch = matchedMess.menus[todayKey].lunch
        .slice(0, 2)
        .map((d) => d.name)
        .join(', ');
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: `${matchedMess.name} (${matchedMess.area}, ${formatDistance(
          matchedMess.distanceKm
        )}) • ₹${matchedMess.pricePerMeal}/meal. Today's highlights: ${todayLunch}. Reply 1 (Lunch), 2 (Dinner), 3 (Owner), 4 (Route), 5 (New search).`,
        time: nowTime(),
        actions: [
          { type: 'open-mess', label: 'Open Menu', messId: matchedMess.id },
          { type: 'add-cart', label: '+ Add', messId: matchedMess.id },
          { type: 'directions', label: 'Route', messId: matchedMess.id },
        ],
      };
    }

    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text: `I found ${nearbyMesses.length} messes within ${radiusKm} km. Try asking for "Annapurna", "Vidyarthi", "Pure Veg", "Cheapest thali", or "What's open now?".`,
      time: nowTime(),
    };
  };

  const buildOwnerReply = (queryRaw: string): ChatMessage => {
    if (!ownedMess) {
      return {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: 'Please sign in as a Mess Owner first to draft and apply menu updates.',
        time: nowTime(),
        actions: [{ type: 'owner-login', label: 'Go to Owner Login' }],
      };
    }

    const parsed = parseOwnerCopilotCommand(
      queryRaw,
      ownedMess,
      allAdaptedMesses
    );
    return {
      id: `bot-${Date.now()}`,
      sender: 'bot',
      text: parsed.replyText,
      time: nowTime(),
      draft: parsed.draft,
    };
  };

  const sendMessageText = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSendingChat) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed,
      time: nowTime(),
    };

    const localReply = isOwnerMode
      ? buildOwnerReply(trimmed)
      : buildBuyerReply(trimmed);

    const payload: KhanavalChatPayload = {
      sessionId: getKhanavalChatSessionId(),
      chatInput: trimmed,
      role: user?.role ?? 'guest',
      areaLabel: location.areaLabel || undefined,
      radiusKm,
      selectedMessId: activeMessId,
      ownedMessId: user?.ownedMessId ?? null,
    };

    const hasStructuredLocalCard = isOwnerMode
      ? Boolean(localReply.draft) || !ownedMess
      : Boolean(localReply.actions && localReply.actions.length > 0);

    setInput('');

    if (hasStructuredLocalCard) {
      setMessages((prev) => [...prev, userMsg, localReply]);
      sendKhanavalChatMessage(payload).catch(() => {});
      return;
    }

    setMessages((prev) => [...prev, userMsg]);
    setIsSendingChat(true);
    try {
      const n8nText = await sendKhanavalChatMessage(payload);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-n8n-${Date.now()}`,
          sender: 'bot',
          text: n8nText || localReply.text,
          time: nowTime(),
        },
      ]);
    } catch {
      setMessages((prev) => [...prev, localReply]);
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleApplyDraft = async (msgId: string, draft: OwnerStagedDraft) => {
    if (!ownedMess || draft.status !== 'pending') return;
    setApplyingDraftId(draft.id);

    try {
      if (draft.nextMenus) {
        const todayKey = getCurrentDayKey();
        const todayLunch = draft.nextMenus[todayKey]?.lunch ?? [];
        const lunchTotal = todayLunch.reduce(
          (s, i) => s + Number(i.price || 0),
          0
        );
        await updateOwnerMess(ownedMess.id, {
          menus: draft.nextMenus,
          ...(lunchTotal > 0 ? { pricePerMeal: lunchTotal } : {}),
        });
      }

      if (draft.nextSchedule) {
        await updateOwnerSchedule(
          ownedMess.id,
          draft.nextSchedule,
          ownedMess.isOpenNow
        );
      }

      await postOwnerN8nSyncEvent({
        messId: ownedMess.id,
        messName: ownedMess.name,
        action: draft.syncActionLabel,
      });

      setOwnerMessages((prev) =>
        prev.map((m) =>
          m.id === msgId && m.draft
            ? { ...m, draft: { ...m.draft, status: 'applied' } }
            : m
        )
      );
    } finally {
      setApplyingDraftId(null);
    }
  };

  const handleDiscardDraft = (msgId: string) => {
    setOwnerMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.draft
          ? { ...m, draft: { ...m.draft, status: 'discarded' } }
          : m
      )
    );
  };

  const handleAction = (action: ChatAction) => {
    if (action.type === 'owner-login') {
      logout();
      setIsOpen(false);
      return;
    }
    if (action.type === 'open-saved') {
      navigateTo('saved');
      setIsOpen(false);
      return;
    }
    if (action.type === 'open-mess' && action.messId) {
      navigateTo('mess-detail', action.messId);
      setIsOpen(false);
      return;
    }
    if (action.type === 'directions' && action.messId) {
      openDirections(action.messId);
      return;
    }
    if (action.type === 'add-cart' && action.messId) {
      addToCart(action.messId, 'lunch');
      setBuyerMessages((prev) => [
        ...prev,
        {
          id: `bot-added-${Date.now()}`,
          sender: 'bot',
          text: 'Added to your Saved Cart! Tap below to view your cart.',
          time: nowTime(),
          actions: [{ type: 'open-saved', label: 'Go to Saved Cart' }],
        },
      ]);
    }
  };

  const bottomOffsetClass =
    currentPage === 'mess-detail'
      ? 'bottom-36 md:bottom-20'
      : 'bottom-20 md:bottom-5';

  const headerTitle = isOwnerMode
    ? ownedMess
      ? `Owner Copilot • ${ownedMess.name}`
      : 'Owner Copilot'
    : 'Khanaval Assistant';

  const headerSubtitle = isOwnerMode
    ? 'Online • Manage menu, prices & hours'
    : `Online • ≤ ${radiusKm} km guide`;

  return (
    <div className={`fixed right-3 sm:right-5 z-40 ${bottomOffsetClass}`}>
      {/* Chat Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-label={headerTitle}
          className="mb-3 w-[calc(100vw-24px)] sm:w-[390px] max-h-[520px] glass-surface-strong rounded-[24px] shadow-glass-lg flex flex-col overflow-hidden border border-white/75"
        >
          {/* Chat Header */}
          <div className="px-4 py-3 bg-[#FAF6F0]/90 border-b border-[#1F1C19]/8 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-sm ${
                  isOwnerMode ? 'bg-[#5C7363]' : 'bg-[#C85A32]'
                }`}
              >
                {isOwnerMode ? (
                  <ChefHat className="h-4 w-4" />
                ) : (
                  <Bot className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold text-[#1F1C19] leading-tight truncate">
                  {headerTitle}
                </h3>
                <p className="text-[11px] text-[#5C7363] font-medium flex items-center gap-1 truncate">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#5C7363] shrink-0" />
                  <span className="truncate">{headerSubtitle}</span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close chat assistant"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 hover:bg-white text-[#1F1C19] border border-[#1F1C19]/10"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages Feed */}
          <div
            ref={scrollRef}
            className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#FAF6F0]/55"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                    msg.sender === 'user'
                      ? 'bg-[#C85A32] text-white rounded-br-sm'
                      : 'bg-white text-[#1F1C19] border border-[#1F1C19]/6 rounded-bl-sm'
                  }`}
                >
                  <p className="whitespace-pre-line">
                    {renderFormattedMessageText(msg.text)}
                  </p>

                  {/* Owner Staged Draft Preview Card */}
                  {msg.draft && (
                    <div className="mt-2.5 rounded-2xl bg-[#FAF6F0] border border-[#1F1C19]/10 p-3 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[11px] text-[#1F1C19] truncate">
                          {msg.draft.title}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            msg.draft.status === 'applied'
                              ? 'bg-[#EAF0EC] text-[#5C7363]'
                              : msg.draft.status === 'discarded'
                              ? 'bg-[#1F1C19]/10 text-[#6B635B]'
                              : 'bg-[#F9ECE7] text-[#C85A32]'
                          }`}
                        >
                          {msg.draft.status === 'applied'
                            ? '✓ Applied & Synced'
                            : msg.draft.status === 'discarded'
                            ? 'Discarded'
                            : 'Staged Draft'}
                        </span>
                      </div>

                      {msg.draft.scheduleSummary && (
                        <div className="rounded-xl bg-white border border-[#1F1C19]/8 px-2.5 py-2 flex items-center gap-2 text-[11px] font-semibold text-[#1F1C19]">
                          <CalendarClock className="h-3.5 w-3.5 text-[#C85A32] shrink-0" />
                          <span>{msg.draft.scheduleSummary}</span>
                        </div>
                      )}

                      {msg.draft.previewItems.length > 0 && (
                        <div className="space-y-1.5 max-h-40 overflow-y-auto pr-0.5">
                          {msg.draft.previewItems.map((item, idx) => (
                            <div
                              key={idx}
                              className="rounded-xl bg-white border border-[#1F1C19]/8 p-2 flex items-center gap-2.5"
                            >
                              <img
                                src={item.image}
                                alt={item.name}
                                onError={(e) => {
                                  e.currentTarget.src = LOCAL_THALI_FALLBACK_SVG;
                                }}
                                className="h-11 w-11 rounded-lg object-cover border border-[#1F1C19]/10 shrink-0 bg-[#F5EFE6]"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <DietMark diet={item.diet} size="sm" />
                                  <p className="text-[11px] font-bold text-[#1F1C19] truncate">
                                    {item.name}
                                  </p>
                                  <DishDietPill diet={item.diet} />
                                </div>
                                <div className="mt-0.5 flex items-center justify-between gap-1 text-[10px] text-[#6B635B]">
                                  <span>
                                    {item.dayLabel} • {item.slotLabel}
                                  </span>
                                  <span className="font-bold text-[#1F1C19]">
                                    {typeof item.oldPrice === 'number'
                                      ? `₹${item.oldPrice} → ₹${item.price}`
                                      : `₹${item.price}`}
                                  </span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {msg.draft.status === 'pending' && (
                        <div className="flex items-center gap-2 pt-0.5">
                          <button
                            type="button"
                            disabled={applyingDraftId === msg.draft.id}
                            onClick={() =>
                              handleApplyDraft(msg.id, msg.draft!)
                            }
                            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full bg-[#C85A32] hover:bg-[#B04B27] disabled:opacity-60 text-white px-3 py-1.5 text-[11px] font-semibold shadow-sm transition-colors"
                          >
                            {applyingDraftId === msg.draft.id ? (
                              <>
                                <Loader2 className="h-3 w-3 animate-spin" />
                                <span>Applying...</span>
                              </>
                            ) : (
                              <>
                                <Check className="h-3 w-3" />
                                <span>Apply Changes</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDiscardDraft(msg.id)}
                            className="rounded-full bg-[#F5EFE6] hover:bg-[#EDE4D7] text-[#6B635B] px-3 py-1.5 text-[11px] font-semibold transition-colors"
                          >
                            Discard
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {msg.actions && msg.actions.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {msg.actions.map((act, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleAction(act)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#F5EFE6] hover:bg-[#C85A32] text-[#1F1C19] hover:text-white px-2.5 py-1 text-[11px] font-semibold transition-colors"
                        >
                          {act.type === 'add-cart' && (
                            <Plus className="h-3 w-3" />
                          )}
                          {act.type === 'directions' && (
                            <Navigation className="h-3 w-3" />
                          )}
                          <span>{act.label}</span>
                          {(act.type === 'open-mess' ||
                            act.type === 'owner-login') && (
                            <ArrowRight className="h-3 w-3" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <span className="mt-1 px-1 text-[10px] text-[#6B635B]">
                  {msg.time}
                </span>
              </div>
            ))}
            {isSendingChat && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm bg-white border border-[#1F1C19]/6 px-3.5 py-2 text-xs text-[#6B635B] shadow-sm inline-flex items-center gap-2">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#C85A32]" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}
          </div>

          {/* Role-Aware Quick Chips */}
          <div className="px-3 py-2 bg-white/70 border-t border-[#1F1C19]/5 flex items-center gap-1.5 overflow-x-auto">
            {isOwnerMode
              ? OWNER_QUICK_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      setInput(chip.template);
                      inputRef.current?.focus();
                    }}
                    className="shrink-0 rounded-full bg-[#F5EFE6] hover:bg-[#C85A32] text-[#1F1C19] hover:text-white px-2.5 py-1 text-[11px] font-semibold transition-colors"
                  >
                    {chip.label}
                  </button>
                ))
              : BUYER_QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => sendMessageText(prompt)}
                    className="shrink-0 rounded-full bg-[#F5EFE6] hover:bg-[#EDE4D7] px-2.5 py-1 text-[11px] font-semibold text-[#1F1C19] transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
          </div>

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessageText(input);
            }}
            className="p-2.5 bg-white/90 border-t border-[#1F1C19]/8 flex items-center gap-2"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                isOwnerMode
                  ? 'e.g. Add Aloo Matar ₹35 veg for Thu dinner...'
                  : 'Ask about mess, dish, or price...'
              }
              className="flex-1 rounded-full bg-[#FAF6F0] border border-[#1F1C19]/10 px-3.5 py-2 text-xs text-[#1F1C19] placeholder:text-[#6B635B]/75"
            />
            <button
              type="submit"
              disabled={isSendingChat}
              aria-label="Send message"
              className={`flex h-8 w-8 items-center justify-center rounded-full text-white shrink-0 transition-colors disabled:opacity-60 ${
                isOwnerMode
                  ? 'bg-[#5C7363] hover:bg-[#4b6052]'
                  : 'bg-[#C85A32] hover:bg-[#B04B27]'
              }`}
            >
              {isSendingChat ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Send className="h-3.5 w-3.5" />
              )}
            </button>
          </form>
        </div>
      )}

      {/* Floating Trigger */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setIsOpen((o) => !o)}
          aria-label={
            isOwnerMode
              ? 'Toggle Owner Copilot'
              : 'Toggle Khanaval chat bot'
          }
          title={headerTitle}
          className={`flex h-12 w-12 items-center justify-center rounded-full text-white shadow-glass-lg transition-all hover:scale-105 ${
            isOwnerMode
              ? 'bg-[#5C7363] hover:bg-[#4b6052]'
              : 'bg-[#C85A32] hover:bg-[#B04B27]'
          }`}
        >
          {isOpen ? (
            <X className="h-5 w-5" />
          ) : isOwnerMode ? (
            <ChefHat className="h-5 w-5" />
          ) : (
            <Bot className="h-5 w-5" />
          )}
        </button>
      </div>
    </div>
  );
};
