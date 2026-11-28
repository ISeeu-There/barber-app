import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Heart,
  MapPin,
  Plus,
  Scissors,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { ProductOption } from '../../types/index.ts';
import { resolveHaircutImage } from '../../utils/haircutVisuals.ts';
import { SelectDayPicker } from '../common/SelectDayPicker.tsx';

export const HaircutDetailsScreen: React.FC = () => {
  const {
    user,
    setScreen,
    selectedShop,
    selectedBarber,
    selectedService,
    selectedDay,
    availabilityMap,
    selectedProductIds,
    toggleSelectedProduct,
    favoriteServiceIds,
    toggleFavoriteService,
    bookCurrentAppointment,
    isBooking,
    setNotificationToast,
  } = useApp();

  const [showDayEditor, setShowDayEditor] = useState(false);
  const [showConfirmAlert, setShowConfirmAlert] = useState(false);

  if (!selectedService || !selectedBarber) {
    return (
      <div className="min-h-full p-6 flex flex-col items-center justify-center bg-white text-slate-900 text-center space-y-3">
        <Scissors className="w-8 h-8 text-slate-300" />
        <h2 className="text-base font-extrabold text-slate-900">No Haircut Selected</h2>
        <p className="text-xs text-slate-500">Pick a haircut card from the home screen first.</p>
        <button
          type="button"
          onClick={() => setScreen('home')}
          className="px-4 py-2.5 rounded-xl bg-slate-950 text-white text-xs font-bold cursor-pointer"
        >
          Back to Haircuts
        </button>
      </div>
    );
  }

  const isFavorite = favoriteServiceIds.includes(selectedService.id);
  const heroImage = resolveHaircutImage(selectedService);

  // Products specifically configured by the barber for THIS haircut (e.g., Protein, Keratin)
  const configuredProductIds = selectedService.productIds || [];
  const haircutProducts = (selectedBarber.products || []).filter((p) =>
    configuredProductIds.includes(p.id)
  );
  const selectedProducts = haircutProducts.filter((p) => selectedProductIds.includes(p.id));
  const supplementsTotal = selectedProducts.reduce((sum, p) => sum + p.price, 0);
  const totalPrice = selectedService.price + supplementsTotal;

  const dayAvailability = availabilityMap[selectedDay.dateKey];
  const isDayUnavailable = dayAvailability ? !dayAvailability.isAvailable : false;
  const isBarberUnavailableOnDay = Boolean(
    dayAvailability?.availableBarberIds &&
      !dayAvailability.availableBarberIds.includes(selectedBarber.id)
  );

  const canProceedToConfirm = !isBooking && !isDayUnavailable && !isBarberUnavailableOnDay;

  const handleOpenConfirmAlert = () => {
    if (!user) {
      setNotificationToast('Please sign in first to confirm your appointment.');
      setScreen('auth');
      return;
    }
    if (!canProceedToConfirm) return;
    setShowConfirmAlert(true);
  };

  const handleConfirmBooking = async () => {
    setShowConfirmAlert(false);
    await bookCurrentAppointment();
  };

  return (
    <div className="min-h-full bg-white text-slate-900 flex flex-col justify-between select-none">
      {/* Top App Bar */}
      <div className="sticky top-0 z-30 h-14 px-4 bg-white/90 backdrop-blur-md border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
        <button
          type="button"
          onClick={() => setScreen('home')}
          className="min-h-[44px] min-w-[44px] -ml-1.5 rounded-full flex items-center justify-center text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label="Back to haircuts"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <h1 className="text-sm font-extrabold text-slate-950 truncate">Haircut Details</h1>

        <button
          type="button"
          onClick={() => toggleFavoriteService(selectedService.id)}
          className="min-h-[44px] min-w-[44px] -mr-1.5 rounded-full flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
        >
          <Heart
            className={`w-5 h-5 transition-colors ${
              isFavorite ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
            }`}
          />
        </button>
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 px-5 pt-4 pb-6 space-y-5">
        {/* Hero Image Showcase */}
        <div className="relative rounded-3xl overflow-hidden bg-slate-900 aspect-[16/10] shadow-md">
          <img
            src={heroImage}
            alt={selectedService.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent" />

          <div className="absolute bottom-0 left-0 right-0 p-4 text-white flex items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-amber-300 font-bold tabular-nums mb-1">
                <span className="inline-flex items-center gap-1">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  <span>{(selectedService.rating ?? 4.8).toFixed(1)}</span>
                </span>
                <span className="text-white/50" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-200 font-medium">
                  {selectedService.reviewsCount ?? 24} reviews
                </span>
                <span className="text-white/50" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 text-slate-200 font-medium">
                  <Clock className="w-3 h-3" />
                  {selectedService.durationMinutes} min
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white leading-tight truncate">
                {selectedService.name}
              </h2>
            </div>

            <div className="text-right shrink-0">
              <span className="text-[10px] uppercase tracking-wider text-slate-300 font-bold block">
                Base Cut
              </span>
              <span className="text-xl font-black text-amber-400 tabular-nums">
                ${selectedService.price}
              </span>
            </div>
          </div>
        </div>

        {/* Haircut Description & Details */}
        <section className="space-y-2.5">
          {selectedService.description && (
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed font-medium">
              {selectedService.description}
            </p>
          )}

          <div className="rounded-2xl bg-slate-50 border border-slate-100 p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Service Details &amp; What&apos;s Included</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {selectedService.details ||
                'Includes consultation, tailored clipper & scissor work, clean neck finish, and styling.'}
            </p>
          </div>
        </section>

        {/* Selected Appointment Day + Barber Shop Summary */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
              Selected Appointment Day
            </h3>
            <button
              type="button"
              onClick={() => setShowDayEditor((prev) => !prev)}
              className="text-xs font-bold text-slate-900 underline underline-offset-2 hover:text-amber-600 cursor-pointer whitespace-nowrap"
            >
              {showDayEditor ? 'Hide calendar' : 'Change day'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-slate-950 text-amber-400 flex flex-col items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-black text-slate-950 truncate">
                  {selectedDay.fullDate}
                </div>
                <div className="text-[11px] font-medium text-slate-500 flex items-center gap-1.5 truncate mt-0.5">
                  <Store className="w-3 h-3 text-slate-400 shrink-0" />
                  <span className="truncate">
                    {selectedShop
                      ? `${selectedShop.name} · ${selectedShop.baladia}, ${selectedShop.wilayaName}`
                      : `Chair ${selectedBarber.chairNumber}`}
                  </span>
                </div>
              </div>
            </div>

            {dayAvailability && (
              <div className="text-right shrink-0 text-[11px] font-bold tabular-nums">
                {dayAvailability.isAvailable && !isBarberUnavailableOnDay ? (
                  <span className="text-emerald-700 flex items-center gap-1">
                    <Users className="w-3.5 h-3.5" />
                    {dayAvailability.remainingSpots} spots left
                  </span>
                ) : (
                  <span className="text-red-600">
                    {isBarberUnavailableOnDay ? `${selectedBarber.name} off` : 'Unavailable'}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Barber info line */}
          <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <img
                src={selectedBarber.avatar}
                alt={selectedBarber.name}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover border border-slate-200 shrink-0"
              />
              <span className="font-bold text-slate-900 truncate">
                {selectedBarber.name} · {selectedBarber.role}
              </span>
            </div>
            <span className="text-[11px] font-semibold text-slate-500 shrink-0 tabular-nums">
              Chair {selectedBarber.chairNumber}
            </span>
          </div>

          <AnimatePresence>
            {showDayEditor && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="pt-2 border-t border-slate-100 overflow-hidden"
              >
                <SelectDayPicker />
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Barber-Configured Product Supplements for this Haircut (e.g. Protein, Keratin) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 tracking-tight">
                Optional Care &amp; Products
              </h3>
              <p className="text-[11px] text-slate-500">
                Configured by {selectedBarber.name} for {selectedService.name}
              </p>
            </div>
            {selectedProducts.length > 0 && (
              <span className="text-xs font-extrabold text-emerald-700 tabular-nums shrink-0">
                {selectedProducts.length} selected (+${supplementsTotal})
              </span>
            )}
          </div>

          {haircutProducts.length > 0 ? (
            <div className="space-y-2.5">
              {haircutProducts.map((prod: ProductOption) => {
                const isAdded = selectedProductIds.includes(prod.id);
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => toggleSelectedProduct(prod.id)}
                    className={`w-full min-h-[60px] text-left p-3 rounded-2xl border transition-all flex items-center justify-between gap-3 cursor-pointer ${
                      isAdded
                        ? 'bg-slate-950 border-slate-950 text-white shadow-md shadow-slate-950/10'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-900'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {prod.imageUrl ? (
                        <img
                          src={prod.imageUrl}
                          alt={prod.name}
                          referrerPolicy="no-referrer"
                          className="w-12 h-12 rounded-xl object-cover shrink-0 border border-slate-200/40 bg-slate-100"
                        />
                      ) : (
                        <div
                          className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                            isAdded
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          <ShoppingBag className="w-5 h-5" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs sm:text-sm font-bold truncate">{prod.name}</div>
                        {prod.description && (
                          <p
                            className={`text-[11px] mt-0.5 line-clamp-2 leading-snug ${
                              isAdded ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {prod.description}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <span
                        className={`text-xs sm:text-sm font-black tabular-nums ${
                          isAdded ? 'text-amber-400' : 'text-slate-900'
                        }`}
                      >
                        +${prod.price}
                      </span>
                      <span
                        className={`w-7 h-7 rounded-xl flex items-center justify-center transition-colors ${
                          isAdded
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isAdded ? (
                          <Check className="w-4 h-4 stroke-[3]" />
                        ) : (
                          <Plus className="w-4 h-4" />
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500 font-medium">
              No extra treatments or products configured for this haircut.
            </div>
          )}
        </section>
      </div>

      {/* Bottom Sticky Booking Bar */}
      <div className="sticky bottom-0 z-20 px-5 pt-3 pb-4 bg-gradient-to-t from-white via-white to-white/90 border-t border-slate-100 space-y-2">
        <div className="flex items-center justify-between text-xs text-slate-600 font-semibold tabular-nums">
          <span>
            {selectedService.name} (${selectedService.price})
            {selectedProducts.length > 0 && ` + ${selectedProducts.length} add-on ($${supplementsTotal})`}
          </span>
          <span className="text-base font-black text-slate-950">${totalPrice}</span>
        </div>

        <button
          type="button"
          disabled={!canProceedToConfirm}
          onClick={handleOpenConfirmAlert}
          className="w-full min-h-[48px] py-3.5 px-6 bg-slate-950 hover:bg-slate-900 disabled:bg-slate-300 disabled:cursor-not-allowed active:scale-[0.98] text-white font-bold text-sm rounded-2xl shadow-xl shadow-slate-900/10 transition-all flex items-center justify-center cursor-pointer"
        >
          {isBooking
            ? 'Booking your queue ticket...'
            : isDayUnavailable
            ? 'Selected Day Full or Closed — Change Day Above'
            : isBarberUnavailableOnDay
            ? `${selectedBarber.name} Unavailable on This Day — Change Day`
            : `Book Appointment · $${totalPrice}`}
        </button>
      </div>

      {/* Confirmation Alert Modal */}
      {showConfirmAlert && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-booking-title"
        >
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
              <div>
                <h3 id="confirm-booking-title" className="text-base font-black text-slate-950">
                  Confirm Appointment?
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Your booking confirms immediately and issues your live queue ticket.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmAlert(false)}
                className="min-h-[36px] min-w-[36px] rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
                aria-label="Close confirmation alert"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-medium">Haircut</span>
                <span className="font-bold text-slate-950 text-right">
                  {selectedService.name} (${selectedService.price})
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-medium">Barber</span>
                <span className="font-bold text-slate-950 text-right">
                  {selectedBarber.name} · Chair {selectedBarber.chairNumber}
                </span>
              </div>

              {selectedShop && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 font-medium flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    Barber Shop
                  </span>
                  <span className="font-bold text-slate-950 text-right truncate max-w-[190px]">
                    {selectedShop.name} ({selectedShop.baladia})
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-500 font-medium">Selected Day</span>
                <span className="font-bold text-slate-950 text-right">{selectedDay.fullDate}</span>
              </div>

              {selectedProducts.length > 0 && (
                <div className="pt-2 border-t border-slate-100 space-y-1">
                  <span className="text-[11px] font-bold text-slate-500 block">
                    Selected Supplements
                  </span>
                  {selectedProducts.map((p) => (
                    <div key={p.id} className="flex items-center justify-between text-slate-700">
                      <span className="truncate pr-2">{p.name}</span>
                      <span className="font-bold tabular-nums shrink-0">+${p.price}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between text-sm font-black text-slate-950 tabular-nums">
                <span>Total Price</span>
                <span>${totalPrice}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setShowConfirmAlert(false)}
                className="flex-1 min-h-[44px] py-2.5 px-4 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isBooking}
                onClick={() => void handleConfirmBooking()}
                className="flex-1 min-h-[44px] py-2.5 px-4 rounded-2xl bg-slate-950 hover:bg-slate-900 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                {isBooking ? 'Confirming...' : 'Confirm Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
