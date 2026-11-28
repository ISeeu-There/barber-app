import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  FolderPlus,
  Layers,
  MapPin,
  Plus,
  RefreshCw,
  Scissors,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { apiClient, ApiError } from '../../services/apiClient.ts';
import { AdminBarberGroup, AdminBarberItem } from '../../types/index.ts';
import { ALGERIA_WILAYAS, getBaladiasForWilaya } from '../../shared/algeriaLocations.ts';

type AdminMgmtTab = 'shops' | 'barbers';

export const AdminSessionsView: React.FC = () => {
  const { user, setScreen, setNotificationToast, refreshCatalog } = useApp();

  const [activeTab, setActiveTab] = useState<AdminMgmtTab>('shops');
  const [shops, setShops] = useState<AdminBarberGroup[]>([]);
  const [barbers, setBarbers] = useState<AdminBarberItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Create Barber Shop modal
  const [showCreateShop, setShowCreateShop] = useState(false);
  const [shopName, setShopName] = useState('');
  const [shopDescription, setShopDescription] = useState('');
  const [shopWilayaCode, setShopWilayaCode] = useState('16');
  const [shopBaladia, setShopBaladia] = useState('Alger Centre');
  const [shopBarberIds, setShopBarberIds] = useState<string[]>([]);

  // Edit Barber Shop modal
  const [editingShop, setEditingShop] = useState<AdminBarberGroup | null>(null);
  const [editShopName, setEditShopName] = useState('');
  const [editShopDesc, setEditShopDesc] = useState('');
  const [editShopWilayaCode, setEditShopWilayaCode] = useState('16');
  const [editShopBaladia, setEditShopBaladia] = useState('Alger Centre');
  const [editShopBarberIds, setEditShopBarberIds] = useState<string[]>([]);

  // Create Barber modal
  const [showCreateBarber, setShowCreateBarber] = useState(false);
  const [barberName, setBarberName] = useState('');
  const [barberEmail, setBarberEmail] = useState('');
  const [barberPassword, setBarberPassword] = useState('');
  const [barberPhone, setBarberPhone] = useState('');
  const [barberRoleTitle, setBarberRoleTitle] = useState('Barber');
  const [barberChairNumber, setBarberChairNumber] = useState('');
  const [barberCapacity, setBarberCapacity] = useState('15');
  const [barberShopId, setBarberShopId] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [shopRes, barbRes] = await Promise.all([
        apiClient.adminListGroups(),
        apiClient.adminListBarbers(),
      ]);
      setShops(shopRes);
      setBarbers(barbRes);
    } catch (err) {
      setNotificationToast(err instanceof ApiError ? err.message : 'Failed to load admin data.');
    } finally {
      setIsLoading(false);
    }
  }, [setNotificationToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleSelection = (list: string[], id: string, setter: (next: string[]) => void) => {
    if (list.includes(id)) {
      setter(list.filter((item) => item !== id));
    } else {
      setter([...list, id]);
    }
  };

  const handleWilayaChangeCreate = (code: string) => {
    setShopWilayaCode(code);
    const baladias = getBaladiasForWilaya(code);
    setShopBaladia(baladias[0] || '');
  };

  const handleWilayaChangeEdit = (code: string) => {
    setEditShopWilayaCode(code);
    const baladias = getBaladiasForWilaya(code);
    setEditShopBaladia(baladias[0] || '');
  };

  const handleCreateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopName.trim()) return;
    setBusyKey('create-shop');
    try {
      const created = await apiClient.adminCreateGroup({
        name: shopName.trim(),
        description: shopDescription.trim(),
        wilayaCode: shopWilayaCode,
        baladia: shopBaladia,
        barberIds: shopBarberIds,
      });
      setNotificationToast(
        `Barber shop "${created.name}" created in ${created.wilayaName} (${created.barberCount} barbers).`
      );
      setShopName('');
      setShopDescription('');
      setShopWilayaCode('16');
      setShopBaladia('Alger Centre');
      setShopBarberIds([]);
      setShowCreateShop(false);
      await Promise.all([loadData(), refreshCatalog()]);
    } catch (err) {
      setNotificationToast(err instanceof ApiError ? err.message : 'Failed to create barber shop.');
    } finally {
      setBusyKey(null);
    }
  };

  const openEditShop = (shop: AdminBarberGroup) => {
    setEditingShop(shop);
    setEditShopName(shop.name);
    setEditShopDesc(shop.description);
    const wCode = shop.wilayaCode || '16';
    setEditShopWilayaCode(wCode);
    const baladias = getBaladiasForWilaya(wCode);
    setEditShopBaladia(
      shop.baladia && baladias.includes(shop.baladia) ? shop.baladia : baladias[0] || ''
    );
    setEditShopBarberIds(shop.barbers.map((b) => b.barberId));
  };

  const handleSaveEditShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShop || !editShopName.trim()) return;
    setBusyKey(`edit-shop-${editingShop.id}`);
    try {
      const updated = await apiClient.adminUpdateGroup(editingShop.id, {
        name: editShopName.trim(),
        description: editShopDesc.trim(),
        wilayaCode: editShopWilayaCode,
        baladia: editShopBaladia,
        barberIds: editShopBarberIds,
      });
      setNotificationToast(`Updated "${updated.name}" (${updated.barberCount} barbers).`);
      setEditingShop(null);
      await Promise.all([loadData(), refreshCatalog()]);
    } catch (err) {
      setNotificationToast(err instanceof ApiError ? err.message : 'Failed to update barber shop.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteShop = async (shop: AdminBarberGroup) => {
    setBusyKey(`del-shop-${shop.id}`);
    try {
      await apiClient.adminDeleteGroup(shop.id);
      setNotificationToast(`Deleted barber shop "${shop.name}".`);
      await Promise.all([loadData(), refreshCatalog()]);
    } catch (err) {
      setNotificationToast(err instanceof ApiError ? err.message : 'Failed to delete barber shop.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleCreateBarber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barberName.trim() || !barberEmail.trim() || barberPassword.length < 6) return;
    setBusyKey('create-barber');
    try {
      const created = await apiClient.adminCreateBarber({
        name: barberName.trim(),
        email: barberEmail.trim().toLowerCase(),
        password: barberPassword,
        phone: barberPhone.trim() || undefined,
        roleTitle: barberRoleTitle.trim() || 'Barber',
        chairNumber: barberChairNumber ? Number(barberChairNumber) : undefined,
        maxClientsPerDay: barberCapacity ? Number(barberCapacity) : 15,
        groupId: barberShopId || undefined,
      });
      setNotificationToast(`Barber "${created.name}" created (Chair #${created.chairNumber}).`);
      setBarberName('');
      setBarberEmail('');
      setBarberPassword('');
      setBarberPhone('');
      setBarberRoleTitle('Barber');
      setBarberChairNumber('');
      setBarberCapacity('15');
      setBarberShopId('');
      setShowCreateBarber(false);
      await Promise.all([loadData(), refreshCatalog()]);
    } catch (err) {
      setNotificationToast(err instanceof ApiError ? err.message : 'Failed to create barber.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleToggleBarberStatus = async (barber: AdminBarberItem) => {
    setBusyKey(`status-${barber.barberId}`);
    try {
      await apiClient.adminUpdateBarberStatus(barber.barberId, !barber.isActive);
      setNotificationToast(
        !barber.isActive ? `${barber.name} activated.` : `${barber.name} deactivated.`
      );
      await Promise.all([loadData(), refreshCatalog()]);
    } catch (err) {
      setNotificationToast(err instanceof ApiError ? err.message : 'Failed to update barber.');
    } finally {
      setBusyKey(null);
    }
  };

  const totalBarbersInShops = new Set(shops.flatMap((s) => s.barbers.map((b) => b.barberId))).size;
  const createBaladias = getBaladiasForWilaya(shopWilayaCode);
  const editBaladias = getBaladiasForWilaya(editShopWilayaCode);

  return (
    <div className="min-h-full pb-8 pt-8 px-4 sm:px-5 flex flex-col bg-white text-slate-900 select-none">
      {/* Header */}
      <header className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setScreen('profile')}
            className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            aria-label="Back to profile"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black tracking-tight text-slate-950 whitespace-nowrap">
              Admin Portal
            </h1>
            <p className="text-[11px] font-medium text-slate-400 mt-0.5 whitespace-nowrap">
              {user?.name} · Barbers &amp; Barber Shops
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          className="h-9 px-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer flex items-center gap-1.5 shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Sync</span>
        </button>
      </header>

      {/* Summary Banner */}
      <div className="bg-slate-950 text-white rounded-3xl p-4 shadow-lg mb-3.5 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
              Shop Network
            </span>
            <h2 className="text-base font-black text-white mt-0.5">
              {shops.length} Barber Shop{shops.length === 1 ? '' : 's'} · {barbers.length} Barber
              {barbers.length === 1 ? '' : 's'}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {totalBarbersInShops} barber{totalBarbersInShops === 1 ? '' : 's'} assigned across
              locations
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-amber-400/15 border border-amber-400/30 flex items-center justify-center text-amber-400 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('shops');
              setShowCreateShop(true);
            }}
            className="py-2.5 px-3 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black rounded-2xl flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>New Barber Shop</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('barbers');
              setShowCreateBarber(true);
            }}
            className="py-2.5 px-3 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-2xl flex items-center justify-center gap-1.5 border border-white/10 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Create Barber</span>
          </button>
        </div>
      </div>

      {/* Horizontal 2-Tab Bar */}
      <nav
        aria-label="Admin Management Tabs"
        className="relative p-1 bg-slate-100/90 rounded-2xl mb-4 flex items-center select-none overflow-hidden shrink-0 h-11 w-full"
      >
        <motion.div
          className="absolute top-1 bottom-1 rounded-xl bg-slate-950 shadow-xs pointer-events-none"
          initial={false}
          animate={{
            left: `calc(4px + ${activeTab === 'shops' ? 0 : 1} * ((100% - 8px) / 2))`,
            width: 'calc((100% - 8px) / 2)',
          }}
          transition={{ type: 'spring', stiffness: 500, damping: 38, mass: 0.8 }}
        />

        {(
          [
            { id: 'shops', label: 'Barber Shops', count: shops.length },
            { id: 'barbers', label: 'Barbers', count: barbers.length },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative z-10 flex-1 h-full rounded-xl transition-colors flex items-center justify-center gap-1.5 px-1 cursor-pointer select-none ${
                isActive ? 'text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="text-xs font-bold whitespace-nowrap">{tab.label}</span>
              <span
                className={`text-[9.5px] font-black min-w-4 h-4 px-1 rounded-full shrink-0 flex items-center justify-center leading-none ${
                  isActive ? 'bg-amber-400 text-slate-950' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </nav>

      {/* TAB 1: BARBER SHOPS */}
      {activeTab === 'shops' && (
        <div className="space-y-3">
          {shops.length > 0 ? (
            shops.map((shop) => (
              <div
                key={shop.id}
                className="p-4 rounded-3xl border border-slate-200/80 bg-white shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-950 truncate">{shop.name}</h3>
                    <div className="flex items-center gap-1 text-[11px] font-bold text-slate-600 mt-0.5">
                      <MapPin className="w-3 h-3 text-amber-600 shrink-0" />
                      <span className="truncate">
                        {shop.wilayaCode} - {shop.wilayaName} · {shop.baladia}
                      </span>
                    </div>
                    {shop.description && (
                      <p className="text-[11px] text-slate-500 mt-1">{shop.description}</p>
                    )}
                  </div>

                  <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-amber-100 text-amber-950 shrink-0">
                    {shop.barberCount} Barber{shop.barberCount === 1 ? '' : 's'}
                  </span>
                </div>

                {shop.barbers.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {shop.barbers.map((b) => (
                      <span
                        key={b.barberId}
                        className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-xl bg-slate-100 text-slate-800"
                      >
                        <Scissors className="w-3 h-3 text-amber-600" />
                        <span>{b.name}</span>
                        <span className="text-slate-400">#{b.chairNumber}</span>
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 italic">
                    No barbers assigned to this barber shop yet.
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEditShop(shop)}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    Edit Shop &amp; Barbers
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `del-shop-${shop.id}`}
                    onClick={() => void handleDeleteShop(shop)}
                    className="py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    aria-label={`Delete barber shop ${shop.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-10 bg-slate-50 rounded-3xl border border-dashed border-slate-200 space-y-2">
              <Layers className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-600">No barber shops created yet</p>
              <button
                type="button"
                onClick={() => setShowCreateShop(true)}
                className="inline-flex items-center gap-1 px-4 py-2 bg-slate-950 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Barber Shop</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: BARBERS */}
      {activeTab === 'barbers' && (
        <div className="space-y-3">
          {barbers.map((barber) => (
            <div
              key={barber.barberId}
              className="p-4 rounded-3xl border border-slate-200/80 bg-white shadow-xs space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Scissors className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                    <span className="text-sm font-black text-slate-950">{barber.name}</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      Chair {barber.chairNumber}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">{barber.email}</p>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {barber.roleTitle} · Capacity {barber.maxClientsPerDay}/day
                  </p>
                </div>

                <button
                  type="button"
                  disabled={busyKey === `status-${barber.barberId}`}
                  onClick={() => void handleToggleBarberStatus(barber)}
                  className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full shrink-0 cursor-pointer ${
                    barber.isActive
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                      : 'bg-red-100 text-red-700 hover:bg-red-200'
                  }`}
                >
                  {barber.isActive ? 'Active' : 'Inactive'}
                </button>
              </div>

              {barber.groups.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {barber.groups.map((g) => (
                    <span
                      key={g.groupId}
                      className="text-[10px] font-bold px-2 py-0.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200/60"
                    >
                      {g.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* MODAL: CREATE BARBER SHOP */}
      {showCreateShop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-950">Create Barber Shop</h3>
              <button
                type="button"
                onClick={() => setShowCreateShop(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateShop} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Barber Shop Name</label>
                <input
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Hydra Classic Cuts"
                  className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Wilaya (69)</label>
                  <select
                    value={shopWilayaCode}
                    onChange={(e) => handleWilayaChangeCreate(e.target.value)}
                    className="w-full h-11 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-950"
                  >
                    {ALGERIA_WILAYAS.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} - {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Baladia</label>
                  <select
                    value={shopBaladia}
                    onChange={(e) => setShopBaladia(e.target.value)}
                    className="w-full h-11 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-950"
                  >
                    {createBaladias.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={shopDescription}
                  onChange={(e) => setShopDescription(e.target.value)}
                  placeholder="Street, landmark, or shop note"
                  className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-950"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Assign Barbers ({shopBarberIds.length} selected)
                </label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto p-2 bg-slate-50 rounded-2xl border border-slate-200/70">
                  {barbers.map((b) => {
                    const checked = shopBarberIds.includes(b.barberId);
                    return (
                      <button
                        key={b.barberId}
                        type="button"
                        onClick={() =>
                          toggleSelection(shopBarberIds, b.barberId, setShopBarberIds)
                        }
                        className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                          checked
                            ? 'bg-slate-950 text-white'
                            : 'bg-white text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <span>
                          {b.name} (Chair {b.chairNumber})
                        </span>
                        {checked && <Check className="w-3.5 h-3.5 text-amber-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={busyKey === 'create-shop'}
                className="w-full h-11 bg-slate-950 hover:bg-slate-900 disabled:opacity-60 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                {busyKey === 'create-shop' ? 'Creating...' : 'Create Barber Shop'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT BARBER SHOP */}
      {editingShop && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-950">Edit Barber Shop</h3>
              <button
                type="button"
                onClick={() => setEditingShop(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditShop} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Barber Shop Name</label>
                <input
                  type="text"
                  required
                  value={editShopName}
                  onChange={(e) => setEditShopName(e.target.value)}
                  className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Wilaya</label>
                  <select
                    value={editShopWilayaCode}
                    onChange={(e) => handleWilayaChangeEdit(e.target.value)}
                    className="w-full h-11 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    {ALGERIA_WILAYAS.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} - {w.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Baladia</label>
                  <select
                    value={editShopBaladia}
                    onChange={(e) => setEditShopBaladia(e.target.value)}
                    className="w-full h-11 px-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    {editBaladias.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Description</label>
                <input
                  type="text"
                  value={editShopDesc}
                  onChange={(e) => setEditShopDesc(e.target.value)}
                  className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Barbers in Shop ({editShopBarberIds.length})
                </label>
                <div className="space-y-1.5 max-h-44 overflow-y-auto p-2 bg-slate-50 rounded-2xl border border-slate-200/70">
                  {barbers.map((b) => {
                    const checked = editShopBarberIds.includes(b.barberId);
                    return (
                      <button
                        key={b.barberId}
                        type="button"
                        onClick={() =>
                          toggleSelection(editShopBarberIds, b.barberId, setEditShopBarberIds)
                        }
                        className={`w-full flex items-center justify-between p-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                          checked
                            ? 'bg-slate-950 text-white'
                            : 'bg-white text-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <span>
                          {b.name} (Chair {b.chairNumber})
                        </span>
                        {checked && <Check className="w-3.5 h-3.5 text-amber-400" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={busyKey === `edit-shop-${editingShop.id}`}
                className="w-full h-11 bg-slate-950 hover:bg-slate-900 disabled:opacity-60 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                {busyKey === `edit-shop-${editingShop.id}` ? 'Saving...' : 'Save Changes'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE BARBER */}
      {showCreateBarber && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-950">Create New Barber</h3>
              <button
                type="button"
                onClick={() => setShowCreateBarber(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateBarber} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Barber Full Name</label>
                <input
                  type="text"
                  required
                  value={barberName}
                  onChange={(e) => setBarberName(e.target.value)}
                  placeholder="e.g. Karim"
                  className="w-full h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Email Address</label>
                <input
                  type="email"
                  required
                  value={barberEmail}
                  onChange={(e) => setBarberEmail(e.target.value)}
                  placeholder="karim@barberly.app"
                  className="w-full h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Initial Password (min 6 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={barberPassword}
                  onChange={(e) => setBarberPassword(e.target.value)}
                  placeholder="Barber2026!"
                  className="w-full h-10 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Role Title</label>
                  <input
                    type="text"
                    value={barberRoleTitle}
                    onChange={(e) => setBarberRoleTitle(e.target.value)}
                    placeholder="Senior Barber"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Phone (optional)</label>
                  <input
                    type="tel"
                    value={barberPhone}
                    onChange={(e) => setBarberPhone(e.target.value)}
                    placeholder="+213 555..."
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Chair # (auto if blank)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={barberChairNumber}
                    onChange={(e) => setBarberChairNumber(e.target.value)}
                    placeholder="Auto"
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Daily Capacity</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={barberCapacity}
                    onChange={(e) => setBarberCapacity(e.target.value)}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>

              {shops.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Assign to Barber Shop (optional)
                  </label>
                  <select
                    value={barberShopId}
                    onChange={(e) => setBarberShopId(e.target.value)}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    <option value="">No barber shop</option>
                    {shops.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.wilayaName} · {s.barberCount} barbers)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <button
                type="submit"
                disabled={busyKey === 'create-barber'}
                className="w-full h-11 bg-slate-950 hover:bg-slate-900 disabled:opacity-60 text-white font-bold text-xs rounded-xl cursor-pointer mt-1"
              >
                {busyKey === 'create-barber' ? 'Creating Barber...' : 'Create Barber'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
