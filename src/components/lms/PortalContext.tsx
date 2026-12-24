'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { appCache } from '@/lib/cache';
import { isModuleLockedForDemo } from '@/lib/demo';
import { getJakartaDateString } from '@/lib/media';
import { useToast } from '@/components/ui/ToastProvider';
import { TestimoniModal } from '@/components/lms/TestimoniModal';
import type { PortalBootstrapData } from '@/lib/portal-data';
import type {
  CatalogResponse,
  DashboardData,
  FavoriteItem,
  ModuleWithLessons,
  TestimonialItem,
  UserProfile,
} from '@/types/lms';

interface PortalContextValue {
  user: UserProfile;
  dashboard: DashboardData | null;
  favorites: FavoriteItem[];
  favoriteTargetIds: Set<string>;
  testimonials: TestimonialItem[];
  catalogModules: ModuleWithLessons[];
  catalogCategories: Record<string, number>;
  catalogPagination: { page: number; limit: number; total: number; totalPages: number };
  catalogLoading: boolean;
  loadingSync: boolean;
  isLightTheme: boolean;
  toggleTheme: () => void;
  fetchCatalog: (opts?: {
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
    force?: boolean;
  }) => Promise<CatalogResponse | null>;
  loadModuleDetail: (
    moduleId: string,
    opts?: { includeDraft?: boolean; force?: boolean }
  ) => Promise<ModuleWithLessons | null>;
  prefetchModuleDetail: (moduleId: string) => void;
  fetchDashboard: (force?: boolean) => Promise<DashboardData | null>;
  fetchFavorites: (force?: boolean) => Promise<FavoriteItem[]>;
  fetchTestimonials: (force?: boolean) => Promise<TestimonialItem[]>;
  refreshAll: () => Promise<void>;
  openModule: (moduleId: string, lessonId?: string) => void;
  openTestimoniModal: () => void;
  openLockedModal: () => void;
  toggleLessonComplete: (moduleId: string, lessonId: string) => Promise<boolean>;
  toggleFavorite: (
    tipe: 'Modul' | 'Materi',
    targetId: string,
    judul: string,
    deskripsi: string
  ) => Promise<void>;
  saveCodeSnippet: (opts: {
    moduleTitle: string;
    lang: string;
    code: string;
  }) => Promise<void>;
  deleteFavoriteById: (favoriteId: string) => Promise<void>;
  invalidatePortalData: () => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({
  initialUser,
  initialBootstrap,
  children,
}: {
  initialUser: UserProfile;
  initialBootstrap?: PortalBootstrapData;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [user] = useState<UserProfile>(initialUser);
  const [dashboard, setDashboard] = useState<DashboardData | null>(
    initialBootstrap?.dashboard ?? null
  );
  const [favorites, setFavorites] = useState<FavoriteItem[]>(
    initialBootstrap?.favorites ?? []
  );
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [catalogModules, setCatalogModules] = useState<ModuleWithLessons[]>(
    initialBootstrap?.catalog.data ?? []
  );
  const [catalogCategories, setCatalogCategories] = useState<Record<string, number>>(
    initialBootstrap?.catalog.categories ?? { 'Semua Modul': 0 }
  );
  const [catalogPagination, setCatalogPagination] = useState(
    initialBootstrap?.catalog.pagination ?? {
      page: 1,
      limit: 50,
      total: 0,
      totalPages: 1,
    }
  );
  const [catalogLoading, setCatalogLoading] = useState(!initialBootstrap);
  const [loadingSync, setLoadingSync] = useState(false);
  const [isLightTheme, setIsLightTheme] = useState(false);
  const [testimoniOpen, setTestimoniOpen] = useState(false);
  const [lockedModalOpen, setLockedModalOpen] = useState(false);
  const prefetchingRef = useRef<Set<string>>(new Set());

  // Seed SWR cache dengan data bootstrap server agar perpindahan menu/filter langsung 0ms
  useEffect(() => {
    appCache.setNamespace(user.isDemo ? `demo:${user.role}` : user.id);
    if (initialBootstrap) {
      appCache.set('catalog:Semua Modul::1:50', initialBootstrap.catalog);
      appCache.set('dashboard:self', initialBootstrap.dashboard);
      appCache.set('favorites:all', initialBootstrap.favorites);
    }
  }, [initialBootstrap, user.id, user.isDemo, user.role]);

  // Restore theme preference
  useEffect(() => {
    try {
      const saved = localStorage.getItem('academy_ai_theme');
      if (saved === 'light') {
        document.body.classList.add('light-theme');
        setIsLightTheme(true);
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    document.body.classList.toggle('light-theme');
    const lightNow = document.body.classList.contains('light-theme');
    setIsLightTheme(lightNow);
    try {
      localStorage.setItem('academy_ai_theme', lightNow ? 'light' : 'dark');
    } catch {
      // ignore
    }
    showToast(lightNow ? 'Tema Terang Diaktifkan' : 'Tema Gelap Diaktifkan', 'info');
  }, [showToast]);

  const favoriteTargetIds = useMemo(
    () => new Set(favorites.map((f) => f.targetId)),
    [favorites]
  );

  const fetchCatalog = useCallback(
    async (opts?: {
      category?: string;
      search?: string;
      page?: number;
      limit?: number;
      force?: boolean;
    }): Promise<CatalogResponse | null> => {
      const category = opts?.category || 'Semua Modul';
      const search = opts?.search || '';
      const page = opts?.page || 1;
      const limit = opts?.limit || 50;
      const cacheKey = `catalog:${category}:${search}:${page}:${limit}`;

      if (!opts?.force) {
        const cached = appCache.get<CatalogResponse>(cacheKey);
        if (cached) {
          setCatalogModules(cached.data);
          setCatalogCategories(cached.categories);
          setCatalogPagination(cached.pagination);
          setCatalogLoading(false);
          return cached;
        }
      }

      setCatalogLoading(true);
      try {
        const params = new URLSearchParams({
          category,
          search,
          page: String(page),
          limit: String(limit),
        });
        const res = await fetch(`/api/catalog?${params.toString()}`, { cache: 'no-store' });
        const json: CatalogResponse = await res.json();
        if (res.ok && json.success) {
          appCache.set(cacheKey, json);
          setCatalogModules(json.data);
          setCatalogCategories(json.categories);
          setCatalogPagination(json.pagination);
          return json;
        }
      } catch (err) {
        console.warn('Gagal memuat katalog:', err);
      } finally {
        setCatalogLoading(false);
      }
      return null;
    },
    []
  );

  // Memuat isi lengkap 1 modul (termasuk content/prompt materi penuh) secara on-demand + cache
  const loadModuleDetail = useCallback(
    async (
      moduleId: string,
      opts?: { includeDraft?: boolean; force?: boolean }
    ): Promise<ModuleWithLessons | null> => {
      const cacheKey = `module-full:${moduleId}:${opts?.includeDraft ? 'draft' : 'pub'}`;
      if (!opts?.force) {
        const cached = appCache.get<ModuleWithLessons>(cacheKey);
        if (cached) {
          setCatalogModules((prev) => {
            const exists = prev.some((m) => m.id === cached.id);
            if (!exists) return prev;
            return prev.map((m) => (m.id === cached.id ? cached : m));
          });
          return cached;
        }
      }

      try {
        const params = new URLSearchParams({ moduleId, full: 'true' });
        if (opts?.includeDraft) params.set('includeDraft', 'true');
        const res = await fetch(`/api/catalog?${params.toString()}`, { cache: 'no-store' });
        const json = await res.json();
        if (res.ok && json.success) {
          const fullMod = (json.module || json.data?.[0]) as ModuleWithLessons | undefined;
          if (fullMod) {
            appCache.set(cacheKey, fullMod);
            setCatalogModules((prev) => {
              const exists = prev.some((m) => m.id === fullMod.id);
              if (!exists) return prev;
              return prev.map((m) => (m.id === fullMod.id ? fullMod : m));
            });
            return fullMod;
          }
        }
      } catch (err) {
        console.warn('Gagal memuat detail modul:', err);
      }
      return null;
    },
    []
  );

  // Silent hover prefetch: saat pointer hover kartu modul, muat konten lengkap ke cache di background
  const prefetchModuleDetail = useCallback(
    (moduleId: string) => {
      if (!moduleId) return;
      const cacheKey = `module-full:${moduleId}:pub`;
      if (appCache.get<ModuleWithLessons>(cacheKey)) return;
      if (prefetchingRef.current.has(moduleId)) return;
      prefetchingRef.current.add(moduleId);
      void loadModuleDetail(moduleId).finally(() => {
        prefetchingRef.current.delete(moduleId);
      });
    },
    [loadModuleDetail]
  );

  const fetchDashboard = useCallback(async (force = false): Promise<DashboardData | null> => {
    const cacheKey = 'dashboard:self';
    if (!force) {
      const cached = appCache.get<DashboardData>(cacheKey);
      if (cached) {
        setDashboard(cached);
        return cached;
      }
    }

    try {
      const res = await fetch('/api/dashboard', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success && json.data) {
        appCache.set(cacheKey, json.data);
        setDashboard(json.data);
        return json.data;
      }
    } catch (err) {
      console.warn('Gagal memuat dashboard:', err);
    }
    return null;
  }, []);

  const fetchFavorites = useCallback(async (force = false): Promise<FavoriteItem[]> => {
    if (user.isDemo) return [];
    const cacheKey = 'favorites:all';
    if (!force) {
      const cached = appCache.get<FavoriteItem[]>(cacheKey);
      if (cached) {
        setFavorites(cached);
        return cached;
      }
    }

    try {
      const res = await fetch('/api/favorites', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        const list = (json.data || []) as FavoriteItem[];
        appCache.set(cacheKey, list);
        setFavorites(list);
        return list;
      }
    } catch (err) {
      console.warn('Gagal memuat favorit:', err);
    }
    return [];
  }, [user.isDemo]);

  const fetchTestimonials = useCallback(async (force = false): Promise<TestimonialItem[]> => {
    const cacheKey = 'testimonials:approved';
    if (!force) {
      const cached = appCache.get<TestimonialItem[]>(cacheKey);
      if (cached) {
        setTestimonials(cached);
        return cached;
      }
    }

    try {
      const res = await fetch('/api/testimonials?scope=approved', { cache: 'no-store' });
      const json = await res.json();
      if (res.ok && json.success) {
        const list = (json.data || []) as TestimonialItem[];
        appCache.set(cacheKey, list);
        setTestimonials(list);
        return list;
      }
    } catch (err) {
      console.warn('Gagal memuat testimoni:', err);
    }
    return [];
  }, []);

  const invalidatePortalData = useCallback(() => {
    appCache.invalidateAll();
  }, []);

  const refreshAll = useCallback(async () => {
    setLoadingSync(true);
    try {
      appCache.invalidateAll();
      await Promise.all([
        fetchCatalog({ force: true }),
        fetchDashboard(true),
        fetchFavorites(true),
        fetchTestimonials(true),
      ]);
    } finally {
      setLoadingSync(false);
    }
  }, [fetchCatalog, fetchDashboard, fetchFavorites, fetchTestimonials]);

  // Hanya jalankan fallback fetch jika initialBootstrap tidak tersedia (hindari waterfall redundant!)
  useEffect(() => {
    if (!initialBootstrap) {
      void Promise.all([
        fetchCatalog(),
        fetchDashboard(),
        fetchFavorites(),
        fetchTestimonials(),
      ]);
    }
  }, [initialBootstrap, fetchCatalog, fetchDashboard, fetchFavorites, fetchTestimonials]);

  const openModule = useCallback(
    (moduleId: string, lessonId?: string) => {
      if (isModuleLockedForDemo(user, moduleId, catalogModules)) {
        showToast('Modul Terkunci: Harus jadi member resmi untuk membuka materi ini.', 'info');
        setLockedModalOpen(true);
        return;
      }
      const query = lessonId ? `?lesson=${encodeURIComponent(lessonId)}` : '';
      router.push(`/learn/${encodeURIComponent(moduleId)}${query}`);
    },
    [catalogModules, router, showToast, user]
  );

  const toggleLessonComplete = useCallback(
    async (moduleId: string, lessonId: string): Promise<boolean> => {
      if (user.isDemo) {
        let nextStatus = true;
        setCatalogModules((prev) =>
          prev.map((m) => {
            if (m.id !== moduleId) return m;
            const updatedList = m.materiList.map((l) => {
              if (l.id !== lessonId) return l;
              nextStatus = !l.selesai;
              return { ...l, selesai: nextStatus };
            });
            const doneCount = updatedList.filter((l) => l.selesai).length;
            return {
              ...m,
              materiList: updatedList,
              selesaiMateri: doneCount,
              persenSelesai:
                updatedList.length > 0 ? Math.round((doneCount / updatedList.length) * 100) : 0,
            };
          })
        );
        const todayKey = getJakartaDateString();
        setDashboard((prev) => {
          if (!prev) return prev;
          const totalSelesai = Math.max(0, prev.totalSelesai + (nextStatus ? 1 : -1));
          const persen =
            prev.totalMateri > 0 ? Math.round((totalSelesai / prev.totalMateri) * 100) : 0;
          const nextDates = { ...prev.activeCalendarDates };
          if (nextStatus) {
            nextDates[todayKey] = (nextDates[todayKey] || 0) + 1;
          }
          return {
            ...prev,
            totalSelesai,
            totalWaktuMenit: Math.max(0, prev.totalWaktuMenit + (nextStatus ? 5 : -5)),
            persenKelulusan: Math.min(100, persen),
            activeCalendarDates: nextDates,
          };
        });
        showToast(
          nextStatus
            ? 'Progres diperbarui di Mode Demo Sandbox (tidak mengubah data server).'
            : 'Status materi direset (Mode Demo Sandbox).',
          'info'
        );
        return nextStatus;
      }

      try {
        const res = await fetch('/api/progress/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ moduleId, lessonId }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          showToast(json.message || 'Gagal memperbarui status materi.', 'danger');
          return false;
        }

        const newStatus = Boolean(json.selesai);

        setCatalogModules((prev) =>
          prev.map((m) => {
            if (m.id !== moduleId) return m;
            const updatedList = m.materiList.map((l) =>
              l.id === lessonId ? { ...l, selesai: newStatus } : l
            );
            const doneCount = updatedList.filter((l) => l.selesai).length;
            return {
              ...m,
              materiList: updatedList,
              selesaiMateri: doneCount,
              persenSelesai:
                updatedList.length > 0 ? Math.round((doneCount / updatedList.length) * 100) : 0,
            };
          })
        );

        showToast(json.message, newStatus ? 'success' : 'info');
        appCache.invalidatePrefix('catalog:');
        appCache.invalidatePrefix(`module-full:${moduleId}`);
        appCache.invalidatePrefix('dashboard:');
        void fetchDashboard(true);
        return newStatus;
      } catch {
        showToast('Gagal terhubung ke server saat memperbarui progres.', 'danger');
        return false;
      }
    },
    [fetchDashboard, showToast, user.isDemo]
  );

  const toggleFavorite = useCallback(
    async (tipe: 'Modul' | 'Materi', targetId: string, judul: string, deskripsi: string) => {
      if (user.isDemo) {
        setFavorites((prev) => {
          const exists = prev.some((f) => f.targetId === targetId);
          if (exists) {
            showToast('Dihapus dari favorit (Mode Demo Sandbox).', 'info');
            return prev.filter((f) => f.targetId !== targetId);
          }
          showToast('Disimpan ke favorit (Mode Demo Sandbox).', 'info');
          return [
            {
              id: `DEMO-FAV-${Date.now()}`,
              favoriteCode: 'FAV-DEMO',
              tipe,
              targetId,
              judul,
              deskripsi,
              tanggal: getJakartaDateString(),
            },
            ...prev,
          ];
        });
        return;
      }

      try {
        const res = await fetch('/api/favorites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tipeItem: tipe,
            targetId,
            judulItem: judul,
            deskripsiSingkat: deskripsi,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          showToast(json.message || 'Gagal memperbarui favorit.', 'danger');
          return;
        }
        showToast(json.message, json.saved ? 'success' : 'info');
        appCache.invalidatePrefix('favorites:');
        void fetchFavorites(true);
      } catch {
        showToast('Gagal terhubung ke server saat menyimpan favorit.', 'danger');
      }
    },
    [fetchFavorites, showToast, user.isDemo]
  );

  const saveCodeSnippet = useCallback(
    async (opts: { moduleTitle: string; lang: string; code: string }) => {
      if (user.isDemo) {
        setFavorites((prev) => [
          {
            id: `DEMO-SNP-${Date.now()}`,
            favoriteCode: 'SNP-DEMO',
            tipe: 'Snippet',
            targetId: `DEMO-SNP-${Date.now()}`,
            judul: `${opts.lang} • ${opts.moduleTitle}`,
            deskripsi: opts.code,
            extraMeta: opts,
            tanggal: getJakartaDateString(),
          },
          ...prev,
        ]);
        showToast('Snippet kode disimpan di Mode Demo Sandbox!', 'info');
        return;
      }

      try {
        const res = await fetch('/api/favorites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tipeItem: 'Snippet',
            judulItem: `${opts.lang} • ${opts.moduleTitle}`,
            deskripsiSingkat: opts.code,
            extraMeta: opts,
          }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          showToast(json.message || 'Gagal menyimpan snippet kode.', 'danger');
          return;
        }
        showToast(json.message, 'success');
        appCache.invalidatePrefix('favorites:');
        void fetchFavorites(true);
      } catch {
        showToast('Gagal menyimpan snippet kode.', 'danger');
      }
    },
    [fetchFavorites, showToast, user.isDemo]
  );

  const deleteFavoriteById = useCallback(
    async (favoriteId: string) => {
      if (user.isDemo) {
        setFavorites((prev) => prev.filter((f) => f.id !== favoriteId));
        showToast('Item dihapus (Mode Demo Sandbox).', 'info');
        return;
      }
      try {
        const res = await fetch('/api/favorites', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'delete', favoriteId, tipeItem: 'Snippet' }),
        });
        const json = await res.json();
        if (res.ok && json.success) {
          showToast(json.message, 'info');
          appCache.invalidatePrefix('favorites:');
          void fetchFavorites(true);
        }
      } catch {
        showToast('Gagal menghapus item favorit.', 'danger');
      }
    },
    [fetchFavorites, showToast, user.isDemo]
  );

