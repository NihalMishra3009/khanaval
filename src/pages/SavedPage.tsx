import React from 'react';
import {
  ArrowRight,
  Compass,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { CurvedTabs } from '../components/CurvedTabs';
import { useApp } from '../context/AppContext';
import { formatDistance } from '../services/location';
import { buildWhatsAppUrl, recordWhatsAppSession } from '../services/maps';
import { MealSlot } from '../types/mess';

export const SavedPage: React.FC = () => {
  const {
    allAdaptedMesses,
    cartItems,
    removeFromCart,
    updateCartQuantity,
    updateCartMealSlot,
    clearCart,
    navigateTo,
  } = useApp();

  const resolvedCart = cartItems
    .map((item) => {
      const mess = allAdaptedMesses.find((m) => m.id === item.messId);
      if (!mess) return null;
      return { ...item, mess };
    })
    .filter((entry): entry is NonNullable<typeof entry> => entry !== null);

  const totalMeals = resolvedCart.reduce((sum, i) => sum + i.quantity, 0);
  const totalAmount = resolvedCart.reduce(
    (sum, i) => sum + i.mess.pricePerMeal * i.quantity,
    0
  );

  return (
    <main className="w-full max-w-none px-4 sm:px-6 lg:px-8 xl:px-10 pt-5 pb-28 md:pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F5EFE6] px-3 py-1 text-xs font-semibold text-[#C85A32]">
            <ShoppingBag className="h-3.5 w-3.5" />
            Meal Cart &amp; Saved Messes
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#1F1C19] mt-2">
            Saved Cart
          </h1>
          <p className="text-sm text-[#6B635B] mt-0.5">
            Add messes to your cart, pick Lunch or Dinner, adjust meals, or
            remove anytime.
          </p>
        </div>

        {resolvedCart.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="self-start sm:self-auto inline-flex items-center gap-1.5 rounded-full bg-[#F9ECE7] hover:bg-[#C85A32] text-[#C85A32] hover:text-white px-4 py-2 text-xs font-semibold transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Cart</span>
          </button>
        )}
      </div>

      {resolvedCart.length === 0 ? (
        <div className="editorial-card p-10 text-center max-w-lg mx-auto">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F5EFE6] text-[#C85A32]">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#1F1C19]">
            Your meal cart is empty
          </h2>
          <p className="text-sm text-[#6B635B] mt-1.5">
            Tap <strong>+ Add</strong> on any mess card to add it to your cart
            for quick Lunch or Dinner ordering.
          </p>
          <button
            type="button"
            onClick={() => navigateTo('explore')}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#C85A32] hover:bg-[#B04B27] text-white px-6 py-2.5 text-sm font-semibold transition-colors"
          >
            <Compass className="h-4 w-4" />
            <span>Browse Nearby Messes</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Cart Items */}
          <div className="lg:col-span-8 space-y-3.5">
            {resolvedCart.map(({ mess, quantity, mealSlot }) => {
              const subtotal = mess.pricePerMeal * quantity;
              const waUrl = buildWhatsAppUrl(
                mess.whatsappNumber,
                mess.name,
                mealSlot === 'lunch' ? 'Lunch' : 'Dinner',
                `${quantity}x thali (₹${subtotal})`
              );

              return (
                <div
                  key={mess.id}
                  className="editorial-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <img
                      src={mess.photos[0]}
                      alt={mess.name}
                      onClick={() => navigateTo('mess-detail', mess.id)}
                      className="h-20 w-20 rounded-2xl object-cover shrink-0 bg-[#F5EFE6] cursor-pointer"
                    />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => navigateTo('mess-detail', mess.id)}
                        className="font-display text-lg font-bold text-[#1F1C19] hover:text-[#C85A32] text-left truncate block max-w-full"
                      >
                        {mess.name}
                      </button>
                      <p className="text-xs text-[#6B635B] flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3 w-3 text-[#C85A32]" />
                        {mess.area} • {formatDistance(mess.distanceKm)}
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <CurvedTabs<MealSlot>
                          size="sm"
                          value={mealSlot}
                          onChange={(slot) => updateCartMealSlot(mess.id, slot)}
                          options={[
                            { value: 'lunch', label: 'Lunch' },
                            { value: 'dinner', label: 'Dinner' },
                          ]}
                        />
                        <span className="text-xs font-semibold text-[#6B635B]">
                          ₹{mess.pricePerMeal} each
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Quantity Stepper + Subtotal + Remove */}
                  <div className="flex flex-wrap sm:flex-col items-center sm:items-end justify-between gap-2.5 shrink-0">
                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center rounded-full bg-[#FAF6F0] border border-[#1F1C19]/10 p-0.5">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          onClick={() =>
                            updateCartQuantity(mess.id, quantity - 1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white text-[#1F1C19]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-7 text-center text-xs font-bold text-[#1F1C19]">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          onClick={() =>
                            updateCartQuantity(mess.id, quantity + 1)
                          }
                          className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-white text-[#1F1C19]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <span className="text-base font-bold text-[#1F1C19] min-w-[54px] text-right">
                        ₹{subtotal}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          recordWhatsAppSession({
                            messId: mess.id,
                            messName: mess.name,
                            phone: mess.whatsappNumber,
                            mealSlot,
                            message: `${quantity}x ${mealSlot} thali (₹${subtotal})`,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-[#1F9D55] hover:bg-[#188346] text-white px-3 py-1 text-[11px] font-semibold"
                      >
                        <MessageCircle className="h-3 w-3" />
                        <span>Order</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => removeFromCart(mess.id)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#F9ECE7] hover:bg-[#C85A32] text-[#C85A32] hover:text-white px-3 py-1 text-[11px] font-semibold transition-colors"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>Remove</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cart Summary Card */}
          <aside className="lg:col-span-4 editorial-card p-5 space-y-4 lg:sticky lg:top-20">
            <h2 className="font-display text-xl font-bold text-[#1F1C19]">
              Cart Summary
            </h2>

            <div className="space-y-2 text-sm border-b border-[#1F1C19]/8 pb-3">
              <div className="flex items-center justify-between text-[#6B635B]">
                <span>Selected Messes</span>
                <strong className="text-[#1F1C19]">{resolvedCart.length}</strong>
              </div>
              <div className="flex items-center justify-between text-[#6B635B]">
                <span>Total Meals</span>
                <strong className="text-[#1F1C19]">{totalMeals}</strong>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#1F1C19]">
                Estimated Total
              </span>
              <span className="text-2xl font-bold text-[#C85A32]">
                ₹{totalAmount}
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigateTo('explore')}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-full bg-[#F5EFE6] hover:bg-[#EDE4D7] text-[#1F1C19] px-5 py-2.5 text-xs font-semibold transition-colors"
            >
              <span>Add more messes</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </aside>
        </div>
      )}
    </main>
  );
};
