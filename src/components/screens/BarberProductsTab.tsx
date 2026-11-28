import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  Edit3,
  ImagePlus,
  Package,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext.tsx';
import { Barber, ProductOption } from '../../types/index.ts';
import { ApiError } from '../../services/apiClient.ts';
import { formatBytesCompact, optimizeImageFile } from '../../utils/imageOptimizer.ts';

interface Props {
  barber: Barber;
}

export const BarberProductsTab: React.FC<Props> = ({ barber }) => {
  const { createProduct, updateProduct, deleteProduct, setNotificationToast } = useApp();

  const products = barber.products || [];
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<ProductOption | null>(null);
  const [busy, setBusy] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('15');
  const [imageUrl, setImageUrl] = useState('');
  const [imageStats, setImageStats] = useState<string>('');

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setPrice('15');
    setImageUrl('');
    setImageStats('');
    setShowForm(true);
  };

  const openEdit = (prod: ProductOption) => {
    setEditing(prod);
    setName(prod.name);
    setDescription(prod.description || '');
    setPrice(String(prod.price));
    setImageUrl(prod.imageUrl || '');
    setImageStats('');
    setShowForm(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const optimized = await optimizeImageFile(file, {
        maxDimension: 560,
        maxBytes: 140_000,
        initialQuality: 0.75,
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
        price: Math.max(0, Number(price) || 0),
        imageUrl,
      };
      if (editing) {
        await updateProduct(editing.id, payload);
      } else {
        await createProduct(payload);
      }
      setShowForm(false);
      setEditing(null);
    } catch (err) {
      setNotificationToast(
        err instanceof ApiError ? err.message : 'Could not save product.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (prod: ProductOption) => {
    setBusy(true);
    try {
      await deleteProduct(prod.id);
    } catch (err) {
      setNotificationToast(
        err instanceof ApiError ? err.message : 'Could not delete product.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      key="tab-products-bo"
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-3.5"
    >
      <div className="bg-slate-950 text-white rounded-3xl p-4 flex items-center justify-between gap-3 shadow-md">
        <div className="min-w-0">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block">
            Haircut Supplements · Chair #{barber.chairNumber}
          </span>
          <h2 className="text-sm font-black text-white truncate">
            {products.length} Product{products.length === 1 ? '' : 's'} for {barber.name}
          </h2>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Scoped strictly to your barber ID and offered on your haircut cards.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="py-2.5 px-3.5 bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black rounded-2xl flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {products.length > 0 ? (
        <div className="space-y-3">
          {products.map((prod) => (
            <div
              key={prod.id}
              className="bg-white rounded-3xl p-3.5 border border-slate-200/80 shadow-xs space-y-2.5"
            >
              <div className="flex items-start gap-3">
                <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200/70 flex items-center justify-center shrink-0">
                  {prod.imageUrl ? (
                    <img
                      src={prod.imageUrl}
                      alt={prod.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Package className="w-6 h-6 text-slate-400" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-black text-slate-950 truncate">{prod.name}</h3>
                    <span className="text-sm font-black text-emerald-700 shrink-0 tabular-nums">
                      +${prod.price}
                    </span>
                  </div>
                  {prod.description && (
                    <p className="text-xs text-slate-600 mt-1 leading-snug">{prod.description}</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => openEdit(prod)}
                  className="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit Product</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDelete(prod)}
                  className="py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer"
                  aria-label={`Delete product ${prod.name}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-slate-50 rounded-3xl p-8 text-center border border-dashed border-slate-200 space-y-2">
          <Package className="w-7 h-7 text-slate-300 mx-auto" />
          <p className="text-xs font-bold text-slate-700">No products added for your chair</p>
          <p className="text-[11px] text-slate-400">
            Add clay, beard oils, or grooming balms clients can add as supplements to their haircut.
          </p>
        </div>
      )}

      {/* Modal: Create / Edit Product */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-5 max-w-sm w-full shadow-2xl max-h-[88vh] overflow-y-auto no-scrollbar">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
              <h3 className="text-base font-black text-slate-950">
                {editing ? 'Edit Product' : 'Add Supplement Product'}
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
              {/* Optimized Image Upload */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 block">
                  Product Image (Auto-Optimized)
                </label>
                <div className="flex items-center gap-3">
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt="Product preview"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Package className="w-6 h-6 text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-950 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer">
                      <ImagePlus className="w-3.5 h-3.5 text-amber-400" />
                      <span>{imageUrl ? 'Change Image' : 'Upload Image'}</span>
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
                        : 'Resized & WebP compressed under 140 KB'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Product Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Matte Styling Clay"
                  className="w-full h-10 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 block">Supplement Price ($)</label>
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
                <label className="text-xs font-bold text-slate-700 block">Description</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ingredients, hold level, or grooming benefit..."
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 bg-slate-950 hover:bg-slate-900 disabled:opacity-60 text-white font-bold text-xs rounded-xl cursor-pointer"
              >
                {busy ? 'Saving...' : editing ? 'Save Product' : 'Add Product'}
              </button>
            </form>
          </div>
        </div>
      )}
    </motion.div>
  );
};
