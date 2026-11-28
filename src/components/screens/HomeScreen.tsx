import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Star,
  Info,
  Clock,
  Users,
  Check,
  MapPin,
  Store,
  Heart,
  ChevronLeft,
  ChevronRight,
  MoveHorizontal,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { Barber, BarberShop, ServiceOption } from '../../types/index.ts';
import { ALGERIA_WILAYAS, getBaladiasForWilaya } from '../../shared/algeriaLocations.ts';
import { resolveHaircutImage } from '../../utils/haircutVisuals.ts';
import { SelectDayPicker } from '../common/SelectDayPicker.tsx';

export const HomeScreen: React.FC = () => {
  const {
    user,
    setScreen,
    shops,
    filteredShops,
    selectedWilayaCode,
    setSelectedWilayaCode,
    selectedBaladia,
    setSelectedBaladia,
    selectedShop,
    setSelectedShop,
    barbers,
    isLoadingBarbers,
    selectedBarber,
    setSelectedBarber,
    openHaircutDetails,
    favoriteServiceIds,
    toggleFavoriteService,
    selectedDay,
    availabilityMap,
    setInfoBarberModal,
  } = useApp();

  const [haircutFilter, setHaircutFilter] = useState<'all' | 'favorites'>('all');

  const shopsScrollRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef<{
    isDown: boolean;
    startX: number;
    startScrollLeft: number;
    moved: boolean;
  }>({ isDown: false, startX: 0, startScrollLeft: 0, moved: false });
  const suppressShopClickRef = useRef(false);
  const [isDraggingShops, setIsDraggingShops] = useState(false);
  const [shopScrollEdges, setShopScrollEdges] = useState({ canLeft: false, canRight: false });

  const updateShopScrollEdges = useCallback(() => {
    const el = shopsScrollRef.current;
    if (!el) {
      setShopScrollEdges({ canLeft: false, canRight: false });
      return;
    }
    const maxScroll = el.scrollWidth - el.clientWidth;
    setShopScrollEdges({
      canLeft: el.scrollLeft > 4,
      canRight: maxScroll > 4 && el.scrollLeft < maxScroll - 4,
    });
  }, []);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => updateShopScrollEdges());
    window.addEventListener('resize', updateShopScrollEdges);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', updateShopScrollEdges);
    };
  }, [filteredShops, isLoadingBarbers, updateShopScrollEdges]);

  const handleShopsMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = shopsScrollRef.current;
    if (!el) return;

    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      startScrollLeft: el.scrollLeft,
      moved: false,
    };
    suppressShopClickRef.current = false;

    const handleWindowMouseMove = (moveEvent: MouseEvent) => {
      if (!dragStateRef.current.isDown || !shopsScrollRef.current) return;
      const dx = moveEvent.clientX - dragStateRef.current.startX;
      if (Math.abs(dx) > 5) {
        dragStateRef.current.moved = true;
        setIsDraggingShops(true);
      }
      shopsScrollRef.current.scrollLeft = dragStateRef.current.startScrollLeft - dx;
      updateShopScrollEdges();
    };

    const handleWindowMouseUp = () => {
      window.removeEventListener('mousemove', handleWindowMouseMove);
      window.removeEventListener('mouseup', handleWindowMouseUp);

      if (dragStateRef.current.moved) {
        suppressShopClickRef.current = true;
        window.setTimeout(() => {
          suppressShopClickRef.current = false;
        }, 50);
      }
      dragStateRef.current.isDown = false;
      dragStateRef.current.moved = false;
      setIsDraggingShops(false);
    };

    window.addEventListener('mousemove', handleWindowMouseMove);
    window.addEventListener('mouseup', handleWindowMouseUp);
  };

  const scrollShopsBy = (direction: -1 | 1) => {
    const el = shopsScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 225, behavior: 'smooth' });
  };

  const dayAvailability = availabilityMap[selectedDay.dateKey];

  const displayedBarbers: Barber[] = selectedShop
    ? selectedShop.barbers || []
    : shops.length > 0
    ? []
    : barbers;

  const allServices = selectedBarber?.services || [];
  const displayedServices =
    haircutFilter === 'favorites'
      ? allServices.filter((svc) => favoriteServiceIds.includes(svc.id))
      : allServices;
  const favCountInBarber = allServices.filter((svc) =>
    favoriteServiceIds.includes(svc.id)
  ).length;

  const baladiaOptions = selectedWilayaCode ? getBaladiasForWilaya(selectedWilayaCode) : [];
  const hasLocationFilter = Boolean(selectedWilayaCode || selectedBaladia);

  return (
    <div className="min-h-full pb-8 pt-8 px-5 flex flex-col bg-white text-slate-900 select-none">
      {/* Greeting Header */}
      <header className="flex items-center justify-between mt-1 mb-5">
        <div>
          <span className="text-xs font-semibold text-slate-400 tracking-tight block">
            Daily Queue Booking,
          </span>
          <h1 className="text-2xl font-black tracking-tight text-slate-950 mt-0.5">
            {user ? `Hi, ${user.name}` : 'Welcome to Barberly'}
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setScreen(user ? 'profile' : 'auth')}
          className="relative w-11 h-11 rounded-full overflow-hidden border-2 border-slate-200 hover:border-slate-400 transition-all focus:outline-none cursor-pointer flex items-center justify-center bg-slate-950 text-white font-bold shrink-0"
          aria-label="View user profile"
        >
          {user?.avatarImage ? (
            <img
              src={user.avatarImage}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <span className="text-base font-black text-white">
              {user?.avatarInitial || 'B'}
            </span>
          )}
        </button>
      </header>

      {/* Section 0: Algeria Location Filter (69 Wilayas + Baladia) & Barber Shop */}
      <section className="mb-5">
        <div className="flex items-center justify-between mb-2.5 gap-2">
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-1.5 min-w-0">
            <MapPin className="w-4 h-4 text-amber-500 shrink-0" />
            <span className="truncate">Find a Barber Shop</span>
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            {hasLocationFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedWilayaCode('');
                  setSelectedBaladia('');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-3 h-3" />
                <span>Clear</span>
              </button>
            )}
            {filteredShops.length > 1 && (
              <div className="flex items-center gap-1">
                <span className="text-[10px] font-bold text-slate-400 hidden sm:inline-flex items-center gap-1 mr-1">
                  <MoveHorizontal className="w-3 h-3" />
                  <span>Drag</span>
                </span>
                <button
                  type="button"
                  onClick={() => scrollShopsBy(-1)}
                  disabled={!shopScrollEdges.canLeft}
                  aria-label="Scroll barber shops left"
                  className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollShopsBy(1)}
                  disabled={!shopScrollEdges.canRight}
                  aria-label="Scroll barber shops right"
                  className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-35 disabled:cursor-not-allowed flex items-center justify-center text-slate-700 transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Wilaya (01-69) & Baladia Filter Controls */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div>
            <label
              htmlFor="client-wilaya-filter"
              className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1"
            >
              Wilaya (69)
            </label>
            <select
              id="client-wilaya-filter"
              value={selectedWilayaCode}
              onChange={(e) => setSelectedWilayaCode(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900 cursor-pointer"
            >
              <option value="">All 69 Wilayas</option>
              {ALGERIA_WILAYAS.map((w) => (
                <option key={w.code} value={w.code}>
                  {w.code} — {w.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="client-baladia-filter"
              className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1"
            >
              Baladia
            </label>
            <select
              id="client-baladia-filter"
              value={selectedBaladia}
              disabled={!selectedWilayaCode}
              onChange={(e) => setSelectedBaladia(e.target.value)}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:outline-none focus:border-slate-900 disabled:opacity-50 cursor-pointer"
            >
              <option value="">
                {selectedWilayaCode ? 'All Baladias' : 'Pick Wilaya first'}
              </option>
              {baladiaOptions.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Filtered Barber Shops List (Supports touch swipe, mouse drag, and step arrows) */}
        {isLoadingBarbers && shops.length === 0 ? (
          <div className="h-20 rounded-2xl bg-slate-100 animate-pulse border border-slate-100" />
        ) : filteredShops.length > 0 ? (
          <div className="relative">
            {shopScrollEdges.canLeft && (
              <div className="absolute left-0 top-0 bottom-1 w-4 bg-gradient-to-r from-white to-transparent pointer-events-none z-10" />
            )}
            {shopScrollEdges.canRight && (
              <div className="absolute right-0 top-0 bottom-1 w-6 bg-gradient-to-l from-white to-transparent pointer-events-none z-10" />
            )}
            <div
              ref={shopsScrollRef}
              onScroll={updateShopScrollEdges}
              onMouseDown={handleShopsMouseDown}
              onClickCapture={(e) => {
                if (suppressShopClickRef.current) {
                  e.preventDefault();
                  e.stopPropagation();
                  suppressShopClickRef.current = false;
                }
              }}
              className={`flex gap-2.5 overflow-x-auto pb-1 no-scrollbar select-none ${
                isDraggingShops ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              {filteredShops.map((shop: BarberShop) => {
                const isSelected = selectedShop?.id === shop.id;
                return (
                  <button
                    key={shop.id}
                    type="button"
                    draggable={false}
                    onClick={() => setSelectedShop(shop)}
                    className={`min-w-[215px] max-w-[240px] shrink-0 text-left p-3 rounded-2xl border transition-all ${
                      isDraggingShops ? 'cursor-grabbing' : 'cursor-pointer'
                    } ${
                      isSelected
                        ? 'bg-slate-950 border-slate-950 text-white shadow-md shadow-slate-950/15'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-900'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                            isSelected
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          <Store className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-xs font-extrabold truncate">{shop.name}</h3>
                          <p
                            className={`text-[10px] font-semibold truncate ${
                              isSelected ? 'text-slate-300' : 'text-slate-500'
                            }`}
                          >
                            {shop.wilayaCode} {shop.wilayaName} · {shop.baladia}
                          </p>
                        </div>
                      </div>
                      {isSelected && (
                        <span className="w-4 h-4 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[10px] font-bold">
                      <span className={isSelected ? 'text-amber-300' : 'text-slate-500'}>
                        {shop.barberCount} {shop.barberCount === 1 ? 'barber' : 'barbers'}
                      </span>
                      {shop.description && (
                        <span className="truncate max-w-[125px] text-slate-400">
                          {shop.description}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-slate-50 border border-dashed border-slate-200 text-center">
            <p className="text-xs font-bold text-slate-600">
              No Barber Shops found in this location.
            </p>
            {hasLocationFilter && (
              <button
                type="button"
                onClick={() => {
                  setSelectedWilayaCode('');
                  setSelectedBaladia('');
                }}
                className="mt-2 px-3 py-1.5 rounded-xl bg-slate-950 text-white text-[11px] font-bold cursor-pointer"
              >
                Show All Barber Shops
              </button>
            )}
          </div>
        )}
      </section>

      {/* Section 1: Select A Day (Shop-Driven Daily Capacity Mode) */}
      <SelectDayPicker />

      {/* Shop Daily Capacity Status Banner */}
      {dayAvailability && (
        <div className="mb-5 bg-slate-50 border border-slate-100 rounded-2xl px-3.5 py-2.5 flex items-center justify-between text-xs gap-2">
          <div className="flex items-center gap-2 text-slate-600 font-semibold min-w-0">
            <Users className="w-4 h-4 text-slate-400 shrink-0" />
            <span className="truncate">
              {dayAvailability.isOffDay
                ? `${selectedShop?.name || selectedBarber?.name || 'Barber Shop'} is closed on ${dayAvailability.dayOfWeek}`
                : dayAvailability.isFull
                ? `${selectedShop?.name || 'Barber Shop'} capacity is full`
                : `${dayAvailability.bookedCount}/${dayAvailability.maxCapacity} spots booked`}
            </span>
          </div>
          <span
            className={`font-extrabold text-[11px] px-2 py-0.5 rounded-full shrink-0 tabular-nums ${
              dayAvailability.isAvailable
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-red-100 text-red-700'
            }`}
          >
            {dayAvailability.isAvailable
              ? `${dayAvailability.remainingSpots} left`
              : dayAvailability.isOffDay
              ? 'Closed'
              : 'Full'}
          </span>
        </div>
      )}

      {/* Section 2: Choose Your Barber (Inside Selected Barber Shop) */}
      <section className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight truncate">
            {selectedShop ? `Barbers · ${selectedShop.name}` : 'Choose your barber'}
          </h2>
          <span className="text-[11px] font-medium text-slate-400 shrink-0">
            Tap to view haircuts
          </span>
        </div>

        {isLoadingBarbers && displayedBarbers.length === 0 ? (
          <div className="grid grid-cols-3 gap-2.5">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-32 rounded-2xl bg-slate-100 animate-pulse border border-slate-100"
              />
            ))}
          </div>
        ) : displayedBarbers.length === 0 ? (
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-center text-xs font-semibold text-slate-500">
            {selectedShop
              ? `${selectedShop.name} does not have barbers assigned yet.`
              : 'Select a Barber Shop above to view its barbers.'}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2.5">
            {displayedBarbers.map((barber: Barber) => {
              const isSelected = selectedBarber?.id === barber.id;
              const isBarberAvailableOnDay =
                !dayAvailability?.availableBarberIds ||
                dayAvailability.availableBarberIds.includes(barber.id);
              return (
                <div
                  key={barber.id}
                  onClick={() => setSelectedBarber(barber)}
                  className={`relative flex flex-col items-center text-center p-3 rounded-2xl cursor-pointer transition-all duration-200 ${
                    isSelected
                      ? 'border-2 border-slate-950 bg-white shadow-sm ring-1 ring-slate-950/10'
                      : 'border border-slate-100 bg-white hover:border-slate-200 shadow-[0_2px_8px_rgba(0,0,0,0.03)]'
                  } ${!isBarberAvailableOnDay ? 'opacity-70' : ''}`}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setInfoBarberModal(barber);
                    }}
                    className="absolute top-2 right-2 text-slate-400 hover:text-slate-800 transition-colors p-1 cursor-pointer"
                    aria-label={`View info for ${barber.name}`}
                  >
                    <Info className="w-3.5 h-3.5" />
                  </button>

                  <div className="w-13 h-13 rounded-full overflow-hidden my-1 border border-slate-100 bg-slate-100 shadow-inner">
                    <img
                      src={barber.avatar}
                      alt={barber.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <h3 className="text-xs font-bold text-slate-900 mt-1 truncate w-full">
                    {barber.name}
                  </h3>
                  <p className="text-[10px] font-medium text-slate-400 mt-0.5 truncate w-full">
                    {barber.role}
                  </p>

                  <div className="flex items-center gap-1 mt-1 text-[11px] font-bold text-slate-800 tabular-nums">
                    <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                    <span>{barber.rating}</span>
                  </div>

                  {dayAvailability && (
                    <span
                      className={`mt-1 text-[10px] font-bold whitespace-nowrap ${
                        isBarberAvailableOnDay ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {isBarberAvailableOnDay ? 'Available' : 'Off / Full'}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Section 3: Haircut Cards (With Image, Favorite Toggle, Rating & Redirect to Details Page) */}
      <section className="mb-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-slate-900 tracking-tight truncate">
              Choose a haircut
            </h2>
            <p className="text-[11px] font-medium text-slate-400 truncate">
              {selectedBarber
                ? `Tap any card from ${selectedBarber.name} to view details & book`
                : 'Select a barber to browse haircuts'}
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setHaircutFilter('all')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                haircutFilter === 'all'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              All ({allServices.length})
            </button>
            <button
              type="button"
              onClick={() => setHaircutFilter('favorites')}
              className={`px-2.5 py-1 text-[11px] font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap inline-flex items-center gap-1 ${
                haircutFilter === 'favorites'
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <Heart
                className={`w-3 h-3 ${
                  haircutFilter === 'favorites' ? 'fill-rose-500 text-rose-500' : ''
                }`}
              />
              <span>Saved ({favCountInBarber})</span>
            </button>
          </div>
        </div>

        {displayedServices.length === 0 ? (
          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-100 text-center space-y-2">
            <p className="text-xs font-semibold text-slate-500">
              {haircutFilter === 'favorites'
                ? 'No saved favorite haircuts yet for this barber.'
                : selectedBarber
                ? `${selectedBarber.name} has not published haircuts yet.`
                : 'Pick a barber to view available haircuts.'}
            </p>
            {haircutFilter === 'favorites' && (
              <button
                type="button"
                onClick={() => setHaircutFilter('all')}
                className="px-3 py-1.5 rounded-xl bg-slate-950 text-white text-[11px] font-bold cursor-pointer"
              >
                Show All Haircuts
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {displayedServices.map((svc: ServiceOption) => {
              const isFavorite = favoriteServiceIds.includes(svc.id);
              const cardImg = resolveHaircutImage(svc);
              const configuredCount = svc.productIds?.length ?? 0;

              return (
                <div
                  key={svc.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openHaircutDetails(svc)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      openHaircutDetails(svc);
                    }
                  }}
                  className="group rounded-3xl border border-slate-200/90 bg-white overflow-hidden shadow-xs hover:shadow-md hover:border-slate-300 transition-all cursor-pointer flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950"
                >
                  {/* Card Image Header + Favorite Button */}
                  <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                    <img
                      src={cardImg}
                      alt={svc.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent pointer-events-none" />

                    {/* Favorite Button (44x44px hit target) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavoriteService(svc.id);
                      }}
                      className="absolute top-2.5 right-2.5 min-h-[44px] min-w-[44px] rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer"
                      aria-label={isFavorite ? `Remove ${svc.name} from favorites` : `Save ${svc.name} to favorites`}
                    >
                      <Heart
                        className={`w-5 h-5 transition-colors ${
                          isFavorite ? 'fill-rose-500 text-rose-500' : 'text-white'
                        }`}
                      />
                    </button>

                    {/* Rating & Price overlay bottom of photo with strong dark scrim */}
                    <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between text-white">
                      <div className="flex items-center gap-1.5 text-xs font-bold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{(svc.rating ?? 4.8).toFixed(1)}</span>
                        <span className="text-white/70 font-medium">
                          ({svc.reviewsCount ?? 24})
                        </span>
                      </div>
                      <span className="text-base font-black text-amber-400 tabular-nums">
                        ${svc.price}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-slate-950 truncate">{svc.name}</h3>
                      {svc.description && (
                        <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-snug">
                          {svc.description}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-1.5 text-slate-500 font-semibold tabular-nums truncate">
                        <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{svc.durationMinutes} min</span>
                        {configuredCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">
                              {configuredCount} add-on{configuredCount === 1 ? '' : 's'}
                            </span>
                          </>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-0.5 font-extrabold text-slate-950 shrink-0">
                        <span>Details</span>
                        <ChevronRight className="w-3.5 h-3.5 text-amber-500" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};


