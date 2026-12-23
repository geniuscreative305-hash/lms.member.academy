'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Star, Trash2 } from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import type { ModerationStatus, TestimonialItem } from '@/types/lms';

export function AdminTestimonialsClient({ isDemo }: { isDemo: boolean }) {
  const { showToast } = useToast();
  const { refreshAll } = usePortal();

  const [list, setList] = useState<TestimonialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<TestimonialItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTestimonials = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/testimonials?scope=all', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        setList((json.data || []) as TestimonialItem[]);
      }
    } catch {
      showToast('Gagal memuat daftar testimoni.', 'danger');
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

      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="app-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nama Member</th>
                <th>Rating</th>
                <th>Ulasan</th>
                <th>Tanggal</th>
                <th>Status</th>
                <th>Aksi Moderasi</th>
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
                    <td>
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
                    <td>
                      <span className="inline-flex items-center gap-1 font-bold text-amber-400">
                        {t.rating}
                        <Star className="w-3.5 h-3.5" fill="currentColor" />
                      </span>
                    </td>
                    <td className="max-w-[340px] text-xs" style={{ color: 'var(--text-body)' }}>
                      &ldquo;{t.isi}&rdquo;
                    </td>
                    <td className="whitespace-nowrap text-xs">{t.tanggal}</td>
                    <td>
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
                    </td>
                    <td className="whitespace-nowrap">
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
