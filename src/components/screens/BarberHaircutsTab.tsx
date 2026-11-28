import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Clock,
  Edit3,
  ImagePlus,
  Plus,
  Scissors,
  Trash2,
  X,
  Check,
  ShoppingBag,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { Barber, ServiceOption } from '../../types/index.ts';
import { ApiError } from '../../services/apiClient.ts';
import { formatBytesCompact, optimizeImageFile } from '../../utils/imageOptimizer.ts';

interface Props {
  barber: Barber;
}

export const BarberHaircutsTab: React.FC<Props> = ({ barber }) => {
  const { createHaircut, updateHaircut, deleteHaircut, setNotificationToast } = useApp();

  const haircuts = barber.services || [];
  const barberProducts = barber.products || [];
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ServiceOption | null>(null);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [details, setDetails] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('35');
  const [price, setPrice] = useState('30');
  const [imageUrl, setImageUrl] = useState('');
  const [imageStats, setImageStats] = useState<string>('');
  const [selectedProdIds, setSelectedProdIds] = useState<string[]>([]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setDetails('');
    setDurationMinutes('35');
    setPrice('30');
    setImageUrl('');
    setImageStats('');
    setSelectedProdIds([]);
    setShowForm(true);
  };

  const openEdit = (svc: ServiceOption) => {
    setEditing(svc);
    setName(svc.name);
    setDescription(svc.description || '');
    setDetails(svc.details || '');
    setDurationMinutes(String(svc.durationMinutes));
    setPrice(String(svc.price));
    setImageUrl(svc.imageUrl || '');
    setImageStats('');
    setSelectedProdIds(svc.productIds || []);
    setShowForm(true);
  };

  const toggleProductLink = (prodId: string) => {
    setSelectedProdIds((prev) =>
      prev.includes(prodId) ? prev.filter((id) => id !== prodId) : [...prev, prodId]
    );
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const optimized = await optimizeImageFile(file, {
        maxDimension: 640,
        maxBytes: 150_000,
        initialQuality: 0.76,
      });
      setImageUrl(optimized.dataUrl);
      setImageStats(
        `${formatBytesCompact(optimized.originalBytes)} → ${formatBytesCompact(optimized.optimizedBytes)} (-${optimized.savingsPercent}%)`
      );
    } catch (err) {
      setNotificationToast(err instanceof Error ? err.message : 'Image optimization failed.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        details: details.trim(),
        imageUrl,
        durationMinutes: Math.max(5, Math.min(240, Number(durationMinutes) || 30)),
        price: Math.max(0, Number(price) || 0),
        productIds: selectedProdIds,
      };
      if (editing) {
        await updateHaircut(editing.id, payload);
      } else {
        await createHaircut(payload);
      }
      setShowForm(false);
      setEditing(null);
    } catch (err) {
      setNotificationToast(
        err instanceof ApiError ? err.message : 'Could not save haircut.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (svc: ServiceOption) => {
    setBusy(true);
    try {
      await deleteHaircut(svc.id);
    } catch (err) {
      setNotificationToast(
        err instanceof ApiError ? err.message : 'Could not delete haircut.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      key="tab-haircuts-bo"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-3.5"
    >
      <div className="bg-slate-950 text-white rounded-3xl p-4 flex items-center justify-between gap-3 shadow-md">
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
            Haircut Menu
          </span>
          <h2 className="text-sm font-black text-white truncate">
            {haircuts.length} Haircut{haircuts.length === 1 ? '' : 's'} Published
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Upload compressed style photos, description &amp; details.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="py-2.5 px-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black rounded-2xl flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Haircut</span>
        </button>
      </div>

      {haircuts.length > 0 ? (
        <div className="space-y-3">
          {haircuts.map((svc) => (
            <div
              key={svc.id}
              className="bg-white rounded-3xl p-3.5 border border-slate-200/80 shadow-xs space-y-2.5"
            >
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70 flex items-center justify-center shrink-0">
                  {svc.imageUrl ? (
                    <img
                      src={svc.imageUrl}
                      alt={svc.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Scissors className="w-6 h-6 text-slate-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-black text-slate-950 truncate">{svc.name}</h3>
                    <span className="text-sm font-black text-slate-950 shrink-0 tabular-nums">
                      ${svc.price}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 mt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {svc.durationMinutes} min
                    </span>
                  </div>

                  {svc.description && (
                    <p className="text-xs text-slate-600 mt-1 leading-snug">{svc.description}</p>
                  )}
                  {svc.details && (
                    <p className="text-[11px] text-slate-500 mt-1 bg-slate-50 rounded-xl px-2.5 py-1.5 border border-slate-100 leading-snug">
                      {svc.details}
                    </p>
                  )}
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-1.5 font-medium">
                    <ShoppingBag className="w-3 h-3 text-amber-500 shrink-0" />
                    <span className="truncate">
                      {svc.productIds && svc.productIds.length > 0
                        ? `${svc.productIds.length} configured product${svc.productIds.length === 1 ? '' : 's'}`
                        : 'No product supplements configured'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openEdit(svc)}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Haircut</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDelete(svc)}
                  className="py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  aria-label={`Delete haircut ${svc.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-50 rounded-3xl p-8 text-center border border-dashed border-slate-200 space-y-2">
          <Scissors className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-700">No haircuts added yet</p>
          <p className="text-[11px] text-slate-400">
            Add your signature haircuts with photos, pricing, and styling details.
          </p>
        </div>
      )}

      {/* Modal: Create / Edit Haircut */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[88vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-950">
                {editing ? 'Edit Haircut' : 'Add New Haircut'}
              </h3>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {/* Image Upload with auto optimization */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Haircut Photo (Auto-Optimized)
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt="Preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <ImagePlus className="w-6 h-6 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5 text-amber-400" />
                      <span>{imageUrl ? 'Change Photo' : 'Upload Photo'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        className="hidden"
                      />
                    </label>
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setImageUrl('');
                          setImageStats('');
                        }}
                        className="ml-2 text-[11px] font-bold text-red-600 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                    <p className="text-[10px] text-slate-400 truncate">
                      {imageStats
                        ? `Compressed: ${imageStats}`
                        : 'Resized & WebP compressed under 150 KB'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Haircut Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Low Drop Fade"
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Price ($)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700 block">Duration (min)</label>
                  <input
                    type="number"
                    min={5}
                    max={240}
                    required
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Short Description</label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Quick summary shown on booking card"
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">
                  Haircut Details (Techniques &amp; Inclusions)
                </label>
                <textarea
                  rows={3}
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Guard transitions, razor finish, hot towel, hair wash..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 resize-none"
                />
              </div>

              {/* Configure barber products offered on this haircut (e.g. Protein, Keratin) */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Available Products for This Haircut (e.g. Protein, Keratin)
                </label>
                {barberProducts.length > 0 ? (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto no-scrollbar pr-0.5">
                    {barberProducts.map((prod) => {
                      const checked = selectedProdIds.includes(prod.id);
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          onClick={() => toggleProductLink(prod.id)}
                          className={`w-full text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            checked
                              ? 'bg-slate-950 border-slate-950 text-white'
                              : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="font-bold block truncate">{prod.name}</span>
                            <span
                              className={`text-[10px] ${
                                checked ? 'text-amber-300' : 'text-slate-500'
                              }`}
                            >
                              +${prod.price}
                            </span>
                          </div>
                          <span
                            className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${
                              checked ? 'bg-amber-400 text-slate-950' : 'bg-white border border-slate-300'
                            }`}
                          >
                            {checked && <Check className="w-3 h-3 stroke-[3]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-400 bg-slate-50 border border-dashed border-slate-200 rounded-xl p-2.5">
                    Add items in the Products tab first (e.g., Protein or Keratin) to attach them to haircuts.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 bg-slate-950 hover:bg-slate-900 disabled:opacity-60 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                {busy ? 'Saving...' : editing ? 'Save Haircut Changes' : 'Publish Haircut'}
              </button>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
};