  async function handleGoToRegisterFromDemo() {
    setLockedModalOpen(false);
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login?mode=register');
    router.refresh();
  }

  return (
    <PortalContext.Provider
      value={{
        user,
        dashboard,
        favorites,
        favoriteTargetIds,
        testimonials,
        catalogModules,
        catalogCategories,
        catalogPagination,
        catalogLoading,
        loadingSync,
        isLightTheme,
        toggleTheme,
        fetchCatalog,
        loadModuleDetail,
        prefetchModuleDetail,
        fetchDashboard,
        fetchFavorites,
        fetchTestimonials,
        refreshAll,
        openModule,
        openTestimoniModal: () => setTestimoniOpen(true),
        openLockedModal: () => setLockedModalOpen(true),
        toggleLessonComplete,
        toggleFavorite,
        saveCodeSnippet,
        deleteFavoriteById,
        invalidatePortalData,
      }}
    >
      {children}

      <TestimoniModal
        open={testimoniOpen}
        userName={user.nama}
        isDemo={Boolean(user.isDemo)}
        onClose={() => setTestimoniOpen(false)}
        onSubmitted={() => {
          appCache.invalidatePrefix('testimonials:');
          void fetchTestimonials(true);
        }}
      />

      {/* Locked Module Dialog (Mode Demo) */}
      {lockedModalOpen && (
        <div
          className="fixed inset-0 z-[1200] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLockedModalOpen(false);
          }}
        >
          <div className="w-full max-w-[440px] surface-card p-7 text-center animate-fade-in">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center mx-auto mb-4">
              <Lock className="w-7 h-7" />
            </div>
            <h3 className="text-[19px] font-extrabold mb-2" style={{ color: 'var(--text-main)' }}>
              Akses Khusus Member Resmi
            </h3>
            <p className="text-[13.5px] leading-relaxed mb-6" style={{ color: 'var(--text-body)' }}>
              Modul ini berstatus <strong style={{ color: 'var(--text-main)' }}>Terkunci</strong>{' '}
              pada Mode Demo. Untuk membuka seluruh kurikulum dan materi pembelajaran lengkap, Anda
              perlu mendaftar sebagai member resmi terlebih dahulu.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => void handleGoToRegisterFromDemo()}
                className="btn-emerald !py-2.5 !px-5"
              >
                Daftar Member Sekarang &gt;
              </button>
              <button
                type="button"
                onClick={() => setLockedModalOpen(false)}
                className="btn-outline !py-2.5 !px-4"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </PortalContext.Provider>
  );
}

export function usePortal() {
  const ctx = useContext(PortalContext);
  if (!ctx) {
    throw new Error('usePortal harus digunakan di dalam PortalProvider.');
  }
  return ctx;
}
