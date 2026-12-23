'use client';

import React from 'react';
import { Plus, Star } from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';

export default function TestimoniPage() {
  const { testimonials, openTestimoniModal } = usePortal();

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00E599]/15 border border-[#00E599]/60 text-[#00E599] text-[10.5px] font-bold uppercase tracking-wider mb-2">
            Cerita & Prestasi Alumni
          </div>
          <h1 className="font-heading text-[24px] sm:text-[28px] font-bold text-white">
            Kisah Nyata Member Academy AI
          </h1>
          <p className="text-[13.5px] text-slate-400 mt-1">
            Inspirasi pengalaman nyata alumni member bimbingan Academy AI: dari nol hingga sukses
            membangun aplikasi.
          </p>
        </div>

        <button type="button" onClick={openTestimoniModal} className="btn-emerald shrink-0">
          <Plus className="w-4 h-4" />
          <span>Tambah Testimoni Anda</span>
        </button>
      </div>

      {testimonials.length === 0 ? (
        <div className="surface-card p-10 text-center text-slate-400 text-sm">
          Belum ada testimoni yang ditayangkan. Jadilah yang pertama membagikan pengalaman Anda!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {testimonials.map((t) => (
            <article
              key={t.id}
              className="surface-card surface-card-hover p-5 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center gap-1 text-[#00E599] mb-3">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <Star
                      key={idx}
                      className={`w-4 h-4 ${idx < t.rating ? 'text-[#00E599]' : 'text-slate-700'}`}
                      fill={idx < t.rating ? 'currentColor' : 'none'}
                    />
                  ))}
                </div>
                <p className="text-[13.5px] text-slate-200 leading-relaxed italic">
                  &ldquo;{t.isi}&rdquo;
                </p>
              </div>

              <div className="flex items-center gap-3 pt-3.5 border-t border-[#1E293B]">
                <div className="w-9 h-9 rounded-full bg-[#1E293B] border border-[#00E599] flex items-center justify-center text-[#00E599] font-bold text-xs shrink-0">
                  {(t.nama || 'M').charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-bold text-white truncate">{t.nama}</div>
                  <div className="text-[11px] text-[#00E599] truncate">{t.profesi}</div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
