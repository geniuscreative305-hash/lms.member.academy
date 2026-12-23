'use client';

import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  FileText,
  Play,
  X,
} from 'lucide-react';
import type { LessonItem, ModuleWithLessons } from '@/types/lms';
import { getMediaFileKind, toDrivePreviewUrl, toYouTubeEmbedUrl } from '@/lib/media';

interface MediaPlayerModalProps {
  open: boolean;
  module: ModuleWithLessons | null;
  activeLessonId: string | null;
  favoriteIds: Set<string>;
  onSelectLesson: (lessonId: string) => void;
  onToggleComplete: (moduleId: string, lessonId: string) => Promise<void>;
  onToggleFavorite: (
    tipe: 'Modul' | 'Materi',
    targetId: string,
    judul: string,
    deskripsi: string
  ) => Promise<void>;
  onClose: () => void;
}

export function MediaPlayerModal({
  open,
  module,
  activeLessonId,
  favoriteIds,
  onSelectLesson,
  onToggleComplete,
  onToggleFavorite,
  onClose,
}: MediaPlayerModalProps) {
  const [toggling, setToggling] = useState(false);

  const activeLesson: LessonItem | null = useMemo(() => {
    if (!module || module.materiList.length === 0) return null;
    if (activeLessonId) {
      const found = module.materiList.find((l) => l.id === activeLessonId);
      if (found) return found;
    }
    return module.materiList[0];
  }, [module, activeLessonId]);

  if (!open || !module || !activeLesson) return null;

  const ytEmbed =
    activeLesson.tipeSumber === 'YouTube' ||
    activeLesson.urlSumber.includes('youtube.com') ||
    activeLesson.urlSumber.includes('youtu.be')
      ? toYouTubeEmbedUrl(activeLesson.urlSumber)
      : null;

  const isDrive =
    activeLesson.tipeSumber === 'DriveFile' ||
    activeLesson.urlSumber.includes('drive.google.com');

  const fileKind = getMediaFileKind(activeLesson.urlSumber);
  const isStorage = activeLesson.tipeSumber === 'StorageFile' || Boolean(activeLesson.storagePath);
  const isLessonFav = favoriteIds.has(activeLesson.id);

  async function handleCompleteClick() {
    if (!module || !activeLesson || toggling) return;
    setToggling(true);
    try {
      await onToggleComplete(module.id, activeLesson.id);
    } finally {
      setToggling(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/85 backdrop-blur-md p-3 sm:p-5"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-[20px] bg-[#0F172A] border border-[#1E293B] shadow-[0_24px_60px_rgba(0,0,0,0.75)] overflow-hidden animate-fade-in">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#1E293B] bg-[#0B111D]/70">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded bg-[#1E293B] text-sky-400 text-[10px] font-bold uppercase">
                {module.kategori} • {module.moduleCode}
              </span>
              <span className="px-2 py-0.5 rounded bg-[#00E599]/10 text-[#00E599] text-[10px] font-bold">
                {module.selesaiMateri}/{module.totalMateri} Selesai
              </span>
            </div>
            <h3 className="text-[16px] sm:text-[18px] font-bold text-white leading-snug">
              {activeLesson.judul}
            </h3>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                onToggleFavorite(
                  'Materi',
                  activeLesson.id,
                  activeLesson.judul,
                  activeLesson.catatan || module.judul
                )
              }
              title={isLessonFav ? 'Hapus materi dari favorit' : 'Simpan materi ke favorit'}
              className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                isLessonFav
                  ? 'bg-[#00E599]/15 border-[#00E599]/50 text-[#00E599]'
                  : 'bg-[#0F172A] border-[#1E293B] text-slate-400 hover:text-[#00E599]'
              }`}
            >
              <Bookmark className="w-4 h-4" fill={isLessonFav ? 'currentColor' : 'none'} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-[#0F172A] border border-[#1E293B] text-slate-400 hover:text-white transition-colors cursor-pointer"
              aria-label="Tutup player"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Media & Notes Column */}
          <div className="lg:col-span-8 flex flex-col gap-4">
            {ytEmbed ? (
              <div className="w-full aspect-video bg-black rounded-xl overflow-hidden border border-[#1E293B]">
                <iframe
                  key={ytEmbed}
                  src={ytEmbed}
                  title={activeLesson.judul}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : isStorage && fileKind === 'video' ? (
              <div className="w-full aspect-video bg-black rounded-xl overflow-hidden border border-[#1E293B]">
                <video
                  key={activeLesson.urlSumber}
                  src={activeLesson.urlSumber}
                  controls
                  className="w-full h-full"
                />
              </div>
            ) : isStorage && fileKind === 'image' ? (
              <div className="w-full rounded-xl overflow-hidden border border-[#1E293B] bg-[#0B111D] p-3 flex justify-center">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeLesson.urlSumber}
                  alt={activeLesson.judul}
                  className="max-h-[420px] object-contain rounded-lg"
                />
              </div>
            ) : (isStorage && fileKind === 'pdf') || isDrive ? (
              <div className="flex flex-col gap-2">
                <div className="w-full aspect-video bg-black rounded-xl overflow-hidden border border-[#1E293B]">
                  <iframe
                    key={activeLesson.urlSumber}
                    src={isDrive ? toDrivePreviewUrl(activeLesson.urlSumber) : activeLesson.urlSumber}
                    title={activeLesson.judul}
                    className="w-full h-full border-0"
                  />
                </div>
                <div className="flex justify-end">
                  <a
                    href={activeLesson.urlSumber}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-outline-emerald !py-1.5 !px-3 !text-xs"
                  >
                    <span>Buka di Tab Baru / Unduh</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-[#0B111D] border border-[#1E293B] p-8 text-center">
                <div className="w-12 h-12 rounded-xl bg-[#00E599]/10 text-[#00E599] flex items-center justify-center mx-auto mb-3">
                  <FileText className="w-6 h-6" />
                </div>
                <h4 className="text-[15px] font-bold text-white mb-1.5">
                  Resource Dokumen / Tautan Pembelajaran
                </h4>
                <p className="text-[12.5px] text-slate-400 mb-4 max-w-md mx-auto">
                  Klik tombol di bawah untuk membuka atau mengunduh dokumen referensi materi ini.
                </p>
                {activeLesson.urlSumber ? (
                  <a
                    href={activeLesson.urlSumber}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-emerald !py-2 !px-4 !text-xs"
                  >
                    <span>Buka Tautan Materi</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                ) : (
                  <span className="text-xs text-slate-500">URL materi belum tersedia.</span>
                )}
              </div>
            )}

            {/* Status & Complete Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#00E599]/15 text-[#00E599] border border-[#00E599]/30">
                  <Clock className="w-3.5 h-3.5" />
                  {activeLesson.durasi} Menit
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${
                    activeLesson.selesai
                      ? 'bg-[#00E599]/15 text-[#00E599] border-[#00E599]/30'
                      : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                  }`}
                >
                  {activeLesson.selesai ? 'Sudah Selesai' : 'Belum Selesai'}
                </span>
              </div>

              <button
                type="button"
                disabled={toggling}
                onClick={handleCompleteClick}
                className={activeLesson.selesai ? 'btn-outline !py-2 !px-4' : 'btn-emerald !py-2 !px-4'}
              >
                {toggling ? (
                  'Menyimpan...'
                ) : activeLesson.selesai ? (
                  <>
                    <X className="w-4 h-4" />
                    <span>Batal Selesai</span>
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Tandai Sudah Selesai</span>
                  </>
                )}
              </button>
            </div>

            {/* Notes */}
            <div className="rounded-xl bg-[#0B111D] border border-[#1E293B] p-4">
              <div className="text-[12.5px] font-bold text-[#00E599] mb-1.5">Catatan Materi</div>
              <p className="text-[13px] text-slate-300 leading-relaxed whitespace-pre-line">
                {activeLesson.catatan ||
                  'Ikuti materi video atau pelajari dokumen panduan di atas hingga selesai, lalu tandai selesai untuk memperbarui kalender belajar Anda.'}
              </p>
            </div>
          </div>

          {/* Playlist Episode Column */}
          <div className="lg:col-span-4 flex flex-col rounded-xl bg-[#0B111D] border border-[#1E293B] overflow-hidden">
            <div className="px-4 py-3 border-b border-[#1E293B] flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Daftar Materi ({module.materiList.length})
              </span>
              <span className="text-[11px] font-bold text-[#00E599]">
                {module.persenSelesai}%
              </span>
            </div>
            <div className="divide-y divide-white/[0.04] max-h-[420px] overflow-y-auto">
              {module.materiList.map((lesson, idx) => {
                const isActive = lesson.id === activeLesson.id;
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onSelectLesson(lesson.id)}
                    className={`w-full text-left px-3.5 py-3 flex items-start gap-2.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-[#00E599]/10 border-l-2 border-l-[#00E599]'
                        : 'hover:bg-white/[0.03]'
                    }`}
                  >
                    <span className="mt-0.5 shrink-0">
                      {lesson.selesai ? (
                        <CheckCircle2 className="w-4 h-4 text-[#00E599]" />
                      ) : isActive ? (
                        <Play className="w-4 h-4 text-[#00E599]" />
                      ) : (
                        <Circle className="w-4 h-4 text-slate-500" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div
                        className={`text-[12.5px] leading-snug ${
                          isActive ? 'font-semibold text-white' : 'text-slate-300'
                        }`}
                      >
                        {lesson.judul || `Materi ${idx + 1}`}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 flex items-center gap-2">
                        <span>{lesson.durasi} menit</span>
                        <span>•</span>
                        <span>{lesson.tipeSumber}</span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
