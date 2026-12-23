'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  Download,
  Edit3,
  FolderPlus,
  Search,
  Star,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { usePortal } from '@/components/lms/PortalContext';
import { useToast } from '@/components/ui/ToastProvider';
import { ConfirmModal } from '@/components/ui/ConfirmModal';
import type {
  AccountStatus,
  LessonItem,
  LessonSourceType,
  ModerationStatus,
  ModuleStatus,
  ModuleWithLessons,
  StudentRecapItem,
  TestimonialItem,
  UserProfile,
  UserRole,
} from '@/types/lms';

type AdminTab = 'modul' | 'users' | 'progress' | 'testi';

export function AdminPanelClient({ currentAdminId }: { currentAdminId: string }) {
  const { showToast } = useToast();
  const { refreshAll } = usePortal();

  const [activeTab, setActiveTab] = useState<AdminTab>('modul');

  // Tab 1: Modules & Lessons state
  const [modules, setModules] = useState<ModuleWithLessons[]>([]);
  const [loadingModules, setLoadingModules] = useState(false);
  const [expandedModuleId, setExpandedModuleId] = useState<string | null>(null);

  // Modal Create / Edit Module
  const [modModalOpen, setModModalOpen] = useState(false);
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [modJudul, setModJudul] = useState('');
  const [modKategori, setModKategori] = useState('');
  const [modDeskripsi, setModDeskripsi] = useState('');
  const [modUrutan, setModUrutan] = useState(1);
  const [modStatus, setModStatus] = useState<ModuleStatus>('Publish');
  const [savingModule, setSavingModule] = useState(false);

  // Form Create / Edit Lesson
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonModuleId, setLessonModuleId] = useState('');
  const [lessonJudul, setLessonJudul] = useState('');
  const [lessonTipe, setLessonTipe] = useState<LessonSourceType>('YouTube');
  const [lessonUrl, setLessonUrl] = useState('');
  const [lessonStoragePath, setLessonStoragePath] = useState('');
  const [lessonFile, setLessonFile] = useState<File | null>(null);
  const [lessonDurasi, setLessonDurasi] = useState(5);
  const [lessonUrutan, setLessonUrutan] = useState(1);
  const [lessonCatatan, setLessonCatatan] = useState('');
  const [savingLesson, setSavingLesson] = useState(false);

  // Tab 2: Users state
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [userSearch, setUserSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('');
  const [userPage, setUserPage] = useState(1);
  const [userTotalPages, setUserTotalPages] = useState(1);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Tab 3: Progress Recap state
  const [recap, setRecap] = useState<StudentRecapItem[]>([]);
  const [recapSearch, setRecapSearch] = useState('');
  const [recapPage, setRecapPage] = useState(1);
  const [recapTotalPages, setRecapTotalPages] = useState(1);
  const [loadingRecap, setLoadingRecap] = useState(false);

  // Tab 4: Testimonials state
  const [allTesti, setAllTesti] = useState<TestimonialItem[]>([]);
  const [loadingTesti, setLoadingTesti] = useState(false);

  // Shared Confirm Delete Dialog
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  }>({
    open: false,
    title: '',
    description: '',
    onConfirm: async () => {},
  });
  const [confirmBusy, setConfirmBusy] = useState(false);

  // --------------------------------------------------------------------------
  // LOADERS
  // --------------------------------------------------------------------------
  const loadModules = useCallback(async () => {
    setLoadingModules(true);
    try {
      const res = await fetch('/api/catalog?includeDraft=true&limit=50', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        const list = (json.data || []) as ModuleWithLessons[];
        setModules(list);
        setLessonModuleId((prev) => prev || list[0]?.id || '');
      }
    } catch {
      showToast('Gagal memuat daftar modul admin.', 'danger');
    } finally {
      setLoadingModules(false);
    }
  }, [showToast]);

  const loadUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const params = new URLSearchParams({
        search: userSearch,
        status: userStatusFilter,
        page: String(userPage),
        limit: '20',
      });
      const res = await fetch(`/api/admin/users?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        setUsers(json.data || []);
        setUserTotalPages(json.pagination?.totalPages || 1);
      }
    } catch {
      showToast('Gagal memuat daftar member.', 'danger');
    } finally {
      setLoadingUsers(false);
    }
  }, [showToast, userPage, userSearch, userStatusFilter]);

  const loadRecap = useCallback(async () => {
    setLoadingRecap(true);
    try {
      const params = new URLSearchParams({
        search: recapSearch,
        page: String(recapPage),
        limit: '20',
      });
      const res = await fetch(`/api/admin/recap?${params.toString()}`, { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        setRecap(json.data || []);
        setRecapTotalPages(json.pagination?.totalPages || 1);
      }
    } catch {
      showToast('Gagal memuat rekap progres.', 'danger');
    } finally {
      setLoadingRecap(false);
    }
  }, [recapPage, recapSearch, showToast]);

  const loadTestimonials = useCallback(async () => {
    setLoadingTesti(true);
    try {
      const res = await fetch('/api/testimonials?scope=all', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        setAllTesti(json.data || []);
      }
    } catch {
      showToast('Gagal memuat data testimoni.', 'danger');
    } finally {
      setLoadingTesti(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadModules();
  }, [loadModules]);

  useEffect(() => {
    if (activeTab === 'users') void loadUsers();
  }, [activeTab, loadUsers]);

  useEffect(() => {
    if (activeTab === 'progress') void loadRecap();
  }, [activeTab, loadRecap]);

  useEffect(() => {
    if (activeTab === 'testi') void loadTestimonials();
  }, [activeTab, loadTestimonials]);

  // --------------------------------------------------------------------------
  // MODULE HANDLERS
  // --------------------------------------------------------------------------
  function openCreateModuleModal() {
    setEditingModuleId(null);
    setModJudul('');
    setModKategori('');
    setModDeskripsi('');
    setModUrutan(modules.length + 1);
    setModStatus('Publish');
    setModModalOpen(true);
  }

  function openEditModuleModal(mod: ModuleWithLessons) {
    setEditingModuleId(mod.id);
    setModJudul(mod.judul);
    setModKategori(mod.kategori);
    setModDeskripsi(mod.deskripsi);
    setModUrutan(mod.urutan);
    setModStatus(mod.status);
    setModModalOpen(true);
  }

  async function handleSaveModule(e: React.FormEvent) {
    e.preventDefault();
    if (savingModule) return;
    setSavingModule(true);
    try {
      const res = await fetch('/api/admin/modules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingModuleId || undefined,
          judul: modJudul.trim(),
          kategori: modKategori.trim(),
          deskripsi: modDeskripsi.trim(),
          urutan: Number(modUrutan) || 1,
          status: modStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal menyimpan modul.', 'danger');
        return;
      }
      showToast(json.message, 'success');
      setModModalOpen(false);
      await Promise.all([loadModules(), refreshAll()]);
    } catch {
      showToast('Kesalahan jaringan saat menyimpan modul.', 'danger');
    } finally {
      setSavingModule(false);
    }
  }

  function requestDeleteModule(mod: ModuleWithLessons) {
    setConfirmState({
      open: true,
      title: `Hapus Modul ${mod.moduleCode}?`,
      description: `Modul "${mod.judul}" beserta seluruh materi (${mod.totalMateri} materi) di dalamnya akan dihapus permanen.`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/modules?id=${encodeURIComponent(mod.id)}`, {
          method: 'DELETE',
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          showToast(json.message || 'Gagal menghapus modul.', 'danger');
          return;
        }
        showToast(json.message, 'success');
        await Promise.all([loadModules(), refreshAll()]);
      },
    });
  }

  // --------------------------------------------------------------------------
  // LESSON HANDLERS
  // --------------------------------------------------------------------------
  function startEditLesson(lesson: LessonItem) {
    setEditingLessonId(lesson.id);
    setLessonModuleId(lesson.moduleId);
    setLessonJudul(lesson.judul);
    setLessonTipe(lesson.tipeSumber);
    setLessonUrl(lesson.urlSumber);
    setLessonStoragePath(lesson.storagePath);
    setLessonFile(null);
    setLessonDurasi(lesson.durasi);
    setLessonUrutan(lesson.urutan);
    setLessonCatatan(lesson.catatan);
    document.getElementById('lesson-form-card')?.scrollIntoView({ behavior: 'smooth' });
  }

  function resetLessonForm() {
    setEditingLessonId(null);
    setLessonJudul('');
    setLessonTipe('YouTube');
    setLessonUrl('');
    setLessonStoragePath('');
    setLessonFile(null);
    setLessonDurasi(5);
    setLessonUrutan(1);
    setLessonCatatan('');
  }

  async function handleSaveLesson(e: React.FormEvent) {
    e.preventDefault();
    if (savingLesson) return;
    if (!lessonModuleId) {
      showToast('Buat atau pilih modul tujuan terlebih dahulu.', 'danger');
      return;
    }

    setSavingLesson(true);
    try {
      let finalUrl = lessonUrl.trim();
      let finalStoragePath = lessonStoragePath;

      if (lessonTipe === 'StorageFile' && lessonFile) {
        const fd = new FormData();
        fd.append('file', lessonFile);
        const upRes = await fetch('/api/admin/upload', {
          method: 'POST',
          body: fd,
        });
        const upJson = await upRes.json();
        if (!upRes.ok || !upJson.success) {
          showToast(upJson.message || 'Gagal mengunggah file ke Supabase Storage.', 'danger');
          return;
        }
        finalUrl = upJson.url;
        finalStoragePath = upJson.storagePath;
      } else if (lessonTipe === 'StorageFile' && !finalUrl) {
        showToast('Silakan pilih berkas file untuk diunggah ke Supabase Storage.', 'danger');
        return;
      }

      const res = await fetch('/api/admin/lessons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: editingLessonId || undefined,
          moduleId: lessonModuleId,
          judul: lessonJudul.trim(),
          tipeSumber: lessonTipe,
          urlSumber: finalUrl,
          storagePath: finalStoragePath,
          durasi: Number(lessonDurasi) || 0,
          urutan: editingLessonId ? Number(lessonUrutan) || 1 : undefined,
          catatan: lessonCatatan.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal menyimpan materi.', 'danger');
        return;
      }

      showToast(json.message, 'success');
      resetLessonForm();
      await Promise.all([loadModules(), refreshAll()]);
    } catch {
      showToast('Kesalahan jaringan saat menyimpan materi.', 'danger');
    } finally {
      setSavingLesson(false);
    }
  }

  function requestDeleteLesson(lesson: LessonItem) {
    setConfirmState({
      open: true,
      title: `Hapus Materi ${lesson.lessonCode}?`,
      description: `Materi "${lesson.judul}" akan dihapus dari modul ini.`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/lessons?id=${encodeURIComponent(lesson.id)}`, {
          method: 'DELETE',
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          showToast(json.message || 'Gagal menghapus materi.', 'danger');
          return;
        }
        showToast(json.message, 'success');
        await Promise.all([loadModules(), refreshAll()]);
      },
    });
  }

  // --------------------------------------------------------------------------
  // USER & MODERATION HANDLERS
  // --------------------------------------------------------------------------
  async function handleUpdateUser(
    userId: string,
    payload: { status?: AccountStatus; role?: UserRole }
  ) {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId, ...payload }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast(json.message || 'Gagal mengubah akun member.', 'danger');
        return;
      }
      showToast(json.message, 'success');
      await loadUsers();
    } catch {
      showToast('Gagal menghubungi server.', 'danger');
    }
  }

  async function handleModerateTesti(id: string, status: ModerationStatus) {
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
      showToast('Gagal menghubungi server.', 'danger');
    }
  }

  function requestDeleteTesti(item: TestimonialItem) {
    setConfirmState({
      open: true,
      title: 'Hapus Testimoni?',
      description: `Testimoni dari "${item.nama}" akan dihapus permanen.`,
      onConfirm: async () => {
        const res = await fetch(`/api/admin/testimonials?id=${encodeURIComponent(item.id)}`, {
          method: 'DELETE',
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          showToast(json.message || 'Gagal menghapus testimoni.', 'danger');
          return;
        }
        showToast(json.message, 'success');
        await Promise.all([loadTestimonials(), refreshAll()]);
      },
    });
  }

  function handleExportCsv() {
    const params = new URLSearchParams({ format: 'csv', search: recapSearch });
    window.open(`/api/admin/recap?${params.toString()}`, '_blank');
    showToast('Mengunduh file CSV rekap progres member...', 'success');
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#00E599]/15 border border-[#00E599]/60 text-[#00E599] text-[10.5px] font-bold uppercase tracking-wider mb-2">
          Admin Dashboard
        </div>
        <h1 className="font-heading text-[24px] sm:text-[28px] font-bold text-white">
          Panel Pengelolaan Academy AI
        </h1>
        <p className="text-[13.5px] text-slate-400 mt-1">
          Kelola modul, unggah materi (Supabase Storage / YouTube / Link), approval member, dan
          pantau progres belajar.
        </p>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { key: 'modul', label: 'Kelola Modul & Materi', icon: BookOpen },
            { key: 'users', label: 'Approval Member & Akun', icon: Users },
            { key: 'progress', label: 'Rekap Progres Belajar', icon: BarChart3 },
            { key: 'testi', label: 'Moderasi Testimoni', icon: Star },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-[12.5px] font-semibold border transition-all cursor-pointer ${
                active
                  ? 'bg-[#00E599]/10 border-[#00E599] text-[#00E599]'
                  : 'bg-[#0F172A] border-[#1E293B] text-slate-400 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ====================================================================
          TAB 1: KELOLA MODUL & MATERI
         ==================================================================== */}
      {activeTab === 'modul' && (
        <div className="space-y-6">
          <div className="surface-card overflow-hidden">
            <div className="px-5 py-4 border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-heading text-[16px] font-bold text-white">
                Daftar Modul Kursus ({modules.length})
              </h3>
              <button
                type="button"
                onClick={openCreateModuleModal}
                className="btn-emerald !py-2 !px-3.5 !text-xs"
              >
                <FolderPlus className="w-4 h-4" />
                <span>Buat Modul Baru</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="app-table">
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Judul Modul</th>
                    <th>Kategori</th>
                    <th>Materi</th>
                    <th>Durasi</th>
                    <th>Status</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingModules ? (
                    <tr>
                      <td colSpan={7} className="text-center text-slate-400 py-8">
                        Memuat daftar modul...
                      </td>
                    </tr>
                  ) : modules.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center text-slate-400 py-8">
                        Belum ada modul. Klik &ldquo;Buat Modul Baru&rdquo; untuk memulai.
                      </td>
                    </tr>
                  ) : (
                    modules.map((m) => (
                      <React.Fragment key={m.id}>
                        <tr>
                          <td>
                            <code className="text-xs text-sky-400">{m.moduleCode}</code>
                          </td>
                          <td className="font-semibold text-white">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedModuleId((prev) => (prev === m.id ? null : m.id))
                              }
                              className="text-left hover:text-[#00E599] transition-colors cursor-pointer"
                            >
                              {m.judul}
                            </button>
                          </td>
                          <td>
                            <span className="px-2 py-0.5 rounded bg-[#00E599]/10 text-[#00E599] text-[11px] font-bold">
                              {m.kategori}
                            </span>
                          </td>
                          <td>{m.totalMateri} Materi</td>
                          <td>{m.totalDurasi} Min</td>
                          <td>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                m.status === 'Publish'
                                  ? 'bg-[#00E599]/15 text-[#00E599] border-[#00E599]/30'
                                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              }`}
                            >
                              {m.status}
                            </span>
                          </td>
                          <td>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedModuleId((prev) => (prev === m.id ? null : m.id))
                                }
                                className="btn-outline !py-1 !px-2.5 !text-[11.5px] !rounded-lg"
                              >
                                {expandedModuleId === m.id ? 'Tutup Materi' : 'Lihat Materi'}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModuleModal(m)}
                                className="p-1.5 rounded-lg bg-[#0B111D] border border-[#1E293B] text-slate-300 hover:border-[#00E599] hover:text-[#00E599] cursor-pointer"
                                title="Edit Modul"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => requestDeleteModule(m)}
                                className="p-1.5 rounded-lg bg-[#0B111D] border border-[#1E293B] text-red-400 hover:border-red-400 cursor-pointer"
                                title="Hapus Modul"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>

                        {expandedModuleId === m.id && (
                          <tr>
                            <td colSpan={7} className="!bg-[#0B111D]/80 !p-4">
                              <div className="text-xs font-bold text-[#00E599] uppercase mb-2.5">
                                Daftar Materi di {m.moduleCode} ({m.materiList.length})
                              </div>
                              {m.materiList.length === 0 ? (
                                <p className="text-xs text-slate-400">
                                  Belum ada materi di dalam modul ini.
                                </p>
                              ) : (
                                <div className="space-y-2">
                                  {m.materiList.map((lesson) => (
                                    <div
                                      key={lesson.id}
                                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#0F172A] border border-[#1E293B] px-3.5 py-2.5 text-xs"
                                    >
                                      <div className="min-w-0">
                                        <span className="text-sky-400 font-mono mr-2">
                                          {lesson.lessonCode}
                                        </span>
                                        <span className="font-semibold text-white">
                                          {lesson.judul}
                                        </span>
                                        <span className="text-slate-400 ml-2">
                                          ({lesson.tipeSumber} • {lesson.durasi} min)
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                          type="button"
                                          onClick={() => startEditLesson(lesson)}
                                          className="btn-outline !py-1 !px-2.5 !text-[11px] !rounded-lg"
                                        >
                                          Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => requestDeleteLesson(lesson)}
                                          className="px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-[11px] font-semibold cursor-pointer"
                                        >
                                          Hapus
                                        </button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Add / Edit Lesson Card */}
          <div id="lesson-form-card" className="surface-card p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <div className="flex items-center gap-2 text-[#00E599]">
                <Upload className="w-4 h-4" />
                <h3 className="font-heading text-[16px] font-bold">
                  {editingLessonId
                    ? 'Edit Materi Pembelajaran'
                    : 'Tambah / Unggah Materi Baru ke Modul'}
                </h3>
              </div>
              {editingLessonId && (
                <button
                  type="button"
                  onClick={resetLessonForm}
                  className="btn-outline !py-1 !px-3 !text-xs"
                >
                  Batal Edit
                </button>
              )}
            </div>
            <p className="text-xs text-slate-400 mb-5">
              Dukungan multi-sumber: Unggah file PDF, Word, Excel, Slide, atau MP4 langsung ke
              Supabase Storage (maks 50 MB) atau masukkan link YouTube / Google Drive / URL
              eksternal.
            </p>

            <form onSubmit={handleSaveLesson} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    Pilih Modul
                  </label>
                  <select
                    value={lessonModuleId}
                    onChange={(e) => setLessonModuleId(e.target.value)}
                    required
                    className="input-dark"
                  >
                    {modules.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.moduleCode} - {m.judul}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    Judul Materi / Episode
                  </label>
                  <input
                    type="text"
                    value={lessonJudul}
                    onChange={(e) => setLessonJudul(e.target.value)}
                    placeholder="Contoh: 1. Pengenalan Arsitektur AI"
                    required
                    className="input-dark"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    Tipe Sumber
                  </label>
                  <select
                    value={lessonTipe}
                    onChange={(e) => setLessonTipe(e.target.value as LessonSourceType)}
                    className="input-dark"
                  >
                    <option value="YouTube">Video YouTube (Embed Link)</option>
                    <option value="StorageFile">
                      Unggah File ke Supabase Storage (PDF/Docx/Excel/Video)
                    </option>
                    <option value="DriveFile">Link Google Drive Preview</option>
                    <option value="LinkEksternal">Link Eksternal URL</option>
                  </select>
                </div>

                {lessonTipe === 'StorageFile' ? (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                      Pilih File dari Komputer / HP (Maks 50 MB)
                    </label>
                    <input
                      type="file"
                      onChange={(e) => setLessonFile(e.target.files?.[0] || null)}
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.mp4,.webm,.png,.jpg,.jpeg,.zip"
                      className="input-dark !py-2"
                    />
                    {lessonUrl && !lessonFile && (
                      <p className="text-[11px] text-[#00E599] mt-1 truncate">
                        File terpasang saat ini: {lessonStoragePath || lessonUrl}
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                      URL Video / Sumber Eksternal
                    </label>
                    <input
                      type="url"
                      value={lessonUrl}
                      onChange={(e) => setLessonUrl(e.target.value)}
                      placeholder="https://www.youtube.com/watch?v=..."
                      required
                      className="input-dark"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    Estimasi Durasi (Menit)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={lessonDurasi}
                    onChange={(e) => setLessonDurasi(Number(e.target.value))}
                    className="input-dark"
                  />
                </div>

                {editingLessonId && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                      Urutan Materi
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={lessonUrutan}
                      onChange={(e) => setLessonUrutan(Number(e.target.value))}
                      className="input-dark"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Catatan / Rangkuman Materi
                </label>
                <textarea
                  rows={2}
                  value={lessonCatatan}
                  onChange={(e) => setLessonCatatan(e.target.value)}
                  placeholder="Catatan panduan atau ringkasan tugas..."
                  className="input-dark resize-none"
                />
              </div>

              <button type="submit" disabled={savingLesson} className="btn-emerald">
                {savingLesson
                  ? 'Mengunggah & Menyimpan...'
                  : editingLessonId
                    ? 'Simpan Perubahan Materi'
                    : 'Simpan & Publikasikan Materi'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ====================================================================
          TAB 2: APPROVAL MEMBER & AKUN
         ==================================================================== */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
                placeholder="Cari nama, username, email, atau WA..."
                className="input-dark !pl-10"
              />
            </div>

            <select
              value={userStatusFilter}
              onChange={(e) => {
                setUserStatusFilter(e.target.value);
                setUserPage(1);
              }}
              className="input-dark !w-auto min-w-[160px]"
            >
              <option value="">Semua Status</option>
              <option value="Pending">Pending</option>
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>

          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="app-table">
                <thead>
                  <tr>
                    <th>ID Member</th>
                    <th>Nama & Email</th>
                    <th>Username</th>
                    <th>WhatsApp</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Aksi Approval</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingUsers ? (
                    <tr>
                      <td colSpan={7} className="text-center text-slate-400 py-8">
                        Memuat daftar member...
                      </td>
                    </tr>
                  ) : users.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center text-slate-400 py-8">
                        Tidak ada member ditemukan.
                      </td>
                    </tr>
                  ) : (
                    users.map((u) => {
                      const isSelf = u.id === currentAdminId;
                      const cleanWa = u.whatsapp.replace(/[^0-9]/g, '');
                      const waUrl = cleanWa.startsWith('0')
                        ? `https://wa.me/62${cleanWa.slice(1)}`
                        : `https://wa.me/${cleanWa}`;
                      return (
                        <tr key={u.id}>
                          <td>
                            <code className="text-xs text-sky-400">{u.userCode}</code>
                          </td>
                          <td>
                            <div className="font-semibold text-white">{u.nama}</div>
                            <div className="text-[11px] text-slate-400">{u.email}</div>
                          </td>
                          <td>{u.username}</td>
                          <td>
                            {cleanWa ? (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#00E599] hover:underline"
                              >
                                {u.whatsapp}
                              </a>
                            ) : (
                              '-'
                            )}
                          </td>
                          <td>
                            <select
                              value={u.role}
                              disabled={isSelf}
                              onChange={(e) =>
                                void handleUpdateUser(u.id, { role: e.target.value as UserRole })
                              }
                              className="bg-[#0B111D] border border-[#1E293B] rounded-lg px-2 py-1 text-xs text-white disabled:opacity-60"
                            >
                              <option value="Member">Member</option>
                              <option value="Admin">Admin</option>
                            </select>
                          </td>
                          <td>
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                u.status === 'Active'
                                  ? 'bg-[#00E599]/15 text-[#00E599] border-[#00E599]/30'
                                  : u.status === 'Pending'
                                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                    : 'bg-red-500/15 text-red-400 border-red-500/30'
                              }`}
                            >
                              {u.status}
                            </span>
                          </td>
                          <td>
                            {isSelf ? (
                              <span className="text-xs text-slate-500">Akun Anda</span>
                            ) : u.status !== 'Active' ? (
                              <button
                                type="button"
                                onClick={() => void handleUpdateUser(u.id, { status: 'Active' })}
                                className="btn-emerald !py-1 !px-2.5 !text-xs !rounded-lg"
                              >
                                <Check className="w-3.5 h-3.5" />
                                <span>Aktifkan</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  void handleUpdateUser(u.id, { status: 'Suspended' })
                                }
                                className="btn-outline !py-1 !px-2.5 !text-xs !rounded-lg"
                              >
                                Nonaktifkan
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {userTotalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={userPage <= 1}
                onClick={() => setUserPage((p) => p - 1)}
                className="btn-outline !py-1.5 !px-3 !text-xs"
              >
                Sebelumnya
              </button>
              <span className="text-xs text-slate-400">
                Halaman {userPage} dari {userTotalPages}
              </span>
              <button
                type="button"
                disabled={userPage >= userTotalPages}
                onClick={() => setUserPage((p) => p + 1)}
                className="btn-outline !py-1.5 !px-3 !text-xs"
              >
                Berikutnya
              </button>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          TAB 3: REKAP PROGRES BELAJAR + EXPORT CSV
         ==================================================================== */}
      {activeTab === 'progress' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={recapSearch}
                onChange={(e) => {
                  setRecapSearch(e.target.value);
                  setRecapPage(1);
                }}
                placeholder="Cari member..."
                className="input-dark !pl-10"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="btn-outline-emerald !py-2 !px-4 !text-xs"
            >
              <Download className="w-4 h-4" />
              <span>Export Rekap ke CSV</span>
            </button>
          </div>

          <div className="surface-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="app-table">
                <thead>
                  <tr>
                    <th>Nama Member</th>
                    <th>WhatsApp</th>
                    <th>Materi Selesai</th>
                    <th>Progress</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {loadingRecap ? (
                    <tr>
                      <td colSpan={5} className="text-center text-slate-400 py-8">
                        Memuat rekap progres...
                      </td>
                    </tr>
                  ) : recap.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="text-center text-slate-400 py-8">
                        Belum ada data progres member.
                      </td>
                    </tr>
                  ) : (
                    recap.map((s) => (
                      <tr key={s.id}>
                        <td>
                          <div className="font-semibold text-white">
                            {s.nama}{' '}
                            <span className="text-slate-400 font-normal">({s.username})</span>
                          </div>
                          <div className="text-[11px] text-slate-500">{s.userCode}</div>
                        </td>
                        <td>{s.whatsapp || '-'}</td>
                        <td>
                          {s.materiSelesai} dari {s.totalMateri} Materi
                        </td>
                        <td className="min-w-[160px]">
                          <div className="flex items-center gap-2.5">
                            <div className="flex-1 h-2 bg-[#1E293B] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#00E599]"
                                style={{ width: `${s.persen}%` }}
                              />
                            </div>
                            <span className="text-xs font-bold text-[#00E599]">{s.persen}%</span>
                          </div>
                        </td>
                        <td>
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#00E599]/15 text-[#00E599] border border-[#00E599]/30">
                            {s.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {recapTotalPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                disabled={recapPage <= 1}
                onClick={() => setRecapPage((p) => p - 1)}
                className="btn-outline !py-1.5 !px-3 !text-xs"
              >
                Sebelumnya
              </button>
              <span className="text-xs text-slate-400">
                Halaman {recapPage} dari {recapTotalPages}
              </span>
              <button
                type="button"
                disabled={recapPage >= recapTotalPages}
                onClick={() => setRecapPage((p) => p + 1)}
                className="btn-outline !py-1.5 !px-3 !text-xs"
              >
                Berikutnya
              </button>
            </div>
          )}
        </div>
      )}

      {/* ====================================================================
          TAB 4: MODERASI TESTIMONI
         ==================================================================== */}
      {activeTab === 'testi' && (
        <div className="surface-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="app-table">
              <thead>
                <tr>
                  <th>Pengirim</th>
                  <th>Profesi / Web App</th>
                  <th>Rating</th>
                  <th>Isi Testimoni</th>
                  <th>Status</th>
                  <th>Moderasi</th>
                </tr>
              </thead>
              <tbody>
                {loadingTesti ? (
                  <tr>
                    <td colSpan={6} className="text-center text-slate-400 py-8">
                      Memuat daftar testimoni...
                    </td>
                  </tr>
                ) : allTesti.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center text-slate-400 py-8">
                      Belum ada testimoni masuk.
                    </td>
                  </tr>
                ) : (
                  allTesti.map((t) => (
                    <tr key={t.id}>
                      <td className="font-semibold text-white">{t.nama}</td>
                      <td>{t.profesi}</td>
                      <td>
                        <div className="flex items-center gap-0.5 text-[#00E599]">
                          {Array.from({ length: t.rating }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5" fill="currentColor" />
                          ))}
                        </div>
                      </td>
                      <td className="max-w-[300px] text-xs text-slate-300">
                        &ldquo;{t.isi}&rdquo;
                      </td>
                      <td>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                            t.status === 'Approved'
                              ? 'bg-[#00E599]/15 text-[#00E599] border-[#00E599]/30'
                              : t.status === 'Pending'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : 'bg-red-500/15 text-red-400 border-red-500/30'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1.5">
                          {t.status !== 'Approved' ? (
                            <button
                              type="button"
                              onClick={() => void handleModerateTesti(t.id, 'Approved')}
                              className="btn-emerald !py-1 !px-2.5 !text-xs !rounded-lg"
                            >
                              Setujui
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleModerateTesti(t.id, 'Pending')}
                              className="btn-outline !py-1 !px-2.5 !text-xs !rounded-lg"
                            >
                              Tarik
                            </button>
                          )}
                          {t.status !== 'Rejected' && (
                            <button
                              type="button"
                              onClick={() => void handleModerateTesti(t.id, 'Rejected')}
                              className="btn-outline !py-1 !px-2.5 !text-xs !rounded-lg"
                            >
                              Tolak
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => requestDeleteTesti(t)}
                            className="p-1.5 rounded-lg bg-[#0B111D] border border-[#1E293B] text-red-400 hover:border-red-400 cursor-pointer"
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
      )}

      {/* ====================================================================
          MODAL: CREATE / EDIT MODULE
         ==================================================================== */}
      {modModalOpen && (
        <div
          className="fixed inset-0 z-[1050] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingModule) setModModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-[20px] bg-[#0F172A] border border-[#1E293B] shadow-2xl overflow-hidden animate-fade-in">
            <div className="flex items-center justify-between px-6 py-4 border-b border-[#1E293B]">
              <h3 className="font-heading text-[17px] font-bold text-white">
                {editingModuleId ? 'Edit Modul Kurikulum' : 'Buat Modul Kurikulum Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setModModalOpen(false)}
                disabled={savingModule}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModule} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Judul Modul
                </label>
                <input
                  type="text"
                  value={modJudul}
                  onChange={(e) => setModJudul(e.target.value)}
                  placeholder="Contoh: DASAR PROMPTING AI"
                  required
                  className="input-dark"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    Kategori
                  </label>
                  <input
                    type="text"
                    value={modKategori}
                    onChange={(e) => setModKategori(e.target.value)}
                    placeholder="Antigravity IDE / Umum / Gemini Web"
                    required
                    className="input-dark"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                    Status Publikasi
                  </label>
                  <select
                    value={modStatus}
                    onChange={(e) => setModStatus(e.target.value as ModuleStatus)}
                    className="input-dark"
                  >
                    <option value="Publish">Publish</option>
                    <option value="Draft">Draft</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Deskripsi Modul
                </label>
                <textarea
                  rows={3}
                  value={modDeskripsi}
                  onChange={(e) => setModDeskripsi(e.target.value)}
                  placeholder="Penjelasan singkat tujuan modul ini..."
                  required
                  className="input-dark resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Nomor Urutan Tampil
                </label>
                <input
                  type="number"
                  min={1}
                  value={modUrutan}
                  onChange={(e) => setModUrutan(Number(e.target.value))}
                  className="input-dark"
                />
              </div>

              <button type="submit" disabled={savingModule} className="btn-emerald w-full">
                {savingModule ? 'Menyimpan...' : 'Simpan Modul'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Custom Confirm Dialog */}
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel="Ya, Hapus"
        cancelLabel="Batal"
        variant="danger"
        loading={confirmBusy}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
        onConfirm={async () => {
          setConfirmBusy(true);
          try {
            await confirmState.onConfirm();
            setConfirmState((s) => ({ ...s, open: false }));
          } finally {
            setConfirmBusy(false);
          }
        }}
      />
    </div>
  );
}
