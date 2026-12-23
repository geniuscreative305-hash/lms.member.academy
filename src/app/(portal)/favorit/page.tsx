'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ChevronRight, Code2, Copy, Trash2 } from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { useToast } from '@/components/ui/ToastProvider';
import type { FavoriteItem } from '@/types/lms';

export default function FavoritPage() {
  const { favorites, openModule, toggleFavorite, deleteFavoriteById } = usePortal();
  const { showToast } = useToast();
  const [filterTab, setFilterTab] = useState<'Semua' | 'Modul' | 'Materi' | 'Snippet'>('Semua');

  const counts = useMemo(
    () => ({
      all: favorites.length,
      modul: favorites.filter((f) => f.tipe === 'Modul').length,
      materi: favorites.filter((f) => f.tipe === 'Materi').length,
      snippet: favorites.filter((f) => f.tipe === 'Snippet').length,
    }),
    [favorites]
  );

  const filtered = useMemo(() => {
    if (filterTab === 'Semua') return favorites;
    return favorites.filter((f) => f.tipe === filterTab);
  }, [favorites, filterTab]);

  function handleOpenFavorite(item: FavoriteItem) {
    if (item.tipe === 'Materi' && item.moduleId) {
      openModule(item.moduleId, item.targetId);
    } else {
      openModule(item.targetId);
    }
  }

  async function handleCopySnippet(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      showToast('Snippet kode disalin ke clipboard!', 'success');
    } catch {
      showToast('Gagal menyalin kode.', 'danger');
    }
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <div
          className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10.5px] font-bold uppercase tracking-wider mb-2"
          style={{
            background: 'rgba(245, 158, 11, 0.15)',
            color: '#F59E0B',
          }}
        >
          ★ Item Tersimpan
        </div>
        <h1 className="text-[24px] sm:text-[28px] font-extrabold" style={{ color: 'var(--text-main)' }}>
          Koleksi Favorit Saya
        </h1>
        <p className="text-[13.5px] mt-1" style={{ color: 'var(--text-body)' }}>
          Akses instan modul, materi video, dan cuplikan snippet kode yang Anda simpan saat belajar.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'Semua', label: `Semua (${counts.all})` },
            { key: 'Modul', label: `Modul (${counts.modul})` },
            { key: 'Materi', label: `Materi (${counts.materi})` },
            { key: 'Snippet', label: `Snippet Kode (${counts.snippet})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilterTab(tab.key)}
            className="px-4 py-1.5 rounded-full text-[12.5px] font-semibold border transition-all cursor-pointer"
            style={
              filterTab === tab.key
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
            {tab.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card border-dashed p-12 text-center">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-3.5"
            style={{ background: 'rgba(245, 158, 11, 0.15)', color: '#F59E0B' }}
          >
            <Bookmark className="w-6 h-6" />
          </div>
          <h3 className="text-[17px] font-extrabold mb-1.5" style={{ color: 'var(--text-main)' }}>
            Belum Ada Item Tersimpan
          </h3>
          <p className="text-[13px] max-w-md mx-auto mb-5" style={{ color: 'var(--text-body)' }}>
            Tandai modul, video pembelajaran, atau simpan snippet kode dari halaman belajar agar
            mudah diakses kapan saja.
          </p>
          <Link href="/modul" className="btn-emerald !py-2 !px-4 !text-xs">
            Buka Materi Belajar &gt;
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((item) => {
            if (item.tipe === 'Snippet') {
              const codeText = item.extraMeta?.code || item.deskripsi;
              return (
                <article
                  key={item.id}
                  className="surface-card p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-sky-500/15 text-sky-400 text-[10.5px] font-bold">
                        <Code2 className="w-3 h-3" />
                        {item.extraMeta?.lang || 'SNIPPET'}
                      </span>
                      <button
                        type="button"
                        onClick={() => void deleteFavoriteById(item.id)}
                        className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 transition-colors cursor-pointer"
                        title="Hapus Snippet"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <h3 className="text-[14.5px] font-bold mb-2" style={{ color: 'var(--text-main)' }}>
                      {item.judul}
                    </h3>
                    <pre className="p-3 rounded-xl bg-[#070c0a] border border-white/10 text-[11.5px] font-mono text-emerald-200 overflow-x-auto max-h-40">
                      <code>{codeText}</code>
                    </pre>
                  </div>
                  <div
                    className="flex items-center justify-between pt-3"
                    style={{ borderTop: '1px solid var(--border-color)' }}
                  >
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {item.tanggal}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopySnippet(codeText)}
                      className="btn-outline-emerald !py-1.5 !px-3 !text-xs !rounded-lg"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Kode</span>
                    </button>
                  </div>
                </article>
              );
            }

            return (
              <article
                key={item.id}
                className="surface-card surface-card-hover p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span
                      className="px-2.5 py-0.5 rounded text-[10.5px] font-bold"
                      style={{ background: 'var(--primary-subtle)', color: 'var(--primary)' }}
                    >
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
                      className="p-1.5 rounded-lg cursor-pointer"
                      style={{ color: 'var(--primary)', background: 'var(--primary-subtle)' }}
                      title="Hapus dari Favorit"
                    >
                      <Bookmark className="w-4 h-4" fill="currentColor" />
                    </button>
                  </div>

                  <h3 className="text-[15.5px] font-extrabold mb-1.5 leading-snug" style={{ color: 'var(--text-main)' }}>
                    {item.judul}
                  </h3>
                  <p className="text-[12.5px] line-clamp-3" style={{ color: 'var(--text-body)' }}>
                    {item.deskripsi || `Tersimpan pada ${item.tanggal}`}
                  </p>
                </div>

                <div
                  className="flex items-center justify-between pt-3.5"
                  style={{ borderTop: '1px solid var(--border-color)' }}
                >
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                    {item.tanggal}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleOpenFavorite(item)}
                    className="btn-emerald !py-1.5 !px-3 !text-xs !rounded-lg"
                  >
                    <span>Masuk Modul</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
