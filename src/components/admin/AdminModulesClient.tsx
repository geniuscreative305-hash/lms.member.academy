'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronUp,
  Edit3,
  FolderPlus,
  Plus,
  Settings2,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { appCache } from '@/lib/cache';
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
  uploading?: boolean;
}

export function AdminModulesClient({ isDemo }: { isDemo: boolean }) {
  const { showToast } = useToast();
  const { refreshAll, loadModuleDetail } = usePortal();

  const [modules, setModules] = useState<ModuleWithLessons[]>(() => {
    return appCache.get<ModuleWithLessons[]>('admin:modules:list') || [];
  });
  const [loading, setLoading] = useState(() => !appCache.get('admin:modules:list'));
  const [loadingModalDetail, setLoadingModalDetail] = useState(false);

  // Full-Workspace Modal Tambah/Edit Modul + Split Editor Materi
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [metaExpanded, setMetaExpanded] = useState(true);
  const [judul, setJudul] = useState('');
  const [kategori, setKategori] = useState('Umum');
  const [badgeText, setBadgeText] = useState('MODUL');
  const [deskripsi, setDeskripsi] = useState('');
  const [totalDurationLabel, setTotalDurationLabel] = useState('15 Menit');
  const [coverImage, setCoverImage] = useState('');
  const [status, setStatus] = useState<ModuleStatus>('Publish');
  const [lessons, setLessons] = useState<LessonDraft[]>([]);
  const [activeLessonKey, setActiveLessonKey] = useState<string>('');
  const [saving, setSaving] = useState(false);

  // Confirm Delete
  const [deleteTarget, setDeleteTarget] = useState<ModuleWithLessons | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadModules = useCallback(async (force = false) => {
    const cached = appCache.get<ModuleWithLessons[]>('admin:modules:list');
    if (cached && !force) {
      setModules(cached);
      setLoading(false);
    } else if (!cached) {
      setLoading(true);
    }
    try {
      const res = await fetch('/api/catalog?includeDraft=true&limit=50', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        const list = (json.data || []) as ModuleWithLessons[];
        appCache.set('admin:modules:list', list);
        setModules(list);
      }
    } catch {
      if (!cached) showToast('Gagal memuat daftar modul.', 'danger');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadModules();
  }, [loadModules]);

  const activeLesson =
    lessons.find((l) => l.localKey === activeLessonKey) || lessons[0] || null;

  function openCreateModal() {
    const firstKey = `new-${Date.now()}`;
    setEditingId(null);
    setMetaExpanded(true);
    setJudul('');
    setKategori('Umum');
    setBadgeText(`MODUL ${String(modules.length + 1).padStart(2, '0')}`);
    setDeskripsi('');
    setTotalDurationLabel('15 Menit');
    setCoverImage('');
    setStatus('Publish');
    setLessons([
      {
        localKey: firstKey,
        judul: '1. Pengenalan Materi',
        tipeSumber: 'video',
        durationLabel: '5 min',
        urlSumber: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
        storagePath: '',
        content: '',
      },
    ]);
    setActiveLessonKey(firstKey);
    setModalOpen(true);
  }

  function mapLessonsToDrafts(mod: ModuleWithLessons): LessonDraft[] {
    return mod.materiList.length > 0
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
          },
        ];
  }

  function openEditModal(mod: ModuleWithLessons) {
    setEditingId(mod.id);
    setMetaExpanded(false);
    setJudul(mod.judul);
    setKategori(mod.kategori);
    setBadgeText(mod.badgeText || 'MODUL');
    setDeskripsi(mod.deskripsi);
    setTotalDurationLabel(mod.totalDurationLabel || `${mod.totalDurasi} Menit`);
    setCoverImage(mod.coverImage || '');
    setStatus(mod.status);

    const mapped = mapLessonsToDrafts(mod);
    setLessons(mapped);
    setActiveLessonKey(mapped[0]?.localKey || '');
    setModalOpen(true);

    // Muat konten penuh (content & catatan) on-demand agar daftar tabel awal tetap ringan & cepat
    setLoadingModalDetail(true);
    void loadModuleDetail(mod.id, { includeDraft: true, force: true })
      .then((fullMod) => {
        if (!fullMod) return;
        const hydrated = mapLessonsToDrafts(fullMod);
        setLessons(hydrated);
        setActiveLessonKey((prevKey) =>
          hydrated.some((h) => h.localKey === prevKey) ? prevKey : hydrated[0]?.localKey || ''
        );
      })
      .finally(() => setLoadingModalDetail(false));
  }

  function addLessonRow() {
    const newKey = `new-${Date.now()}-${lessons.length}`;
    setLessons((prev) => [
      ...prev,
      {
        localKey: newKey,
        judul: `${prev.length + 1}. Materi Baru`,
        tipeSumber: 'video',
        durationLabel: '5 min',
        urlSumber: '',
        storagePath: '',
        content: '',
      },
    ]);
    setActiveLessonKey(newKey);
  }

  function updateLessonRow(key: string, patch: Partial<LessonDraft>) {
    setLessons((prev) => prev.map((row) => (row.localKey === key ? { ...row, ...patch } : row)));
  }

  function removeLessonRow(key: string) {
    setLessons((prev) => {
      const next = prev.filter((row) => row.localKey !== key);
      if (activeLessonKey === key) {
        setActiveLessonKey(next[0]?.localKey || '');
      }
      return next;
    });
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
    const autoType: LessonSourceType =
      ext === 'pdf' ? 'pdf' : ext === 'doc' || ext === 'docx' ? 'doc' : 'StorageFile';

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

    if (!judul.trim() || !kategori.trim()) {
      setMetaExpanded(true);
      showToast('Judul modul dan kategori wajib diisi.', 'danger');
      return;
    }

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
          <h1 className="text-[22px] sm:text-[28px] font-extrabold" style={{ color: 'var(--text-main)' }}>
            Manajemen Modul Pembelajaran
          </h1>
          <p className="text-[13.5px] mt-1" style={{ color: 'var(--text-body)' }}>
            Tambah modul baru, susun urutan, kelola materi multi-source (Video/Storage/PDF/Artikel
            Rich Content), atau edit modul.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="btn-emerald shrink-0 min-h-[44px]">
          <FolderPlus className="w-4 h-4" />
          <span>Tambah Modul Baru</span>
        </button>
      </div>

      {/* DESKTOP TABLE (md+): anti-patah baris pada ID, Kategori, Durasi, Materi, Status, Aksi */}
      <div className="hidden md:block surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="app-table">
            <thead>
              <tr>
                <th className="w-[105px]">ID</th>
                <th>Judul Modul</th>
                <th className="w-[140px]">Kategori</th>
                <th className="w-[95px]">Durasi</th>
                <th className="w-[95px]">Materi</th>
                <th className="w-[110px]">Status</th>
                <th className="w-[215px]">Aksi</th>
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
                    <td className="col-nowrap">
                      <code className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                        {m.moduleCode}
                      </code>
                    </td>
                    <td className="col-wrap font-bold leading-snug" style={{ color: 'var(--text-main)' }}>
                      {m.judul}
                    </td>
                    <td className="col-nowrap">
                      <span
                        className="inline-block px-2.5 py-0.5 rounded text-[11px] font-bold"
                        style={{ background: 'var(--primary-subtle)', color: 'var(--primary)' }}
                      >
                        {m.kategori}
                      </span>
                    </td>
                    <td className="col-nowrap text-xs">{m.totalDurationLabel || `${m.totalDurasi} Menit`}</td>
                    <td className="col-nowrap text-xs">{m.totalMateri} Materi</td>
                    <td className="col-nowrap">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          m.status === 'Publish'
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-amber-500/15 text-amber-400'
                        }`}
                      >
                        {m.status === 'Publish' ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="col-nowrap">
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

      {/* MOBILE CARD LIST (< md — Android & iOS touch-friendly >=44px) */}
      <div className="md:hidden space-y-3">
        {loading ? (
          <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Memuat daftar modul...
          </div>
        ) : modules.length === 0 ? (
          <div className="surface-card p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Belum ada modul.
          </div>
        ) : (
          modules.map((m, idx) => (
            <div key={m.id} className="surface-card p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <code className="text-xs font-bold" style={{ color: 'var(--primary)' }}>
                    {m.moduleCode}
                  </code>
                  <span
                    className="px-2 py-0.5 rounded text-[11px] font-bold"
                    style={{ background: 'var(--primary-subtle)', color: 'var(--primary)' }}
                  >
                    {m.kategori}
                  </span>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    m.status === 'Publish'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-amber-500/15 text-amber-400'
                  }`}
                >
                  {m.status === 'Publish' ? 'Published' : 'Draft'}
                </span>
              </div>

              <div className="text-[14.5px] font-extrabold leading-snug" style={{ color: 'var(--text-main)' }}>
                {m.judul}
              </div>

              <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {m.totalMateri} Materi • {m.totalDurationLabel || `${m.totalDurasi} Menit`}
              </div>

              <div className="flex items-center gap-2 pt-2" style={{ borderTop: '1px solid var(--border-color)' }}>
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => void handleReorderModule(m.id, 'up')}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl disabled:opacity-30 cursor-pointer"
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                  }}
                  aria-label="Naikkan urutan"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === modules.length - 1}
                  onClick={() => void handleReorderModule(m.id, 'down')}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl disabled:opacity-30 cursor-pointer"
                  style={{
                    background: 'var(--bg-surface)',
                    border: '1px solid var(--border-color)',
                  }}
                  aria-label="Turunkan urutan"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openEditModal(m)}
                  className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl text-xs font-bold bg-sky-600 text-white cursor-pointer"
                >
                  <Edit3 className="w-4 h-4" />
                  <span>Edit Modul</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(m)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-red-500/15 text-red-400 border border-red-500/30 cursor-pointer"
                  aria-label="Hapus modul"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* FULL-WORKSPACE MODAL: EDIT MODUL + EPISODE RAIL + SIDE-BY-SIDE NOTION EDITOR */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[1050] flex items-center justify-center bg-black/85 backdrop-blur-sm p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !saving) setModalOpen(false);
          }}
        >
          <div className="w-full sm:w-[96vw] max-w-[1440px] h-[100dvh] sm:h-[94dvh] sm:rounded-2xl surface-card flex flex-col overflow-hidden shadow-2xl animate-fade-in">
            {/* Modal Header */}
            <div
              className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0 safe-top"
              style={{
                background: 'var(--bg-sidebar)',
                borderBottom: '1px solid var(--border-color)',
              }}
            >
              <div className="min-w-0 flex items-center gap-3">
                <h3 className="text-[16px] sm:text-[17px] font-extrabold truncate" style={{ color: 'var(--text-main)' }}>
                  {editingId ? `Edit Modul: ${judul || 'Tanpa Judul'}` : 'Tambah Modul Baru'}
                </h3>
                <button
                  type="button"
                  onClick={() => setMetaExpanded((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer shrink-0"
                  style={{
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--primary)',
                  }}
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Info Modul</span>
                  {metaExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
                {loadingModalDetail && (
                  <span
                    className="text-[11px] font-semibold px-2.5 py-1 rounded-full animate-pulse shrink-0"
                    style={{
                      background: 'var(--primary-subtle)',
                      color: 'var(--primary)',
                    }}
                  >
                    Memuat isi materi...
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setModalOpen(false)}
                className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl cursor-pointer shrink-0"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Tutup modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModule} className="flex-1 flex flex-col min-h-0">
              {/* Collapsible Module Metadata */}
              {metaExpanded && (
                <div
                  className="px-4 sm:px-6 py-4 space-y-3 shrink-0 overflow-y-auto max-h-[38dvh]"
                  style={{
                    background: 'var(--bg-surface)',
                    borderBottom: '1px solid var(--border-color)',
                  }}
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-6">
                      <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-body)' }}>
                        Judul Modul
                      </label>
                      <input
                        type="text"
                        value={judul}
                        onChange={(e) => setJudul(e.target.value)}
                        placeholder="Judul modul..."
                        required
                        className="input-dark !py-2"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-body)' }}>
                        Kategori
                      </label>
                      <input
                        type="text"
                        value={kategori}
                        onChange={(e) => setKategori(e.target.value)}
                        placeholder="Umum / Mendeley"
                        required
                        className="input-dark !py-2"
                      />
                    </div>
                    <div className="md:col-span-3">
                      <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-body)' }}>
                        Status Publikasi
                      </label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value as ModuleStatus)}
                        className="input-dark !py-2"
                      >
                        <option value="Publish">Published</option>
                        <option value="Draft">Draft</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                    <div className="md:col-span-6">
                      <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-body)' }}>
                        Deskripsi Singkat
                      </label>
                      <input
                        type="text"
                        value={deskripsi}
                        onChange={(e) => setDeskripsi(e.target.value)}
                        placeholder="Ringkasan apa yang dipelajari di modul ini..."
                        required
                        className="input-dark !py-2"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-body)' }}>
                        Badge Tag
                      </label>
                      <input
                        type="text"
                        value={badgeText}
                        onChange={(e) => setBadgeText(e.target.value)}
                        placeholder="MODUL 01"
                        className="input-dark !py-2"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-body)' }}>
                        Durasi Total
                      </label>
                      <input
                        type="text"
                        value={totalDurationLabel}
                        onChange={(e) => setTotalDurationLabel(e.target.value)}
                        placeholder="15 Menit"
                        required
                        className="input-dark !py-2"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-semibold mb-1" style={{ color: 'var(--text-body)' }}>
                        Cover URL
                      </label>
                      <input
                        type="url"
                        value={coverImage}
                        onChange={(e) => setCoverImage(e.target.value)}
                        placeholder="https://..."
                        className="input-dark !py-2"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Workspace Body: Left Episode Rail + Right Active Lesson Split Editor */}
              <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
                {/* Episode Selector Rail */}
                <aside
                  className="lg:w-[265px] shrink-0 flex flex-col overflow-hidden"
                  style={{
                    background: 'var(--bg-sidebar)',
                    borderBottom: '1px solid var(--border-color)',
                    borderRight: '1px solid var(--border-color)',
                  }}
                >
                  <div
                    className="px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0"
                    style={{ borderBottom: '1px solid var(--border-color)' }}
                  >
                    <span className="text-xs font-extrabold" style={{ color: 'var(--text-main)' }}>
                      Materi ({lessons.length})
                    </span>
                    <button
                      type="button"
                      onClick={addLessonRow}
                      className="btn-emerald !py-1.5 !px-2.5 !text-[11.5px] !rounded-lg"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah</span>
                    </button>
                  </div>

                  {/* Mobile horizontal pills / Desktop vertical list */}
                  <div className="flex lg:flex-col gap-1.5 p-2.5 overflow-x-auto lg:overflow-y-auto lg:flex-1">
                    {lessons.map((row, idx) => {
                      const isActive = activeLesson?.localKey === row.localKey;
                      return (
                        <div
                          key={row.localKey}
                          onClick={() => setActiveLessonKey(row.localKey)}
                          className="shrink-0 lg:shrink rounded-xl px-3 py-2.5 cursor-pointer transition-all flex items-center justify-between gap-2 border max-w-[230px] lg:max-w-none"
                          style={
                            isActive
                              ? {
                                  background: 'var(--primary-subtle)',
                                  borderColor: 'var(--primary)',
                                }
                              : {
                                  background: 'var(--bg-card)',
                                  borderColor: 'var(--border-color)',
                                }
                          }
                        >
                          <div className="min-w-0 flex-1">
                            <div
                              className="text-xs font-bold truncate"
                              style={{ color: isActive ? 'var(--primary)' : 'var(--text-main)' }}
                            >
                              {row.judul || `Materi ${idx + 1}`}
                            </div>
                            <div className="text-[10.5px] truncate" style={{ color: 'var(--text-muted)' }}>
                              {row.durationLabel || '5 min'} • {row.tipeSumber}
                            </div>
                          </div>

                          <div
                            className="hidden lg:flex items-center gap-0.5 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => moveLessonRow(idx, -1)}
                              className="p-1 rounded disabled:opacity-25 hover:bg-white/10 cursor-pointer"
                              title="Naikkan"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === lessons.length - 1}
                              onClick={() => moveLessonRow(idx, 1)}
                              className="p-1 rounded disabled:opacity-25 hover:bg-white/10 cursor-pointer"
                              title="Turunkan"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeLessonRow(row.localKey)}
                              className="p-1 rounded text-red-400 hover:bg-red-500/15 cursor-pointer"
                              title="Hapus materi"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </aside>

                {/* Active Lesson Editor & Live Side-by-Side Preview */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 min-w-0">
                  {activeLesson ? (
                    <>
                      {/* Active Lesson Metadata Row */}
                      <div
                        className="rounded-2xl p-3.5 space-y-2.5"
                        style={{
                          background: 'var(--bg-surface)',
                          border: '1px solid var(--border-color)',
                        }}
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                          <input
                            type="text"
                            value={activeLesson.judul}
                            onChange={(e) =>
                              updateLessonRow(activeLesson.localKey, { judul: e.target.value })
                            }
                            placeholder="Judul Materi (misal: 1. Tinjauan Pustaka)"
                            required
                            className="input-dark sm:col-span-6 !py-2"
                          />
                          <select
                            value={activeLesson.tipeSumber}
                            onChange={(e) =>
                              updateLessonRow(activeLesson.localKey, {
                                tipeSumber: e.target.value as LessonSourceType,
                              })
                            }
                            className="input-dark sm:col-span-3 !py-2"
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
                            value={activeLesson.durationLabel}
                            onChange={(e) =>
                              updateLessonRow(activeLesson.localKey, {
                                durationLabel: e.target.value,
                              })
                            }
                            placeholder="5 min"
                            className="input-dark sm:col-span-3 !py-2"
                          />
                        </div>

                        <div className="flex flex-col sm:flex-row gap-2">
                          <input
                            type="text"
                            value={activeLesson.urlSumber}
                            onChange={(e) =>
                              updateLessonRow(activeLesson.localKey, { urlSumber: e.target.value })
                            }
                            placeholder="Link / URL Video atau Dokumen (Opsional jika materi teks saja)"
                            className="input-dark flex-1 !py-2"
                          />
                          <div className="flex items-center gap-2">
                            <label className="btn-outline-emerald !py-2 !px-3.5 !text-xs flex-1 sm:flex-none min-h-[40px]">
                              <Upload className="w-3.5 h-3.5" />
                              <span>{activeLesson.uploading ? 'Mengunggah...' : 'Upload File'}</span>
                              <input
                                type="file"
                                accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4,.png,.jpg,.jpeg,.zip"
                                className="hidden"
                                disabled={activeLesson.uploading}
                                onChange={(e) =>
                                  void handleUploadLessonFile(
                                    activeLesson.localKey,
                                    e.target.files?.[0] || null
                                  )
                                }
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => removeLessonRow(activeLesson.localKey)}
                              className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-red-500/15 text-red-400 border border-red-500/30 cursor-pointer"
                              aria-label="Hapus materi aktif"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Side-by-Side Notion-Style Editor + Live Preview */}
                      <RichArticleEditor
                        key={activeLesson.localKey}
                        value={activeLesson.content}
                        onChange={(val) =>
                          updateLessonRow(activeLesson.localKey, { content: val })
                        }
                        mediaUrl={activeLesson.urlSumber}
                        mediaType={activeLesson.tipeSumber}
                        moduleTitle={judul || activeLesson.judul}
                      />
                    </>
                  ) : (
                    <div className="py-12 text-center space-y-3">
                      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                        Belum ada materi di modul ini.
                      </p>
                      <button type="button" onClick={addLessonRow} className="btn-emerald !text-xs">
                        + Tambah Materi Pertama
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Sticky Modal Footer */}
              <div
                className="px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0 safe-bottom"
                style={{
                  background: 'var(--bg-sidebar)',
                  borderTop: '1px solid var(--border-color)',
                }}
              >
                <span className="hidden sm:inline text-xs" style={{ color: 'var(--text-muted)' }}>
                  Total {lessons.length} materi dalam modul ini
                </span>
                <div className="flex items-center gap-2.5 ml-auto">
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setModalOpen(false)}
                    className="btn-outline !py-2.5 !px-4 min-h-[44px]"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-emerald !py-2.5 !px-6 min-h-[44px]"
                  >
                    {saving ? 'Menyimpan...' : 'Simpan Modul'}
                  </button>
                </div>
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
