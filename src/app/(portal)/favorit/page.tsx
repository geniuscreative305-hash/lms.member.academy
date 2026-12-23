'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ChevronRight } from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import type { FavoriteItem } from '@/types/lms';

export default function FavoritPage() {
  const { favorites, openPlayerById, toggleFavorite } = usePortal();
  const [filterTab, setFilterTab] = useState<'Semua' | 'Materi' | 'Modul'>('Semua');

  const counts = useMemo(
    () => ({
      all: favorites.length,
      materi: favorites.filter((f) => f.tipe === 'Materi').length,
      modul: favorites.filter((f) => f.tipe === 'Modul').length,
    }),
    [favorites]
  );

  const filtered = useMemo(() => {
    if (filterTab === 'Semua') return favorites;
    return favorites.filter((f) => f.tipe === filterTab);
  }, [favorites, filterTab]);

  function handleOpenFavorite(item: FavoriteItem) {
    if (item.tipe === 'Materi' && item.moduleId) {
      void openPlayerById(item.moduleId, item.targetId);
    } else {
      void openPlayerById(item.targetId);
    }
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00E599]/15 border border-[#00E599]/60 text-[#00E599] text-[10.5px] font-bold uppercase tracking-wider mb-2">
          Item Tersimpan
        </div>
        <h1 className="font-heading text-[24px] sm:text-[28px] font-bold text-white">
          Koleksi Favorit Saya
        </h1>
        <p className="text-[13.5px] text-slate-400 mt-1">
          Akses instan modul dan materi video yang Anda tandai selama belajar.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'Semua', label: `Semua (${counts.all})` },
            { key: 'Materi', label: `Materi / Video (${counts.materi})` },
            { key: 'Modul', label: `Modul (${counts.modul})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterTab(tab.key)}
            className={`px-4 py-1.5 rounded-full text-[12.5px] font-semibold border transition-all cursor-pointer ${
              filterTab === tab.key
                ? 'bg-[#00E599]/10 border-[#00E599] text-[#00E599]'
                : 'bg-[#0F172A] border-[#1E293B] text-slate-400 hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card border-dashed p-12 text-center">
          <div className="w-12 h-12 rounded-xl bg-[#00E599]/10 text-[#00E599] flex items-center justify-center mx-auto mb-3.5">
            <Bookmark className="w-6 h-6" />
          </div>
          <h3 className="font-heading text-[16px] font-bold text-white mb-1.5">
            Belum Ada Item Tersimpan
          </h3>
          <p className="text-[13px] text-slate-400 max-w-md mx-auto mb-5">
            Tandai modul atau video materi dengan ikon bookmark untuk menyimpannya di halaman ini.
          </p>
          <Link href="/modul" className="btn-outline-emerald !py-2 !px-4 !text-xs">
            Buka Katalog Modul Belajar
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="surface-card surface-card-hover p-5 flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-0.5 rounded bg-[#00E599]/10 text-[#00E599] text-[10.5px] font-bold">
                    {item.tipe}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void toggleFavorite(
                        item.tipe === 'Materi' ? 'Materi' : 'Modul',
                        item.targetId,
                        item.judul,
                        item.deskripsi
                      )
                    }
                    className="p-1.5 rounded-lg text-[#00E599] bg-[#00E599]/10 hover:bg-red-500/15 hover:text-red-400 transition-colors cursor-pointer"
                    title="Hapus dari Favorit"
                    aria-label="Hapus dari favorit"
                  >
                    <Bookmark className="w-4 h-4" fill="currentColor" />
                  </button>
                </div>

                <h3 className="font-heading text-[16px] font-bold text-white mb-1.5 leading-snug">
                  {item.judul}
                </h3>
                <p className="text-[12.5px] text-slate-400 line-clamp-3">
                  {item.deskripsi || `Tersimpan pada ${item.tanggal}`}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3.5 border-t border-[#1E293B]">
                <span className="text-xs text-slate-500">{item.tanggal}</span>
                <button
                  type="button"
                  onClick={() => handleOpenFavorite(item)}
                  className="btn-emerald !py-1.5 !px-3 !text-xs !rounded-lg"
                >
                  <span>Buka Materi</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
