'use client';

import React, { Suspense, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search } from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { ModulCard } from '@/components/lms/ModulCard';
import { ModuleGridSkeleton } from '@/components/ui/Skeletons';
import { isModuleLockedForDemo } from '@/lib/demo';

function ModulCatalogContent() {
  const searchParams = useSearchParams();
  const {
    user,
    catalogModules,
    catalogCategories,
    catalogPagination,
    catalogLoading,
    favoriteTargetIds,
    fetchCatalog,
    openModule,
    toggleFavorite,
  } = usePortal();

  const [activeCategory, setActiveCategory] = useState('Semua Modul');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (searchParams.get('focus') === 'search' && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [searchParams]);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (
        catalogModules.length > 0 &&
        activeCategory === 'Semua Modul' &&
        searchTerm === '' &&
        page === 1
      ) {
        return;
      }
    }

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void fetchCatalog({ category: activeCategory, search: searchTerm, page, limit: 24 });
    }, searchTerm ? 180 : 0);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [activeCategory, searchTerm, page, fetchCatalog]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <div
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wider mb-2"
          style={{
            background: 'var(--primary-subtle)',
            border: '1px solid var(--primary-border)',
            color: 'var(--primary)',
          }}
        >
          Modul Pembelajaran
        </div>
        <h1 className="text-[24px] sm:text-[28px] font-extrabold" style={{ color: 'var(--text-main)' }}>
          Katalog Modul Pembelajaran
        </h1>
        <p className="text-[13.5px] mt-1" style={{ color: 'var(--text-body)' }}>
          Pilih modul kurikulum yang ingin Anda pelajari atau tonton video materinya.
        </p>
      </div>

      <div className="space-y-3">
        <div className="relative">
          <Search
            className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
            style={{ color: 'var(--text-muted)' }}
          />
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
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold border whitespace-nowrap transition-all cursor-pointer"
                style={
                  isActive
                    ? {
                        background: 'var(--primary-subtle)',
                        borderColor: 'var(--primary)',
                        color: 'var(--primary)',
                      }
                    : {
                        background: 'var(--bg-card)',
                        borderColor: 'var(--border-color)',
                        color: 'var(--text-body)',
                      }
                }
              >
                <span>{catName}</span>
                <span className="text-[11px] opacity-80">({count})</span>
              </button>
            );
          })}
        </div>
      </div>

      {catalogLoading && catalogModules.length === 0 ? (
        <ModuleGridSkeleton count={6} />
      ) : catalogModules.length === 0 ? (
        <div className="surface-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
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
              isLocked={isModuleLockedForDemo(user, mod.id, catalogModules)}
              onOpen={openModule}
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
          <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
            Halaman <strong>{page}</strong> dari <strong>{catalogPagination.totalPages}</strong>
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
    <Suspense fallback={<ModuleGridSkeleton count={6} />}>
      <ModulCatalogContent />
    </Suspense>
  );
}
