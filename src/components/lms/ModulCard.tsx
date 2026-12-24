'use client';

import React from 'react';
import { Bookmark, CheckCircle2, ChevronRight, Circle, Clock, Lock } from 'lucide-react';
import type { ModuleWithLessons } from '@/types/lms';

interface ModulCardProps {
  module: ModuleWithLessons;
  index: number;
  isFavorited: boolean;
  isLocked?: boolean;
  onOpen: (moduleId: string, lessonId?: string) => void;
  onPrefetch?: (moduleId: string) => void;
  onToggleFavorite: (
    tipe: 'Modul' | 'Materi',
    targetId: string,
    judul: string,
    deskripsi: string
  ) => void;
}

export function ModulCard({
  module,
  index,
  isFavorited,
  isLocked = false,
  onOpen,
  onPrefetch,
  onToggleFavorite,
}: ModulCardProps) {
  const badgeLabel = module.badgeText || `MODUL ${String(index + 1).padStart(2, '0')}`;
  const previewLessons = module.materiList.slice(0, 3);

  function triggerPrefetch() {
    if (!isLocked && onPrefetch) {
      onPrefetch(module.id);
    }
  }

  return (
    <article
      onMouseEnter={triggerPrefetch}
      onFocus={triggerPrefetch}
      className={`surface-card surface-card-hover p-5 flex flex-col justify-between gap-4 ${
        isLocked ? 'opacity-80' : ''
      }`}
    >
      <div>
        {/* Top Row */}
        <div className="flex items-start justify-between gap-2 mb-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="badge-info px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide">
              {badgeLabel}
            </span>
            <span className="badge-brand px-2 py-0.5 rounded-md text-[10px] font-bold">
              {module.kategori}
            </span>
            {isLocked && (
              <span className="badge-warning inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold">
                <Lock className="w-2.5 h-2.5" />
                Khusus Member
              </span>
            )}
            <span className="badge-neutral px-2 py-0.5 rounded-md text-[10px] font-semibold">
              {module.selesaiMateri}/{module.totalMateri} Selesai ({module.persenSelesai}%)
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite('Modul', module.id, module.judul, module.deskripsi);
            }}
            className="p-1.5 rounded-lg transition-colors cursor-pointer shrink-0"
            style={
              isFavorited
                ? { color: 'var(--primary)', background: 'var(--primary-subtle)' }
                : { color: 'var(--text-muted)' }
            }
            title={isFavorited ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
            aria-label="Bookmark modul"
          >
            <Bookmark className="w-4 h-4" fill={isFavorited ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Title & Desc */}
        <h3
          className="text-[15.5px] font-extrabold leading-snug mb-2"
          style={{ color: 'var(--text-main)' }}
        >
          {module.judul}
        </h3>
        <p className="text-[12.5px] leading-relaxed line-clamp-2 mb-4" style={{ color: 'var(--text-body)' }}>
          {module.deskripsi || 'Modul pembelajaran kurikulum Academy AI.'}
        </p>

        {/* Lesson Preview Box */}
        <div
          className="rounded-xl p-3"
          style={{ background: 'var(--bg-surface)', border: '1px solid var(--border-color)' }}
        >
          <div
            className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider mb-2"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>Materi di Modul Ini</span>
            <span>{module.totalMateri} Materi</span>
          </div>
          {previewLessons.length > 0 ? (
            <ul className="space-y-1.5">
              {previewLessons.map((lesson) => (
                <li
                  key={lesson.id}
                  onClick={() => onOpen(module.id, lesson.id)}
                  className="flex items-center justify-between gap-2 text-[12px] transition-colors cursor-pointer hover:opacity-85"
                  style={{ color: lesson.selesai ? 'var(--primary)' : 'var(--text-body)' }}
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {lesson.selesai ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--primary)' }} />
                    ) : (
                      <Circle className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--text-muted)' }} />
                    )}
                    <span className="truncate">{lesson.judul}</span>
                  </span>
                  <span className="text-[11px] shrink-0" style={{ color: 'var(--text-muted)' }}>
                    {lesson.durationLabel || `${lesson.durasi} min`}
                  </span>
                </li>
              ))}
              {module.materiList.length > 3 && (
                <li className="text-[11px] pt-0.5 font-semibold" style={{ color: 'var(--primary)' }}>
                  +{module.materiList.length - 3} materi lainnya
                </li>
              )}
            </ul>
          ) : (
            <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
              Belum ada materi diunggah
            </div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div
        className="flex items-center justify-between pt-3.5"
        style={{ borderTop: '1px solid var(--border-color)' }}
      >
        <span className="inline-flex items-center gap-1.5 text-[12px]" style={{ color: 'var(--text-muted)' }}>
          <Clock className="w-3.5 h-3.5" />
          {module.totalDurationLabel || `${module.totalDurasi} Menit`}
        </span>

        {isLocked ? (
          <button
            type="button"
            onClick={() => onOpen(module.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-bold bg-amber-500/15 border border-amber-500/30 text-amber-400 hover:bg-amber-500/25 transition-colors cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Terkunci (Member Only)</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onOpen(module.id)}
            className="btn-emerald !py-1.5 !px-3 !text-[12px] !rounded-lg"
          >
            <span>Masuk Modul</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </article>
  );
}
