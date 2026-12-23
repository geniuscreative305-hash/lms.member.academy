'use client';

import React from 'react';
import { Bookmark, CheckCircle2, ChevronRight, Circle } from 'lucide-react';
import type { ModuleWithLessons } from '@/types/lms';

interface ModulCardProps {
  module: ModuleWithLessons;
  index: number;
  isFavorited: boolean;
  onOpen: (module: ModuleWithLessons, lessonId?: string) => void;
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
  onOpen,
  onToggleFavorite,
}: ModulCardProps) {
  const padIndex = String(index + 1).padStart(2, '0');
  const previewLessons = module.materiList.slice(0, 3);

  return (
    <article className="surface-card surface-card-hover p-5 flex flex-col justify-between gap-4">
      <div>
        {/* Top Row */}
        <div className="flex items-start justify-between gap-2 mb-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="px-2 py-0.5 rounded bg-[#1E293B] text-sky-400 text-[10px] font-bold uppercase">
              MODUL {padIndex}
            </span>
            <span className="px-2 py-0.5 rounded bg-[#00E599]/10 text-[#00E599] text-[10px] font-bold">
              {module.kategori}
            </span>
            <span className="px-2 py-0.5 rounded bg-white/[0.05] text-slate-400 text-[10px] font-semibold">
              {module.selesaiMateri}/{module.totalMateri} Selesai ({module.persenSelesai}%)
            </span>
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite('Modul', module.id, module.judul, module.deskripsi);
            }}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer shrink-0 ${
              isFavorited
                ? 'text-[#00E599] bg-[#00E599]/10'
                : 'text-slate-500 hover:text-[#00E599] hover:bg-white/[0.04]'
            }`}
            title={isFavorited ? 'Hapus dari Favorit' : 'Simpan ke Favorit'}
            aria-label="Bookmark modul"
          >
            <Bookmark className="w-4 h-4" fill={isFavorited ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Title & Desc */}
        <h3 className="font-heading text-[16px] font-bold text-white leading-snug mb-2">
          {module.judul}
        </h3>
        <p className="text-[12.5px] text-slate-400 leading-relaxed line-clamp-2 mb-4">
          {module.deskripsi || 'Modul pembelajaran kurikulum Academy AI.'}
        </p>

        {/* Lesson Preview Box */}
        <div className="rounded-lg bg-[#0B111D] border border-white/[0.04] p-3">
          <div className="flex items-center justify-between text-[10.5px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            <span>Materi di Modul Ini</span>
            <span>{module.totalMateri} Materi</span>
          </div>
          {previewLessons.length > 0 ? (
            <ul className="space-y-1.5">
              {previewLessons.map((lesson) => (
                <li
                  key={lesson.id}
                  onClick={() => onOpen(module, lesson.id)}
                  className="flex items-center justify-between gap-2 text-[12px] text-slate-300 hover:text-[#00E599] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    {lesson.selesai ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00E599] shrink-0" />
                    ) : (
                      <Circle className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                    )}
                    <span className="truncate">{lesson.judul}</span>
                  </span>
                  <span className="text-[11px] text-slate-500 shrink-0">
                    {lesson.durasi} min
                  </span>
                </li>
              ))}
              {module.materiList.length > 3 && (
                <li className="text-[11px] text-[#00E599]/80 pt-0.5">
                  +{module.materiList.length - 3} materi lainnya
                </li>
              )}
            </ul>
          ) : (
            <div className="text-[11.5px] text-slate-500">Belum ada materi diunggah</div>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-3.5 border-t border-[#1E293B]">
        <span className="text-[12px] text-slate-400">
          {module.totalMateri} Materi • {module.totalDurasi} Menit
        </span>
        <button
          type="button"
          onClick={() => onOpen(module)}
          className="btn-emerald !py-1.5 !px-3 !text-[12px] !rounded-lg"
        >
          <span>Masuk Modul</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </article>
  );
}
