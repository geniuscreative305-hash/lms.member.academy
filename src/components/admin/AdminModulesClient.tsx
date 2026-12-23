'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Edit3,
  FileText,
  FolderPlus,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import { RichArticleEditor } from '@/components/admin/RichArticleEditor';
import type { LessonSourceType, ModuleStatus, ModuleWithLessons } from '@/types/lms';

interface LessonDraft {
  localKey: string;
  id?: string;
  judul: string;
  tipeSumber: LessonSourceType;
  durationLabel: string;
  urlSumber: string;
  storagePath: string;
  content: string;
  editorOpen: boolean;
  uploading?: boolean;
}

export function AdminModulesClient({ isDemo }: { isDemo: boolean }) {
  const { showToast } = useToast();
  const { refreshAll } = usePortal();

  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Tambah/Edit Modul + Dynamic Lesson Builder
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [judul, setJudul] = useState('');
  const [kategori, setKategori] = useState('Umum');
  const [badgeText, setBadgeText] = useState('MODUL');
  const [deskripsi, setDeskripsi] = useState('');
  const [totalDurationLabel, setTotalDurationLabel] = useState('15 Menit');
  const [coverImage, setCoverImage] = useState('');
  const [status, setStatus] = useState<ModuleStatus>('Publish');
  const [lessons, setLessons] = useState<LessonDraft[]>([]);
  const [saving, setSaving] = useState(false);

  // Confirm Delete
  const [deleteTarget, setDeleteTarget] = useState<ModuleWithLessons | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadModules = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/catalog?includeDraft=true&limit=50', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        setModules((json.data || []) as ModuleWithLessons[]);
      }
    } catch {
      showToast('Gagal memuat daftar modul.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadModules();
  }, [loadModules]);

  function openCreateModal() {
    setEditingId(null);
    setJudul('');
    setKategori('Umum');
    setBadgeText(`MODUL ${String(modules.length + 1).padStart(2, '0')}`);
    setDeskripsi('');
    setTotalDurationLabel('15 Menit');
    setCoverImage('');
    setStatus('Publish');
    setLessons([
      {
        localKey: `new-${Date.now()}`,
        judul: '1. Pengenalan Materi',
        tipeSumber: 'video',
        durationLabel: '5 min',
        urlSumber: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        storagePath: '',
        content: '',
        editorOpen: false,
      },
    ]);
    setModalOpen(true);
  }

  function openEditModal(mod: ModuleWithLessons) {
    setEditingId(mod.id);
    setJudul(mod.judul);
    setKategori(mod.kategori);
    setBadgeText(mod.badgeText || 'MODUL');
    setDeskripsi(mod.deskripsi);
    setTotalDurationLabel(mod.totalDurationLabel || `${mod.totalDurasi} Menit`);
    setCoverImage(mod.coverImage || '');
    setStatus(mod.status);
    setLessons(
      mod.materiList.length > 0
        ? mod.materiList.map((l) => ({
            localKey: l.id,
            id: l.id,
            judul: l.judul,
            tipeSumber:
              l.tipeSumber === 'YouTube'
                ? 'video'
                : l.tipeSumber === 'PDF'
                  ? 'pdf'
                  : l.tipeSumber === 'Docx'
                    ? 'doc'
                    : l.tipeSumber,
            durationLabel: l.durationLabel || `${l.durasi} min`,
            urlSumber: l.urlSumber || '',
            storagePath: l.storagePath || '',
            content: l.content || l.catatan || '',
            editorOpen: Boolean((l.content || '').trim()),
          }))
        : [
            {
              localKey: `new-${Date.now()}`,
              judul: '1. Pengenalan Materi',
              tipeSumber: 'video',
              durationLabel: '5 min',
              urlSumber: '',
              storagePath: '',
              content: '',
              editorOpen: false,
            },
          ]
    );
    setModalOpen(true);
  }

  function addLessonRow() {
    setLessons((prev) => [
      ...prev,
      {
        localKey: `new-${Date.now()}-${prev.length}`,
        judul: `${prev.length + 1}. Materi Baru`,
        tipeSumber: 'video',
        durationLabel: '5 min',
        urlSumber: '',
        storagePath: '',
        content: '',
        editorOpen: false,
      },
    ]);
  }

  function updateLessonRow(key: string, patch: Partial<LessonDraft>) {
    setLessons((prev) => prev.map((row) => (row.localKey === key ? { ...row, ...patch } : row)));
  }

  function removeLessonRow(key: string) {
    setLessons((prev) => prev.filter((row) => row.localKey !== key));
  }

  function moveLessonRow(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= lessons.length) return;
    setLessons((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  }

  async function handleUploadLessonFile(rowKey: string, file: File | null) {
    if (!file) return;
    if (isDemo) {
      showToast('Upload file disimulasikan di Mode Demo Sandbox (tidak diunggah ke server).', 'info');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const autoType: LessonSourceType = ext === 'pdf' ? 'pdf' : ext === 'doc' || ext === 'docx' ? 'doc' : 'StorageFile';

    updateLessonRow(rowKey, { uploading: true, tipeSumber: autoType });
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal mengunggah file.', 'danger');
        return;
      }
      updateLessonRow(rowKey, {
        urlSumber: json.url,
        storagePath: json.storagePath,
      });
      showToast(`File ${file.name} berhasil diunggah ke Supabase Storage!`, 'success');
    } catch {
      showToast('Kesalahan jaringan saat mengunggah file.', 'danger');
    } finally {
      updateLessonRow(rowKey, { uploading: false });
    }
  }

  async function handleSaveModule(e: React.FormEvent) {
    e.preventDefault();
    if (saving) return;

    const validLessons = lessons.filter((l) => l.judul.trim().length > 0);
    if (validLessons.length === 0) {
      showToast('Mohon tambahkan minimal 1 materi untuk modul ini.', 'danger');
      return;
    }

    if (isDemo) {
      showToast('Simpan modul disimulasikan di Mode Demo Sandbox (tidak mengubah database).', 'info');
      setModalOpen(false);
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/admin/modules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingId || undefined,
          judul: judul.trim(),
          kategori: kategori.trim(),
          badgeText: badgeText.trim(),
          deskripsi: deskripsi.trim(),
          totalDurationLabel: totalDurationLabel.trim(),
          coverImage: coverImage.trim(),
          status,
          urutan: editingId
            ? modules.find((m) => m.id === editingId)?.urutan || 1
            : modules.length + 1,
          lessons: validLessons.map((l) => ({
            id: l.id,
            judul: l.judul.trim(),
            tipeSumber: l.tipeSumber,
            durationLabel: l.durationLabel.trim() || '5 min',
            urlSumber: l.urlSumber.trim(),
            storagePath: l.storagePath,
            content: l.content,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal menyimpan modul.', 'danger');
        return;
      }
      showToast(json.message, 'success');
      setModalOpen(false);
      await Promise.all([loadModules(), refreshAll()]);
    } catch {
      showToast('Kesalahan jaringan saat menyimpan modul.', 'danger');
    } finally {
      setSaving(false);
    }
  }

  async function handleReorderModule(moduleId: string, direction: 'up' | 'down') {
    const idx = modules.findIndex((m) => m.id === moduleId);
    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (idx < 0 || swapIdx < 0 || swapIdx >= modules.length) return;

    // Optimistic swap
    const next = [...modules];
    const tmp = next[idx];
    next[idx] = next[swapIdx];
    next[swapIdx] = tmp;
    setModules(next);

    if (isDemo) {
      showToast('Urutan modul dipindahkan (Mode Demo Sandbox).', 'info');
      return;
    }

    try {
      const res = await fetch('/api/admin/modules/reorder', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ moduleId, direction }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal mengubah urutan modul.', 'danger');
        await loadModules();
        return;
      }
      showToast(json.message, 'success');
      await refreshAll();
    } catch {
      showToast('Gagal mengubah urutan modul.', 'danger');
      await loadModules();
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    if (isDemo) {
      setModules((prev) => prev.filter((m) => m.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Modul dihapus (Simulasi Mode Demo Sandbox).', 'info');
      return;
    }

    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/modules?id=${encodeURIComponent(deleteTarget.id)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal menghapus modul.', 'danger');
        return;
      }
      showToast(json.message, 'success');
      setDeleteTarget(null);
      await Promise.all([loadModules(), refreshAll()]);
    } catch {
      showToast('Kesalahan jaringan saat menghapus modul.', 'danger');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 text-[10.5px] font-bold uppercase tracking-wider mb-2">
            Panel Admin
          </div>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold" style={{ color: 'var(--text-main)' }}>
            Manajemen Modul Pembelajaran
          </h1>
          <p className="text-[13.5px] mt-1" style={{ color: 'var(--text-body)' }}>
            Tambah modul baru, susun urutan, kelola materi multi-source (Video/Storage/PDF/Artikel
            Rich Content), atau edit modul.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="btn-emerald shrink-0">
          <FolderPlus className="w-4 h-4" />
          <span>Tambah Modul Baru</span>
        </button>
      </div>

      {/* Modules Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="app-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Judul Modul</th>
                <th>Kategori</th>
                <th>Durasi</th>
                <th>Materi</th>
                <th>Status</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
                    Memuat daftar modul...
                  </td>
                </tr>
              ) : modules.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10" style={{ color: 'var(--text-muted)' }}>
                    Belum ada modul. Klik &ldquo;Tambah Modul Baru&rdquo; untuk membuat modul pertama.
                  </td>
                </tr>
              ) : (
                modules.map((m, idx) => (
                  <tr key={m.id}>
                    <td>
                      <code className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                        {m.moduleCode}
                      </code>
                    </td>
                    <td className="font-bold" style={{ color: 'var(--text-main)' }}>
                      {m.judul}
                    </td>
                    <td>
                      <span
                        className="px-2.5 py-0.5 rounded text-[11px] font-bold"
                        style={{ background: 'var(--primary-subtle)', color: 'var(--primary)' }}
                      >
                        {m.kategori}
                      </span>
                    </td>
                    <td>{m.totalDurationLabel || `${m.totalDurasi} Menit`}</td>
                    <td>{m.totalMateri} Materi</td>
                    <td>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          m.status === 'Publish'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {m.status === 'Publish' ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => void handleReorderModule(m.id, 'up')}
                          className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                          style={{
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-body)',
                          }}
                          title="Pindah ke Atas"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === modules.length - 1}
                          onClick={() => void handleReorderModule(m.id, 'down')}
                          className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                          style={{
                            background: 'var(--bg-surface)',
                            border: '1px solid var(--border-color)',
                            color: 'var(--text-body)',
                          }}
                          title="Pindah ke Bawah"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(m)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-sky-600 hover:bg-sky-500 text-white cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(m)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-red-500/15 hover:bg-red-500/25 text-red-400 border border-red-500/30 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus</span>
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

      {/* Modal Tambah / Edit Modul dengan Dynamic Lesson Builder */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[1050] flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-5"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-4xl max-h-[92vh] surface-card flex flex-col overflow-hidden shadow-2xl animate-fade-in">
            {/* Sticky Header */}
            <div
              className="px-6 py-4 flex items-center justify-between shrink-0"
              style={{
                background: 'var(--bg-surface)',
                borderBottom: '1px solid var(--border-color)',
              }}
            >
              <h3 className="text-[17px] font-extrabold" style={{ color: 'var(--text-main)' }}>
                {editingId ? 'Edit Modul & Materi' : 'Tambah Modul Baru'}
              </h3>
              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg cursor-pointer"
                style={{ color: 'var(--text-muted)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <form onSubmit={handleSaveModule} className="flex-1 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                    Judul Modul
                  </label>
                  <input
                    type="text"
                    value={judul}
                    onChange={(e) => setJudul(e.target.value)}
                    placeholder="Contoh: TUTORIAL MEMBUAT WEB APP DENGAN NEXT.JS & SUPABASE"
                    required
                    className="input-dark"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                      Kategori
                    </label>
                    <input
                      type="text"
                      value={kategori}
                      onChange={(e) => setKategori(e.target.value)}
                      placeholder="Antigravity IDE / Umum"
                      required
                      className="input-dark"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                      Badge Tag
                    </label>
                    <input
                      type="text"
                      value={badgeText}
                      onChange={(e) => setBadgeText(e.target.value)}
                      placeholder="MODUL 07 / POPULER"
                      className="input-dark"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                      Status Publikasi
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as ModuleStatus)}
                      className="input-dark"
                    >
                      <option value="Publish">Published</option>
                      <option value="Draft">Draft</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                    Deskripsi Singkat
                  </label>
                  <textarea
                    rows={2}
                    value={deskripsi}
                    onChange={(e) => setDeskripsi(e.target.value)}
                    placeholder="Ringkasan apa yang dipelajari di modul ini..."
                    required
                    className="input-dark resize-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                      Total Estimasi Durasi
                    </label>
                    <input
                      type="text"
                      value={totalDurationLabel}
                      onChange={(e) => setTotalDurationLabel(e.target.value)}
                      placeholder="Contoh: 30 Menit"
                      required
                      className="input-dark"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1.5" style={{ color: 'var(--text-body)' }}>
                      Cover Image URL (Opsional)
                    </label>
                    <input
                      type="url"
                      value={coverImage}
                      onChange={(e) => setCoverImage(e.target.value)}
                      placeholder="https://images.unsplash.com/..."
                      className="input-dark"
                    />
                  </div>
                </div>

                {/* Dynamic Lesson Builder */}
                <div className="pt-3 space-y-3" style={{ borderTop: '1px solid var(--border-color)' }}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold" style={{ color: 'var(--text-main)' }}>
                        Daftar Materi di Modul Ini ({lessons.length})
                      </div>
                      <div className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                        Kelola materi video, PDF, DOC, atau artikel panduan lengkap tanpa kode JSON.
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={addLessonRow}
                      className="btn-emerald !py-1.5 !px-3 !text-xs !rounded-lg"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah Materi</span>
                    </button>
                  </div>

                  <div className="space-y-3">
                    {lessons.map((row, idx) => (
                      <div
                        key={row.localKey}
                        className="rounded-xl p-4 space-y-3"
                        style={{
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        {/* Row Top: Title, Type, Duration, Reorder, Delete */}
                        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center">
                          <input
                            type="text"
                            value={row.judul}
                            onChange={(e) => updateLessonRow(row.localKey, { judul: e.target.value })}
                            placeholder="Judul Materi (misal: 1. Pengenalan Antigravity)"
                            required
                            className="input-dark md:col-span-5 !py-2 !text-xs"
                          />
                          <select
                            value={row.tipeSumber}
                            onChange={(e) =>
                              updateLessonRow(row.localKey, {
                                tipeSumber: e.target.value as LessonSourceType,
                              })
                            }
                            className="input-dark md:col-span-3 !py-2 !text-xs"
                          >
                            <option value="video">Video (YouTube / Drive)</option>
                            <option value="pdf">Dokumen PDF</option>
                            <option value="doc">Dokumen DOC / DOCX</option>
                            <option value="article">Artikel Panduan Teks Saja</option>
                            <option value="StorageFile">File Supabase Storage</option>
                            <option value="LinkEksternal">Link Eksternal URL</option>
                          </select>
                          <input
                            type="text"
                            value={row.durationLabel}
                            onChange={(e) =>
                              updateLessonRow(row.localKey, { durationLabel: e.target.value })
                            }
                            placeholder="5 min"
                            className="input-dark md:col-span-2 !py-2 !text-xs"
                          />
                          <div className="md:col-span-2 flex items-center justify-end gap-1">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveLessonRow(idx, -1)}
                              className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                              style={{
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border-color)',
                              }}
                              title="Pindah ke Atas"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === lessons.length - 1}
                              onClick={() => moveLessonRow(idx, 1)}
                              className="p-1.5 rounded-lg disabled:opacity-30 cursor-pointer"
                              style={{
                                background: 'var(--bg-card)',
                                border: '1px solid var(--border-color)',
                              }}
                              title="Pindah ke Bawah"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeLessonRow(row.localKey)}
                              className="p-1.5 rounded-lg bg-red-500/15 text-red-400 border border-red-500/30 cursor-pointer"
                              title="Hapus Materi"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Row Bottom: URL + Direct Storage Upload */}
                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={row.urlSumber}
                            onChange={(e) =>
                              updateLessonRow(row.localKey, { urlSumber: e.target.value })
                            }
                            placeholder="Link / URL Video atau Dokumen (Opsional jika materi teks saja)"
                            className="input-dark flex-1 !py-2 !text-xs"
                          />
                          <label className="btn-outline-emerald !py-2 !px-3 !text-xs shrink-0">
                            <Upload className="w-3.5 h-3.5" />
                            <span>{row.uploading ? 'Mengunggah...' : 'Upload File'}</span>
                            <input
                              type="file"
                              accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4,.png,.jpg,.jpeg,.zip"
                              className="hidden"
                              disabled={row.uploading}
                              onChange={(e) =>
                                void handleUploadLessonFile(
                                  row.localKey,
                                  e.target.files?.[0] || null
                                )
                              }
                            />
                          </label>
                        </div>

                        {/* Collapsible Rich Content Editor */}
                        <div>
                          <button
                            type="button"
                            onClick={() =>
                              updateLessonRow(row.localKey, { editorOpen: !row.editorOpen })
                            }
                            className="inline-flex items-center gap-2 text-xs font-bold px-3 py-1.5 rounded-lg cursor-pointer"
                            style={{
                              background: row.content.trim()
                                ? 'var(--primary-subtle)'
                                : 'var(--bg-card)',
                              color: row.content.trim() ? 'var(--primary)' : 'var(--text-body)',
                              border: '1px solid var(--border-color)',
                            }}
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>
                              {row.content.trim()
                                ? 'Edit Artikel Panduan Materi (Ada Konten)'
                                : 'Tulis Artikel Panduan Materi (Opsional)'}
                            </span>
                            {row.editorOpen ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {row.editorOpen && (
                            <div className="mt-3">
                              <RichArticleEditor
                                value={row.content}
                                onChange={(val) => updateLessonRow(row.localKey, { content: val })}
                                mediaUrl={row.urlSumber}
                                mediaType={row.tipeSumber}
                              />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div
                className="px-6 py-4 flex items-center justify-end gap-2.5 shrink-0"
                style={{
                  background: 'var(--bg-surface)',
                  borderTop: '1px solid var(--border-color)',
                }}
              >
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setModalOpen(false)}
                  className="btn-outline !py-2 !px-4"
                >
                  Batal
                </button>
                <button type="submit" disabled={saving} className="btn-emerald !py-2 !px-5">
                  {saving ? 'Menyimpan...' : 'Simpan Modul'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Hapus Modul ${deleteTarget?.moduleCode || ''}?`}
        description={`Modul "${deleteTarget?.judul || ''}" beserta seluruh materinya akan dihapus permanen.`}
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
