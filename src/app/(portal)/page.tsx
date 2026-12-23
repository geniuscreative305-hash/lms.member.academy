'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  Clock,
  FolderOpen,
  MessageCircle,
  Search,
  Star,
  Zap,
} from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { ModulCard } from '@/components/lms/ModulCard';

export default function HomePage() {
  const {
    user,
    dashboard,
    catalogModules,
    catalogCategories,
    catalogPagination,
    favoriteTargetIds,
    fetchCatalog,
    openPlayer,
    openPlayerById,
    openTestimoniModal,
    toggleFavorite,
  } = usePortal();

  const [activeCategory, setActiveCategory] = useState('Semua Modul');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const shortName = (user.nama || user.username || 'Member').trim().split(/\s+/)[0];

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      void fetchCatalog({ category: activeCategory, search: searchTerm, page, limit: 12 });
    }, 220);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [activeCategory, searchTerm, page, fetchCatalog]);

  function handleResumeClick() {
    if (dashboard?.nextMateri) {
      void openPlayerById(dashboard.nextMateri.moduleId, dashboard.nextMateri.id);
    } else if (catalogModules.length > 0) {
      openPlayer(catalogModules[0]);
    }
  }

  function handleOpenAdminWhatsApp() {
    const phone = dashboard?.adminWhatsapp || '6281234567890';
    const text = encodeURIComponent(
      'Halo Admin Mentor Academy AI, saya ingin konsultasi materi pembelajaran.'
    );
    window.open(`https://wa.me/${phone}?text=${text}`, '_blank', 'noopener,noreferrer');
  }

  return (
    <div className="animate-fade-in space-y-7">
      {/* Welcome Header */}
      <div>
        <h1 className="font-heading text-[24px] sm:text-[28px] font-bold text-white leading-tight">
          Selamat Datang, <span className="text-[#00E599]">{shortName}</span>
        </h1>
        <p className="text-[13.5px] text-slate-400 mt-1">
          Akses seluruh kurikulum modul video & resource pembelajaran privat Anda di bawah ini.
        </p>
      </div>

      {/* Hero Card: Lanjutkan Belajar */}
      <section className="relative overflow-hidden rounded-[20px] border border-[#00E599]/30 p-6 sm:p-7 bg-gradient-to-br from-[#064E3B]/45 via-[#0F172A]/95 to-[#0F172A] shadow-[0_10px_30px_rgba(0,0,0,0.45)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div
          className="pointer-events-none absolute -top-24 -right-12 w-72 h-72 rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(0, 229, 153, 0.16) 0%, transparent 70%)',
          }}
        />
        <div className="relative z-10 min-w-0">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00E599]/15 border border-[#00E599] text-[#00E599] text-[11px] font-bold uppercase tracking-wider mb-3">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00E599] shadow-[0_0_6px_#00E599]" />
            <span>Lanjutkan Belajar</span>
            <span>•</span>
            <span>{dashboard?.nextMateri?.moduleKategori || 'Kurikulum Academy AI'}</span>
          </div>

          <h2 className="font-heading text-[20px] sm:text-[22px] font-bold text-white mb-1.5">
            {dashboard?.nextMateri?.judul || 'Mulai Modul Pertama Anda'}
          </h2>
          <p className="text-[13.5px] text-slate-300 max-w-2xl mb-3.5">
            {dashboard?.nextMateri?.catatan ||
              'Lanjutkan sesi praktek membangun aplikasi AI Anda dari materi terakhir.'}
          </p>

          <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-[#00E599]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              {dashboard?.nextMateri?.durasi ?? 0} Menit
            </span>
            <span>•</span>
            <span>
              Progres Global: {dashboard?.persenKelulusan ?? 0}% ({dashboard?.totalSelesai ?? 0}/
              {dashboard?.totalMateri ?? 0} Materi)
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

      {/* Quick Access Hub */}
      <section>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.06em] text-[#00E599] mb-3.5">
          <Zap className="w-4 h-4" />
          <span>Akses Cepat & Resource Hub</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
          <Link
            href="/modul"
            className="rounded-xl bg-[#0F172A]/80 border border-[#1E293B] hover:border-[#00E599] hover:bg-[#00E599]/[0.06] px-4 py-3.5 flex items-center justify-between gap-3 transition-all"
          >
            <span className="flex items-center gap-3 text-[13px] font-semibold text-white">
              <FolderOpen className="w-4 h-4 text-[#00E599] shrink-0" />
              Resource & Template Hub
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-500" />
          </Link>

          <Link
            href="/dashboard"
            className="rounded-xl bg-[#0F172A]/80 border border-[#1E293B] hover:border-[#00E599] hover:bg-[#00E599]/[0.06] px-4 py-3.5 flex items-center justify-between gap-3 transition-all"
          >
            <span className="flex items-center gap-3 text-[13px] font-semibold text-white">
              <BookOpen className="w-4 h-4 text-[#00E599] shrink-0" />
              Analitik & Kalender Belajar
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-500" />
          </Link>

          <button
            type="button"
            onClick={handleOpenAdminWhatsApp}
            className="rounded-xl bg-[#0F172A]/80 border border-[#1E293B] hover:border-[#00E599] hover:bg-[#00E599]/[0.06] px-4 py-3.5 flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
          >
            <span className="flex items-center gap-3 text-[13px] font-semibold text-white">
              <MessageCircle className="w-4 h-4 text-[#00E599] shrink-0" />
              Kontak Admin Mentor
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={openTestimoniModal}
            className="rounded-xl bg-[#0F172A]/80 border border-[#1E293B] hover:border-[#00E599] hover:bg-[#00E599]/[0.06] px-4 py-3.5 flex items-center justify-between gap-3 transition-all text-left cursor-pointer"
          >
            <span className="flex items-center gap-3 text-[13px] font-semibold text-white">
              <Star className="w-4 h-4 text-[#00E599] shrink-0" />+ Bagikan Cerita / Testimoni
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-500" />
          </button>
        </div>
      </section>

      {/* Catalog Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <h2 className="font-heading text-[20px] font-bold text-white">
              Katalog Modul Pembelajaran
            </h2>
            <span className="px-2.5 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/50 text-sky-300 text-[11px] font-bold">
              {catalogPagination.total} Modul
            </span>
          </div>
        </div>

        {/* Search & Category Pills */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Cari materi, topik, atau kata kunci..."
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

        {/* Modul Grid */}
        {catalogModules.length === 0 ? (
          <div className="surface-card p-10 text-center text-slate-400 text-sm">
            Tidak ada modul yang cocok dengan filter atau kata kunci pencarian Anda.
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

        {/* Backend Pagination Controls */}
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
      </section>
    </div>
  );
}
