import React from 'react';
import { useApp } from '../../context/AppContext.tsx';
import { X, Star, Award, Check } from 'lucide-react';

export const BarberInfoModal: React.FC = () => {
  const { infoBarberModal, setInfoBarberModal, setSelectedBarber } = useApp();

  if (!infoBarberModal) return null;

  const barber = infoBarberModal;

  const handleSelect = () => {
    setSelectedBarber(barber);
    setInfoBarberModal(null);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-t-3xl sm:rounded-3xl max-w-sm w-full p-6 shadow-2xl animate-in slide-in-from-bottom duration-300">
        {/* Top Handle / Close */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Barber Profile
          </span>
          <button
            onClick={() => setInfoBarberModal(null)}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Barber Card Header */}
        <div className="flex items-center gap-4 my-4">
          <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-slate-200 bg-slate-100 shrink-0">
            <img
              src={barber.avatar}
              alt={barber.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900">{barber.name}</h3>
            <p className="text-xs font-bold text-slate-500">{barber.role}</p>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex items-center gap-1 text-xs font-bold text-slate-800">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                <span>{barber.rating}</span>
              </div>
              <span className="text-xs text-slate-400">·</span>
              <span className="text-xs text-slate-400 font-medium">
                {barber.reviewsCount} reviews
              </span>
            </div>
          </div>
        </div>

        {/* Experience & Bio */}
        <div className="space-y-3 mb-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
            <Award className="w-4 h-4 text-amber-500" />
            <span>Experience: {barber.experience}</span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">{barber.bio}</p>

          <div>
            <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
              Specialties
            </h4>
            <div className="flex flex-wrap gap-1.5">
              {barber.specialties.map((s) => (
                <span
                  key={s}
                  className="bg-slate-100 text-slate-800 text-[11px] font-semibold px-2.5 py-1 rounded-lg"
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Select Button */}
        <button
          onClick={handleSelect}
          className="w-full py-3.5 bg-slate-950 hover:bg-slate-900 active:scale-[0.98] text-white font-bold text-xs sm:text-sm rounded-2xl flex items-center justify-center gap-2 shadow-lg cursor-pointer"
        >
          <Check className="w-4 h-4" />
          <span>Select {barber.name}</span>
        </button>
      </div>
    </div>
  );
};
