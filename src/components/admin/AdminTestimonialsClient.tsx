'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { appCache } from '@/lib/cache';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import type { ModerationStatus, TestimonialItem } from '@/types/lms';

export function AdminTestimonialsClient({ isDemo }: { isDemo: boolean }) {
  const { showToast } = useToast();
  const { refreshAll } = usePortal();

  const [list, setList] = useState<TestimonialItem[]>(
    () => appCache.get<TestimonialItem[]>('admin:testimonials:all') || []
  );
  const [loading, setLoading] = useState(() => !appCache.get('admin:testimonials:all'));
  const [deleteTarget, setDeleteTarget] = useState<TestimonialItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTestimonials = useCallback(async (force = false) => {
    const cached = appCache.get<TestimonialItem[]>('admin:testimonials:all');
    if (cached && !force) {
      setList(cached);
      setLoading(false);
    } else if (!cached) {
      setLoading(true);
    }
    try {
      const res = await fetch('/api/testimonials?scope=all', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        const data = (json.data || []) as TestimonialItem[];
        appCache.set('admin:testimonials:all', data);
        setList(data);
      }
    } catch {
      if (!cached) showToast('Gagal memuat daftar testimoni.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadTestimonials();
  }, [loadTestimonials]);

  async function handleModerate(id: string, status: ModerationStatus) {
    if (isDemo) {
      setList((prev) => prev.map((t) => (t.id === id ? { ...t, status } : t)));
      showToast(`Status testimoni diubah menjadi ${status} (Simulasi Mode Demo).`, 'info');
      return;
    }

    try {
      const res = await fetch('/api/admin/testimonials', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal moderasi testimoni.', 'danger');
        return;
      }
      showToast(json.message, 'success');
      await Promise.all([loadTestimonials(), refreshAll()]);
    } catch {
      showToast('Kesalahan jaringan saat memoderasi testimoni.', 'danger');
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    if (isDemo) {
      setList((prev) => prev.filter((t) => t.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Testimoni dihapus (Simulasi Mode Demo).', 'info');
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/testimonials?id=${encodeURIComponent(deleteTarget.id)}`,
        { method: 'DELETE' }
      );
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal menghapus testimoni.', 'danger');
        return;
      }
      showToast(json.message, 'success');
      setDeleteTarget(null);
      await Promise.all([loadTestimonials(), refreshAll()]);
    } catch {
      showToast('Kesalahan jaringan saat menghapus testimoni.', 'danger');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 text-[10.5px] font-bold uppercase tracking-wider mb-2">
          Panel Admin
        </div>
        <h1 className="text-[24px] sm:text-[28px] font-extrabold" style={{ color: 'var(--text-main)' }}>
          Moderasi Testimoni &amp; Review
        </h1>
        <p className="text-[13.5px] mt-1" style={{ color: 'var(--text-body)' }}>
          Periksa ulasan yang dikirim oleh member. Setujui untuk mempublikasikan di halaman depan.
        </p>
      </div>

      <div className="hidden md:block surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="app-table">
            <thead>
              <tr>
                <th className="w-[100px]">ID</th>
                <th>Nama Member</th>
                <th className="w-[80px]">Rating</th>
                <th>Ulasan</th>
                <th className="w-[105px]">Tanggal</th>
                <th className="w-[105px]">Status</th>
                <th className="w-[185px]">Aksi Moderasi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
                    Memuat daftar testimoni...
                  </td>
                </tr>
              ) : list.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
                    Belum ada testimoni masuk.
                  </td>
                </tr>
              ) : (
                list.map((t) => (
                  <tr key={t.id}>
                    <td className="col-nowrap">
                      <code className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                        {t.testimonialCode}
                      </code>
                    </td>
                    <td>
                      <div className="font-bold" style={{ color: 'var(--text-main)' }}>
                        {t.nama}
                      </div>
                      <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        {t.profesi}
                      </div>
                    </td>
                    <td className="col-nowrap">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-400">
                        {t.rating}
                        <Star className="w-3.5 h-3.5" fill="currentColor" />
                      </span>
                    </td>
                    <td className="col-wrap max-w-[340px] text-xs" style={{ color: 'var(--text-body)' }}>
                      &ldquo;{t.isi}&rdquo;
                    </td>
                    <td className="col-nowrap text-xs">{t.tanggal}</td>
                    <td className="col-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          t.status === 'Approved'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : t.status === 'Pending'
                              ? 'bg-amber-500/15 text-amber-400'
                              : 'bg-red-500/15 text-red-400'
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                    <td className="col-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleModerate(t.id, 'Approved')}
                          className="btn-emerald !py-1 !px-2.5 !text-xs !rounded-lg"
                        >
                          Setujui
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleModerate(t.id, 'Rejected')}
                          className="px-2.5 py-1 rounded-lg text-xs font-bold bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 cursor-pointer"
                        >
                          Tolak
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(t)}
                          className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/15 cursor-pointer"
                          title="Hapus Testimoni"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Cards (< md) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Memuat daftar testimoni...
          </div>
        ) : list.length === 0 ? (
          <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Belum ada testimoni masuk.
          </div>
        ) : (
          list.map((t) => (
            <div key={t.id} className="surface-card p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-sm" style={{ color: 'var(--text-main)' }}>
                    {t.nama}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    {t.profesi} • {t.tanggal}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    t.status === 'Approved'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : t.status === 'Pending'
                        ? 'bg-amber-500/15 text-amber-400'
                        : 'bg-red-500/15 text-red-400'
                  }`}
                >
                  {t.status}
                </span>
              </div>

              <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
                {t.rating} <Star className="w-3.5 h-3.5" fill="currentColor" />
              </div>

              <p className="text-xs leading-relaxed italic" style={{ color: 'var(--text-body)' }}>
                &ldquo;{t.isi}&rdquo;
              </p>

              <div className="flex items-center gap-2 pt-2" style={{ borderTop: '1px solid var(--border-color)' }}>
                <button
                  type="button"
                  onClick={() => void handleModerate(t.id, 'Approved')}
                  className="flex-1 min-h-[44px] btn-emerald !py-2 !text-xs !rounded-xl"
                >
                  Setujui
                </button>
                <button
                  type="button"
                  onClick={() => void handleModerate(t.id, 'Rejected')}
                  className="flex-1 min-h-[44px] rounded-xl text-xs font-bold bg-red-500/15 text-red-400 border border-red-500/30 cursor-pointer"
                >
                  Tolak
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(t)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-red-500/10 text-red-400 border border-red-500/30 cursor-pointer"
                  aria-label="Hapus testimoni"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Testimoni?"
        description={`Testimoni dari "${deleteTarget?.nama || ''}" akan dihapus permanen.`}
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
