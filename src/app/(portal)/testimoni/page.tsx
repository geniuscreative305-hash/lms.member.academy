'use client';

import React, { useEffect, useState } from 'react';
import { Plus, Star } from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { getAvatarUrl } from '@/lib/demo';

export default function TestimoniPage() {
  const { testimonials, fetchTestimonials, openTestimoniModal } = usePortal();
  const [loading, setLoading] = useState(testimonials.length === 0);

  useEffect(() => {
    let active = true;
    void fetchTestimonials().finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [fetchTestimonials]);

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wider mb-2"
            style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B' }}
          >
            ★ Cerita &amp; Prestasi Alumni
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold" style={{ color: 'var(--text-main)' }}>
            Kisah Nyata Member Academy AI
          </h1>
          <p className="text-[13.5px] mt-1" style={{ color: 'var(--text-body)' }}>
            Inspirasi pengalaman nyata para alumni member dari keberhasilan membangun projek impian.
          </p>
        </div>

        <button type="button" onClick={openTestimoniModal} className="btn-emerald shrink-0">
          <Plus className="w-4 h-4" />
          <span>Tambah Testimoni Anda</span>
        </button>
      </div>

      {loading && testimonials.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="surface-card p-6 space-y-4">
              <div className="skeleton-shimmer h-4 w-28 rounded" />
              <div className="space-y-2">
                <div className="skeleton-shimmer h-3.5 w-full rounded" />
                <div className="skeleton-shimmer h-3.5 w-11/12 rounded" />
                <div className="skeleton-shimmer h-3.5 w-3/4 rounded" />
              </div>
              <div className="flex items-center gap-3 pt-2">
                <div className="skeleton-shimmer w-9 h-9 rounded-full" />
                <div className="space-y-1.5 flex-1">
                  <div className="skeleton-shimmer h-3.5 w-28 rounded" />
                  <div className="skeleton-shimmer h-3 w-20 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : testimonials.length === 0 ? (
        <div className="surface-card border-dashed p-12 text-center space-y-3">
          <div className="text-3xl text-amber-400">★</div>
          <h3 className="text-base font-bold" style={{ color: 'var(--text-main)' }}>
            Belum Ada Testimoni
          </h3>
          <p className="text-xs max-w-md mx-auto" style={{ color: 'var(--text-body)' }}>
            Jadilah orang pertama yang membagikan kisah sukses belajar di Academy AI!
          </p>
          <button type="button" onClick={openTestimoniModal} className="btn-emerald !text-xs">
            Tulis Testimoni Pertama
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {testimonials.map((t) => (
            <article
              key={t.id}
              className="surface-card surface-card-hover p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3.5">
                  <div className="flex items-center gap-1 text-amber-400">
                    {Array.from({ length: 5 }).map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-4 h-4 ${idx < t.rating ? 'text-amber-400' : 'opacity-25'}`}
                        fill={idx < t.rating ? 'currentColor' : 'none'}
                      />
                    ))}
                  </div>
                  <span className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {t.tanggal}
                  </span>
                </div>
                <p className="text-[13.5px] leading-relaxed italic" style={{ color: 'var(--text-body)' }}>
                  &ldquo;{t.isi}&rdquo;
                </p>
              </div>

              <div
                className="flex items-center gap-3 pt-3.5"
                style={{ borderTop: '1px solid var(--border-color)' }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getAvatarUrl(t.nama)}
                  alt={t.nama}
                  className="w-9 h-9 rounded-full shrink-0"
                  style={{ border: '1px solid var(--primary)' }}
                />
                <div className="min-w-0">
                  <div className="text-[13px] font-bold truncate" style={{ color: 'var(--text-main)' }}>
                    {t.nama}
                  </div>
                  <div className="text-[11px] font-semibold truncate" style={{ color: 'var(--primary)' }}>
                    {t.profesi}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
