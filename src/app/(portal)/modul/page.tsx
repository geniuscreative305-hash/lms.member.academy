'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { ModulCard } from '@/components/lms/ModulCard';

function ModulCatalogContent() {
  const searchParams = useSearchParams();
  const {
    catalogModules,
    catalogCategories,
    catalogPagination,
    favoriteTargetIds,
    fetchCatalog,
    openPlayer,
    toggleFavorite,
  } = usePortal();

  const [activeCategory, setActiveCategory] = useState('Semua Modul');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (searchParams.get('focus') === 'search' && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [searchParams]);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void fetchCatalog({ category: activeCategory, search: searchTerm, page, limit: 12 });
    }, 220);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [activeCategory, searchTerm, page, fetchCatalog]);

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00E599]/15 border border-[#00E599]/60 text-[#00E599] text-[10.5px] font-bold uppercase tracking-wider mb-2">
          Modul Pembelajaran
        </div>
        <h1 className="font-heading text-[24px] sm:text-[28px] font-bold text-white">
          Katalog Modul Pembelajaran
        </h1>
        <p className="text-[13.5px] text-slate-400 mt-1">
          Pilih modul kurikulum yang ingin Anda pelajari atau tonton video materinya.
        </p>
      </div>

      {/* Search & Category Pills */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={inputRef}
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Cari modul atau materi..."
            className="input-dark !pl-11"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {Object.entries(catalogCategories).map(([catName, count]) => {
            const isActive = catName === activeCategory;
            return (
              <button
                key={catName}
                type="button"
                onClick={() => {
                  setActiveCategory(catName);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border whitespace-nowrap transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#00E599]/10 border-[#00E599] text-[#00E599]'
                    : 'bg-[#0F172A] border-[#1E293B] text-slate-400 hover:text-white hover:border-slate-600'
                }`}
              >
                <span>{catName}</span>
                <span className="px-1.5 py-0.2 rounded-full bg-white/[0.08] text-[10px]">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {catalogModules.length === 0 ? (
        <div className="surface-card p-10 text-center text-slate-400 text-sm">
          Tidak ada modul yang cocok dengan pencarian Anda.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {catalogModules.map((mod, idx) => (
            <ModulCard
              key={mod.id}
              module={mod}
              index={(page - 1) * catalogPagination.limit + idx}
              isFavorited={favoriteTargetIds.has(mod.id)}
              onOpen={openPlayer}
              onToggleFavorite={(tipe, targetId, judul, deskripsi) =>
                void toggleFavorite(tipe, targetId, judul, deskripsi)
              }
            />
          ))}
        </div>
      )}

      {catalogPagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="btn-outline !py-1.5 !px-3.5 !text-xs"
          >
            Sebelumnya
          </button>
          <span className="text-xs text-slate-400">
            Halaman <strong className="text-white">{page}</strong> dari{' '}
            <strong className="text-white">{catalogPagination.totalPages}</strong>
          </span>
          <button
            type="button"
            disabled={page >= catalogPagination.totalPages}
            onClick={() => setPage((p) => Math.min(catalogPagination.totalPages, p + 1))}
            className="btn-outline !py-1.5 !px-3.5 !text-xs"
          >
            Berikutnya
          </button>
        </div>
      )}
    </div>
  );
}

export default function ModulPage() {
  return (
    <Suspense
      fallback={<div className="text-sm text-slate-400 py-10">Memuat katalog modul...</div>}
    >
      <ModulCatalogContent />
    </Suspense>
  );
}
