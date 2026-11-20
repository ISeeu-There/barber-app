import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  Check,
  FolderPlus,
  Layers,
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

type AdminMgmtTab = 'groups' | 'barbers';

export const AdminSessionsView: React.FC = () => {
  const { user, setScreen, setNotificationToast } = useApp();

  const [activeTab, setActiveTab] = useState<AdminMgmtTab>('groups');
  const [groups, setGroups] = useState<AdminBarberGroup[]>([]);
  const [barbers, setBarbers] = useState<AdminBarberItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [busyKey, setBusyKey] = useState<string | null>(null);

  // Create Group modal
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [groupBarberIds, setGroupBarberIds] = useState<string[]>([]);

  // Edit Group members modal
  const [editingGroup, setEditingGroup] = useState<AdminBarberGroup | null>(null);
  const [editGroupName, setEditGroupName] = useState('');
  const [editGroupDesc, setEditGroupDesc] = useState('');
  const [editGroupBarberIds, setEditGroupBarberIds] = useState<string[]>([]);

  // Create Barber modal
  const [showCreateBarber, setShowCreateBarber] = useState(false);
  const [barberName, setBarberName] = useState('');
  const [barberEmail, setBarberEmail] = useState('');
  const [barberPassword, setBarberPassword] = useState('');
  const [barberPhone, setBarberPhone] = useState('');
  const [barberRoleTitle, setBarberRoleTitle] = useState('Barber');
  const [barberChairNumber, setBarberChairNumber] = useState('');
  const [barberCapacity, setBarberCapacity] = useState('15');
  const [barberGroupId, setBarberGroupId] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [grpRes, barbRes] = await Promise.all([
        apiClient.adminListGroups(),
        apiClient.adminListBarbers(),
      ]);
      setGroups(grpRes);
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

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    setBusyKey('create-group');
    try {
      const created = await apiClient.adminCreateGroup({
        name: groupName.trim(),
        description: groupDescription.trim(),
        barberIds: groupBarberIds,
      });
      setNotificationToast(`Group "${created.name}" created (${created.barberCount} barbers).`);
      setGroupName('');
      setGroupDescription('');
      setGroupBarberIds([]);
      setShowCreateGroup(false);
      await loadData();
    } catch (err) {
      setNotificationToast(err instanceof ApiError ? err.message : 'Failed to create group.');
    } finally {
      setBusyKey(null);
    }
  };

  const openEditGroup = (grp: AdminBarberGroup) => {
    setEditingGroup(grp);
    setEditGroupName(grp.name);
    setEditGroupDesc(grp.description);
    setEditGroupBarberIds(grp.barbers.map((b) => b.barberId));
  };

  const handleSaveEditGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroup || !editGroupName.trim()) return;
    setBusyKey(`edit-group-${editingGroup.id}`);
    try {
      const updated = await apiClient.adminUpdateGroup(editingGroup.id, {
        name: editGroupName.trim(),
        description: editGroupDesc.trim(),
        barberIds: editGroupBarberIds,
      });
      setNotificationToast(`Updated "${updated.name}" (${updated.barberCount} barbers).`);
      setEditingGroup(null);
      await loadData();
    } catch (err) {
      setNotificationToast(err instanceof ApiError ? err.message : 'Failed to update group.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleDeleteGroup = async (grp: AdminBarberGroup) => {
    setBusyKey(`del-group-${grp.id}`);
    try {
      await apiClient.adminDeleteGroup(grp.id);
      setNotificationToast(`Deleted group "${grp.name}".`);
      await loadData();
    } catch (err) {
      setNotificationToast(err instanceof ApiError ? err.message : 'Failed to delete group.');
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
        groupId: barberGroupId || undefined,
      });
      setNotificationToast(`Barber "${created.name}" created (Chair #${created.chairNumber}).`);
      setBarberName('');
      setBarberEmail('');
      setBarberPassword('');
      setBarberPhone('');
      setBarberRoleTitle('Barber');
      setBarberChairNumber('');
      setBarberCapacity('15');
      setBarberGroupId('');
      setShowCreateBarber(false);
      await loadData();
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
      await loadData();
    } catch (err) {
      setNotificationToast(err instanceof ApiError ? err.message : 'Failed to update barber.');
    } finally {
      setBusyKey(null);
    }
  };

  const totalBarbersInGroups = new Set(groups.flatMap((g) => g.barbers.map((b) => b.barberId))).size;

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
              {user?.name} · Barbers &amp; Groups (Sessions)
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
              Shop Structure
            </span>
            <h2 className="text-base font-black text-white mt-0.5">
              {groups.length} Group{groups.length === 1 ? '' : 's'} · {barbers.length} Barber
              {barbers.length === 1 ? '' : 's'}
            </h2>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {totalBarbersInGroups} barber{totalBarbersInGroups === 1 ? '' : 's'} assigned to
              groups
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
              setActiveTab('groups');
              setShowCreateGroup(true);
            }}
            className="py-2.5 px-3 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black rounded-2xl flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>New Group</span>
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
            left: `calc(4px + ${activeTab === 'groups' ? 0 : 1} * ((100% - 8px) / 2))`,
            width: 'calc((100% - 8px) / 2)',
          }}
          transition={{ type: 'spring', stiffness: 500, damping: 38, mass: 0.8 }}
        />

        {(
          [
            { id: 'groups', label: 'Groups (Sessions)', count: groups.length },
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

      {/* TAB 1: GROUPS (SESSIONS THAT COUNT BARBERS) */}
      {activeTab === 'groups' && (
        <div className="space-y-3">
          {groups.length > 0 ? (
            groups.map((grp) => (
              <div
                key={grp.id}
                className="p-4 rounded-3xl border border-slate-200/80 bg-white shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-950 truncate">{grp.name}</h3>
                    {grp.description && (
                      <p className="text-[11px] text-slate-500 mt-0.5">{grp.description}</p>
                    )}
                  </div>

                  <span className="text-[11px] font-black px-2.5 py-1 rounded-full bg-amber-100 text-amber-950 shrink-0">
                    {grp.barberCount} Barber{grp.barberCount === 1 ? '' : 's'}
                  </span>
                </div>

                {grp.barbers.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5">
                    {grp.barbers.map((b) => (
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
                    No barbers assigned to this group yet.
                  </p>
                )}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => openEditGroup(grp)}
                    className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    Manage Barbers
                  </button>
                  <button
                    type="button"
                    disabled={busyKey === `del-group-${grp.id}`}
                    onClick={() => void handleDeleteGroup(grp)}
                    className="py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    aria-label={`Delete group ${grp.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-10 bg-slate-50 rounded-3xl border border-dashed border-slate-200 space-y-2">
              <Layers className="w-7 h-7 text-slate-300 mx-auto" />
              <p className="text-xs font-bold text-slate-600">No groups created yet</p>
              <button
                type="button"
                onClick={() => setShowCreateGroup(true)}
                className="inline-flex items-center gap-1 px-4 py-2 bg-slate-950 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create First Group</span>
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

      {/* MODAL: CREATE GROUP */}
      {showCreateGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-950">Create Group (Session)</h3>
              <button
                type="button"
                onClick={() => setShowCreateGroup(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Group Name</label>
                <input
                  type="text"
                  required
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder="e.g. Evening Shift or Downtown Branch"
                  className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-950"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Description (optional)
                </label>
                <input
                  type="text"
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  placeholder="Optional note about this group"
                  className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-950"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Assign Barbers ({groupBarberIds.length} selected)
                </label>
                <div className="space-y-1.5 max-h-40 overflow-y-auto p-2 bg-slate-50 rounded-2xl border border-slate-200/70">
                  {barbers.map((b) => {
                    const checked = groupBarberIds.includes(b.barberId);
                    return (
                      <button
                        key={b.barberId}
                        type="button"
                        onClick={() =>
                          toggleSelection(groupBarberIds, b.barberId, setGroupBarberIds)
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
                disabled={busyKey === 'create-group'}
                className="w-full h-11 bg-slate-950 hover:bg-slate-900 disabled:opacity-60 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                {busyKey === 'create-group' ? 'Creating...' : 'Create Group'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT GROUP BARBERS */}
      {editingGroup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[88vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-950">Edit Group</h3>
              <button
                type="button"
                onClick={() => setEditingGroup(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditGroup} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Group Name</label>
                <input
                  type="text"
                  required
                  value={editGroupName}
                  onChange={(e) => setEditGroupName(e.target.value)}
                  className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Description</label>
                <input
                  type="text"
                  value={editGroupDesc}
                  onChange={(e) => setEditGroupDesc(e.target.value)}
                  className="w-full h-11 px-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Barbers in Group ({editGroupBarberIds.length})
                </label>
                <div className="space-y-1.5 max-h-44 overflow-y-auto p-2 bg-slate-50 rounded-2xl border border-slate-200/70">
                  {barbers.map((b) => {
                    const checked = editGroupBarberIds.includes(b.barberId);
                    return (
                      <button
                        key={b.barberId}
                        type="button"
                        onClick={() =>
                          toggleSelection(editGroupBarberIds, b.barberId, setEditGroupBarberIds)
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
                disabled={busyKey === `edit-group-${editingGroup.id}`}
                className="w-full h-11 bg-slate-950 hover:bg-slate-900 disabled:opacity-60 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                {busyKey === `edit-group-${editingGroup.id}` ? 'Saving...' : 'Save Changes'}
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
                    placeholder="+1 555..."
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

              {groups.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">
                    Assign to Group (optional)
                  </label>
                  <select
                    value={barberGroupId}
                    onChange={(e) => setBarberGroupId(e.target.value)}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                  >
                    <option value="">No group</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name} ({g.barberCount} barbers)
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
