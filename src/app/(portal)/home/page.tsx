'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpen,
  Bookmark,
  ChevronRight,
  Clock,
  MessageCircle,
  Search,
  Star,
  Zap,
} from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { ModulCard } from '@/components/lms/ModulCard';
import { ModuleGridSkeleton } from '@/components/ui/Skeletons';
import { getUnlockedDemoModuleId, isModuleLockedForDemo } from '@/lib/demo';

export default function HomePage() {
  const {
    user,
    dashboard,
    catalogModules,
    catalogCategories,
    catalogPagination,
    catalogLoading,
    favoriteTargetIds,
    fetchCatalog,
    prefetchModuleDetail,
    openModule,
    openTestimoniModal,
    toggleFavorite,
  } = usePortal();

  const [activeCategory, setActiveCategory] = useState('Semua Modul');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Jika seluruh modul sudah berada di memori (<=50 modul), filter & search berjalan 0ms instan tanpa round-trip API!
  const canFilterLocally =
    catalogModules.length > 0 && catalogPagination.total <= catalogModules.length;

  useEffect(() => {
    if (canFilterLocally) return;
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void fetchCatalog({ category: activeCategory, search: searchTerm, page, limit: 50 });
    }, searchTerm ? 180 : 0);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [canFilterLocally, activeCategory, searchTerm, page, fetchCatalog]);

  const displayedModules = React.useMemo(() => {
    if (!canFilterLocally) return catalogModules;
    const q = searchTerm.trim().toLowerCase();
    return catalogModules.filter((m) => {
      const catMatch =
        activeCategory === 'Semua Modul' ||
        activeCategory === 'Semua' ||
        m.kategori.toLowerCase() === activeCategory.toLowerCase();
      if (!catMatch) return false;
      if (!q) return true;
      return (
        m.judul.toLowerCase().includes(q) ||
        m.deskripsi.toLowerCase().includes(q) ||
        m.kategori.toLowerCase().includes(q) ||
        m.moduleCode.toLowerCase().includes(q) ||
        m.materiList.some((l) => l.judul.toLowerCase().includes(q))
      );
    });
  }, [canFilterLocally, catalogModules, activeCategory, searchTerm]);

  // Pada Mode Demo, arahkan Highlight Card ke modul kategori Umum yang terbuka
  const highlightedMod = React.useMemo(() => {
    if (user.isDemo) {
      const unlockedId = getUnlockedDemoModuleId(catalogModules);
      return catalogModules.find((m) => m.id === unlockedId) || catalogModules[0] || null;
    }
    if (dashboard?.nextMateri) {
      const match = catalogModules.find((m) => m.id === dashboard.nextMateri?.moduleId);
      if (match) return match;
    }
    return catalogModules[0] || null;
  }, [catalogModules, dashboard?.nextMateri, user.isDemo]);

  function handleResumeClick() {
    if (user.isDemo && highlightedMod) {
      openModule(highlightedMod.id);
      return;
    }
    if (dashboard?.nextMateri) {
      openModule(dashboard.nextMateri.moduleId, dashboard.nextMateri.id);
    } else if (highlightedMod) {
      openModule(highlightedMod.id);
    }
  }

  function handleOpenAdminWhatsApp() {
    const phone = dashboard?.adminWhatsapp || '628138262231';
    const text = encodeURIComponent(
      'Halo Admin Mentor Academy AI, saya ingin konsultasi materi pembelajaran.'
    );
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank', 'noopener,noreferrer');
  }

  const totalCompleted = dashboard?.totalSelesai ?? 0;
  const totalLessons = dashboard?.totalMateri ?? 0;
  const percent = dashboard?.persenKelulusan ?? 0;

  return (
    <div className="animate-fade-in space-y-7">
      {/* Hero Greeting + Progres Belajar Mini Pill */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1
            className="text-[24px] sm:text-[28px] font-extrabold leading-tight"
            style={{ color: 'var(--text-main)' }}
          >
            Selamat Datang, <span style={{ color: 'var(--primary)' }}>{user.nama}</span>
          </h1>
          <p className="text-[13.5px] mt-1" style={{ color: 'var(--text-body)' }}>
            Akses seluruh kurikulum modul video &amp; resource pembelajaran Anda di bawah ini.
          </p>
        </div>

        {/* Progress Summary Mini Pill */}
        <div className="surface-card px-4 py-3 flex flex-wrap items-center gap-3.5 shrink-0">
          <div className="text-xs font-semibold" style={{ color: 'var(--text-body)' }}>
            Progres Belajar:{' '}
            <strong style={{ color: 'var(--text-main)' }}>
              {totalCompleted} dari {totalLessons} Materi Selesai
            </strong>
          </div>
          <div className="w-28 h-2 rounded-full overflow-hidden" style={{ background: 'var(--bg-surface)' }}>
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${percent}%`, background: 'var(--primary)' }}
            />
          </div>
          <Link
            href="/dashboard"
            className="text-xs font-bold hover:underline"
            style={{ color: 'var(--primary)' }}
          >
            Detail &rarr;
          </Link>
        </div>
      </div>

      {/* Highlight Learning Card */}
      <section
        className="relative overflow-hidden rounded-[20px] p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-[0_10px_30px_rgba(0,0,0,0.35)]"
        style={{
          background:
            'linear-gradient(135deg, rgba(0, 220, 130, 0.14) 0%, var(--bg-card) 65%)',
          border: '1px solid var(--primary-border)',
        }}
      >
        <div className="relative z-10 min-w-0">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider mb-3"
            style={{
              background: 'var(--primary-subtle)',
              border: '1px solid var(--primary)',
              color: 'var(--primary)',
            }}
          >
            <span>•</span>
            <span>Kurikulum Pembelajaran</span>
            <span>•</span>
            <span>
              {(highlightedMod?.kategori || dashboard?.nextMateri?.moduleKategori || 'UMUM').toUpperCase()}
            </span>
          </div>

          <h2
            className="text-[20px] sm:text-[22px] font-extrabold mb-1.5"
            style={{ color: 'var(--text-main)' }}
          >
            {highlightedMod?.judul || dashboard?.nextMateri?.moduleJudul || 'Mulai Modul Pertama Anda'}
          </h2>
          <p className="text-[13.5px] max-w-2xl mb-3.5" style={{ color: 'var(--text-body)' }}>
            {highlightedMod?.deskripsi ||
              dashboard?.nextMateri?.catatan ||
              'Lanjutkan sesi praktek Anda dari materi terakhir.'}
          </p>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold" style={{ color: 'var(--primary)' }}>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {highlightedMod?.totalDurationLabel || dashboard?.nextMateri?.moduleDurationLabel || '15 Menit'}
            </span>
            <span>•</span>
            <span>
              {highlightedMod
                ? `${highlightedMod.selesaiMateri}/${highlightedMod.totalMateri} Materi Selesai`
                : `${percent}% Selesai`}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResumeClick}
          className="btn-emerald relative z-10 shrink-0"
        >
          <span>Lanjutkan Belajar Sekarang</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </section>

      {/* Quick Access & Resource Hub */}
      <section>
        <div
          className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.06em] mb-3.5"
          style={{ color: 'var(--primary)' }}
        >
          <Zap className="w-4 h-4" />
          <span>Akses Cepat &amp; Resource Hub</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <Link
            href="/modul"
            className="surface-card surface-card-hover px-4 py-3.5 flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-3 text-[13px] font-semibold">
              <BookOpen className="w-4 h-4 shrink-0" style={{ color: 'var(--primary)' }} />
              Kurikulum Pembelajaran
            </span>
            <ArrowUpRight className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          </Link>

          <Link
            href="/favorit"
            className="surface-card surface-card-hover px-4 py-3.5 flex items-center justify-between gap-3"
          >
            <span className="flex items-center gap-3 text-[13px] font-semibold">
              <Bookmark className="w-4 h-4 shrink-0" style={{ color: 'var(--primary)' }} />
              Resource &amp; Template Hub
            </span>
            <ArrowUpRight className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          </Link>

          <button
            type="button"
            onClick={handleOpenAdminWhatsApp}
            className="surface-card surface-card-hover px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
          >
            <span className="flex items-center gap-3 text-[13px] font-semibold">
              <MessageCircle className="w-4 h-4 shrink-0" style={{ color: 'var(--primary)' }} />
              Kontak Admin
            </span>
            <ArrowUpRight className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          </button>

          <button
            type="button"
            onClick={openTestimoniModal}
            className="surface-card surface-card-hover px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
            style={{ borderColor: 'rgba(245, 158, 11, 0.35)', color: '#F59E0B' }}
          >
            <span className="flex items-center gap-3 text-[13px] font-bold">
              <Star className="w-4 h-4 shrink-0" />
              Bagikan Cerita / Testimoni
            </span>
            <ArrowUpRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Catalog Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="text-[20px] font-extrabold" style={{ color: 'var(--text-main)' }}>
              Katalog Modul Pembelajaran
            </h2>
            <span className="badge-info px-2.5 py-0.5 rounded-full text-[11px] font-bold">
              {canFilterLocally ? displayedModules.length : catalogPagination.total} modul ditampilkan
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <div className="relative">
            <Search
              className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--text-muted)' }}
            />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Cari materi, topik, atau keyword..."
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
                  className={`filter-pill ${isActive ? 'filter-pill-active' : ''}`}
                >
                  <span>{catName}</span>
                  <span className="text-[11px] opacity-80">({count})</span>
                </button>
              );
            })}
          </div>
        </div>

        {catalogLoading && displayedModules.length === 0 ? (
          <ModuleGridSkeleton count={6} />
        ) : displayedModules.length === 0 ? (
          <div className="surface-card p-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Tidak ada modul yang cocok dengan filter atau kata kunci pencarian Anda.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {displayedModules.map((mod, idx) => (
              <ModulCard
                key={mod.id}
                module={mod}
                index={(page - 1) * catalogPagination.limit + idx}
                isFavorited={favoriteTargetIds.has(mod.id)}
                isLocked={isModuleLockedForDemo(user, mod.id, catalogModules)}
                onOpen={openModule}
                onPrefetch={prefetchModuleDetail}
                onToggleFavorite={(tipe, targetId, judul, deskripsi) =>
                  void toggleFavorite(tipe, targetId, judul, deskripsi)
                }
              />
            ))}
          </div>
        )}

        {!canFilterLocally && catalogPagination.totalPages > 1 && (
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
      </section>
    </div>
  );
}
