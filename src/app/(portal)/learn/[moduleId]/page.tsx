'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  List,
  Lock,
} from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { RichContentView } from '@/components/lms/RichContentView';
import { isModuleLockedForDemo } from '@/lib/demo';
import { useToast } from '@/components/ui/ToastProvider';

function LearnPlayerInner() {
  const params = useParams<{ moduleId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { showToast } = useToast();

  const {
    user,
    catalogModules,
    favoriteTargetIds,
    fetchCatalog,
    toggleLessonComplete,
    toggleFavorite,
    saveCodeSnippet,
    openLockedModal,
  } = usePortal();

  const moduleId = params?.moduleId ? decodeURIComponent(params.moduleId) : '';
  const requestedLessonId = searchParams.get('lesson') || '';

  const [activeLessonIdx, setActiveLessonIdx] = useState(0);
  const [toggling, setToggling] = useState(false);

  // Pastikan katalog termuat saat membuka /learn/[moduleId] langsung
  useEffect(() => {
    if (catalogModules.length === 0) {
      void fetchCatalog({ limit: 50 });
    }
  }, [catalogModules.length, fetchCatalog]);

  const currentModIdx = useMemo(
    () => catalogModules.findIndex((m) => m.id === moduleId),
    [catalogModules, moduleId]
  );

  const currentModule = currentModIdx >= 0 ? catalogModules[currentModIdx] : null;
  const isLocked = currentModule
    ? isModuleLockedForDemo(user, currentModule.id, catalogModules)
    : false;

  // Tentukan materi awal (parameter ?lesson=... atau materi belum selesai pertama)
  useEffect(() => {
    if (!currentModule || currentModule.materiList.length === 0) return;
    if (requestedLessonId) {
      const idx = currentModule.materiList.findIndex((l) => l.id === requestedLessonId);
      if (idx >= 0) {
        setActiveLessonIdx(idx);
        return;
      }
    }
    const firstIncomplete = currentModule.materiList.findIndex((l) => !l.selesai);
    setActiveLessonIdx(firstIncomplete >= 0 ? firstIncomplete : 0);
  }, [currentModule?.id, requestedLessonId]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!currentModule) {
    return (
      <div className="surface-card p-10 text-center space-y-4">
        <p className="text-sm" style={{ color: 'var(--text-body)' }}>
          Memuat modul pembelajaran...
        </p>
        <button type="button" onClick={() => router.push('/modul')} className="btn-outline !text-xs">
          Kembali ke Katalog Modul
        </button>
      </div>
    );
  }

  if (isLocked) {
    return (
      <div className="surface-card p-10 text-center space-y-4 max-w-lg mx-auto mt-6">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto">
          <Lock className="w-7 h-7" />
        </div>
        <h2 className="text-xl font-extrabold" style={{ color: 'var(--text-main)' }}>
          Modul Terkunci (Khusus Member Resmi)
        </h2>
        <p className="text-sm" style={{ color: 'var(--text-body)' }}>
          Pada Mode Demo Sandbox, hanya 1 modul kategori Umum yang terbuka untuk uji coba. Silakan
          daftar sebagai Member resmi untuk mengakses seluruh kurikulum.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <button type="button" onClick={openLockedModal} className="btn-emerald">
            Daftar Member Sekarang
          </button>
          <button type="button" onClick={() => router.push('/modul')} className="btn-outline">
            Kembali ke Katalog
          </button>
        </div>
      </div>
    );
  }

  const lessons = currentModule.materiList || [];
  const activeLesson = lessons[activeLessonIdx] || lessons[0] || null;
  const isModFav = favoriteTargetIds.has(currentModule.id);

  function goToLessonIndex(nextIdx: number) {
    setActiveLessonIdx(nextIdx);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function handleCompleteAndAdvance() {
    if (!currentModule || !activeLesson || toggling) return;
    setToggling(true);
    try {
      const nowDone = await toggleLessonComplete(currentModule.id, activeLesson.id);
      if (nowDone && activeLessonIdx < lessons.length - 1) {
        setTimeout(() => goToLessonIndex(activeLessonIdx + 1), 350);
      }
    } finally {
      setToggling(false);
    }
  }

  function handleNextLesson() {
    if (activeLessonIdx < lessons.length - 1) {
      goToLessonIndex(activeLessonIdx + 1);
      return;
    }
    if (currentModIdx >= 0 && currentModIdx < catalogModules.length - 1) {
      const nextMod = catalogModules[currentModIdx + 1];
      if (!isModuleLockedForDemo(user, nextMod.id, catalogModules)) {
        showToast(`Melanjutkan ke modul berikutnya: ${nextMod.judul}`, 'info');
        router.push(`/learn/${encodeURIComponent(nextMod.id)}`);
        return;
      }
    }
    showToast('Selamat! Anda telah mencapai materi terakhir.', 'info');
  }

  function handlePrevLesson() {
    if (activeLessonIdx > 0) {
      goToLessonIndex(activeLessonIdx - 1);
      return;
    }
    if (currentModIdx > 0) {
      const prevMod = catalogModules[currentModIdx - 1];
      if (!isModuleLockedForDemo(user, prevMod.id, catalogModules)) {
        const lastLesson = prevMod.materiList[prevMod.materiList.length - 1];
        const q = lastLesson ? `?lesson=${encodeURIComponent(lastLesson.id)}` : '';
        router.push(`/learn/${encodeURIComponent(prevMod.id)}${q}`);
      }
    }
  }

  return (
    <div className="animate-fade-in space-y-5">
      {/* Top Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => router.push('/modul')}
          className="inline-flex items-center gap-2 text-xs font-semibold px-3.5 py-2 rounded-xl transition-colors cursor-pointer"
          style={{
            background: 'var(--bg-card)',
            border: '1px solid var(--border-color)',
            color: 'var(--text-body)',
          }}
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Daftar Modul</span>
        </button>

        <span
          className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider"
          style={{
            background: 'var(--primary-subtle)',
            border: '1px solid var(--primary-border)',
            color: 'var(--primary)',
          }}
        >
          {currentModule.badgeText} • {currentModule.kategori}
        </span>
      </div>

      {/* Lesson Title & Top Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1
          className="text-[20px] sm:text-[24px] font-extrabold leading-snug"
          style={{ color: 'var(--text-main)' }}
        >
          {activeLesson ? activeLesson.judul : currentModule.judul}
        </h1>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() =>
              void toggleFavorite(
                'Modul',
                currentModule.id,
                currentModule.judul,
                currentModule.deskripsi
              )
            }
            className={isModFav ? 'btn-outline-emerald !py-2 !px-3.5' : 'btn-outline !py-2 !px-3.5'}
          >
            <Bookmark className="w-4 h-4" fill={isModFav ? 'currentColor' : 'none'} />
            <span>{isModFav ? 'Tersimpan' : 'Simpan'}</span>
          </button>

          {activeLesson && (
            <button
              type="button"
              disabled={toggling}
              onClick={() => void handleCompleteAndAdvance()}
              className={
                activeLesson.selesai ? 'btn-outline-emerald !py-2 !px-4' : 'btn-emerald !py-2 !px-4'
              }
            >
              <Check className="w-4 h-4" />
              <span>
                {toggling
                  ? 'Menyimpan...'
                  : activeLesson.selesai
                    ? 'Selesai Dipelajari ✓'
                    : 'Tandai Selesai & Lanjut'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Split-Screen Course Player Container */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Main Lesson Content Card */}
        <div className="lg:col-span-8 surface-card p-5 sm:p-7 space-y-6">
          {activeLesson ? (
            <RichContentView
              content={activeLesson.content || activeLesson.catatan || currentModule.richContent}
              mediaUrl={activeLesson.urlSumber}
              mediaType={activeLesson.tipeSumber}
              moduleTitle={currentModule.judul}
              onSaveSnippet={saveCodeSnippet}
            />
          ) : (
            <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              Modul ini belum memiliki materi.
            </div>
          )}

          {/* Bottom Navigation Bar */}
          <div
            className="pt-5 flex flex-wrap items-center justify-between gap-3"
            style={{ borderTop: '1px solid var(--border-color)' }}
          >
            <button
              type="button"
              onClick={handlePrevLesson}
              className="btn-outline !py-2 !px-3.5 !text-xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Materi Sebelumnya</span>
            </button>

            {activeLesson && (
              <button
                type="button"
                disabled={toggling}
                onClick={() => void handleCompleteAndAdvance()}
                className={
                  activeLesson.selesai
                    ? 'btn-outline-emerald !py-2 !px-4 !text-xs'
                    : 'btn-emerald !py-2 !px-4 !text-xs'
                }
              >
                <Check className="w-4 h-4" />
                <span>
                  {activeLesson.selesai ? 'Selesai Dipelajari ✓' : 'Selesai & Lanjut'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleNextLesson}
              className="btn-outline !py-2 !px-3.5 !text-xs"
            >
              <span>Materi Berikutnya</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right: Curriculum Sidebar (Hanya Modul Aktif) */}
        <aside className="lg:col-span-4 surface-card overflow-hidden lg:sticky lg:top-[88px]">
          <div
            className="px-4 py-3.5 flex items-center justify-between gap-2"
            style={{
              background: 'var(--bg-surface)',
              borderBottom: '1px solid var(--border-color)',
            }}
          >
            <div className="flex items-center gap-2 font-bold text-[13.5px]">
              <List className="w-4 h-4" style={{ color: 'var(--primary)' }} />
              <span>Kurikulum Kelas</span>
            </div>
            <span
              className="px-2.5 py-0.5 rounded-full text-[11px] font-bold"
              style={{
                background: 'var(--primary-subtle)',
                color: 'var(--primary)',
              }}
            >
              {currentModule.selesaiMateri}/{currentModule.totalMateri} Selesai (
              {currentModule.persenSelesai}%)
            </span>
          </div>

          <div className="max-h-[540px] overflow-y-auto divide-y divide-white/[0.05]">
            {lessons.map((lesson, idx) => {
              const isCurrent = idx === activeLessonIdx;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => goToLessonIndex(idx)}
                  className="w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer"
                  style={
                    isCurrent
                      ? {
                          background: 'var(--primary-subtle)',
                          borderLeft: '3px solid var(--primary)',
                        }
                      : undefined
                  }
                >
                  <span className="mt-0.5 shrink-0">
                    {lesson.selesai ? (
                      <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--primary)' }} />
                    ) : (
                      <span
                        className="w-4 h-4 rounded-full inline-block border-2"
                        style={{
                          borderColor: isCurrent ? 'var(--primary)' : 'var(--text-muted)',
                        }}
                      />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className="text-[13px] leading-snug"
                      style={{
                        color: isCurrent ? 'var(--text-main)' : 'var(--text-body)',
                        fontWeight: isCurrent ? 700 : 500,
                      }}
                    >
                      {lesson.judul}
                    </div>
                    <div className="text-[11px] mt-1" style={{ color: 'var(--text-muted)' }}>
                      {lesson.durationLabel || `${lesson.durasi} min`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}

export default function LearnPage() {
  return (
    <Suspense
      fallback={
        <div className="py-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
          Menyiapkan ruang belajar...
        </div>
      }
    >
      <LearnPlayerInner />
    </Suspense>
  );
}
