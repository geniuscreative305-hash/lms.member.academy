'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { appCache } from '@/lib/cache';
import { useToast } from '@/components/ui/ToastProvider';
import { MediaPlayerModal } from '@/components/lms/MediaPlayerModal';
import { TestimoniModal } from '@/components/lms/TestimoniModal';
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
  loadingSync: boolean;
  fetchCatalog: (opts?: {
    category?: string;
    search?: string;
    page?: number;
    limit?: number;
    force?: boolean;
  }) => Promise<CatalogResponse | null>;
  fetchDashboard: (force?: boolean) => Promise<DashboardData | null>;
  fetchFavorites: (force?: boolean) => Promise<FavoriteItem[]>;
  fetchTestimonials: (force?: boolean) => Promise<TestimonialItem[]>;
  refreshAll: () => Promise<void>;
  openPlayer: (module: ModuleWithLessons, lessonId?: string) => void;
  openPlayerById: (moduleId: string, lessonId?: string) => Promise<void>;
  openTestimoniModal: () => void;
  toggleLessonComplete: (moduleId: string, lessonId: string) => Promise<void>;
  toggleFavorite: (
    tipe: 'Modul' | 'Materi',
    targetId: string,
    judul: string,
    deskripsi: string
  ) => Promise<void>;
  invalidatePortalData: () => void;
}

const PortalContext = createContext<PortalContextValue | null>(null);

export function PortalProvider({
  initialUser,
  children,
}: {
  initialUser: UserProfile;
  children: React.ReactNode;
}) {
  const { showToast } = useToast();
  const [user] = useState<UserProfile>(initialUser);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>([]);
  const [catalogModules, setCatalogModules] = useState<ModuleWithLessons[]>([]);
  const [catalogCategories, setCatalogCategories] = useState<Record<string, number>>({
    'Semua Modul': 0,
  });
  const [catalogPagination, setCatalogPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
  });
  const [loadingSync, setLoadingSync] = useState(false);

  // Shared Player Modal State
  const [playerOpen, setPlayerOpen] = useState(false);
  const [playerModule, setPlayerModule] = useState<ModuleWithLessons | null>(null);
  const [playerLessonId, setPlayerLessonId] = useState<string | null>(null);

  // Shared Testimoni Modal State
  const [testimoniOpen, setTestimoniOpen] = useState(false);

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
      const limit = opts?.limit || 12;
      const cacheKey = `catalog:${category}:${search}:${page}:${limit}`;

      if (!opts?.force) {
        const cached = appCache.get<CatalogResponse>(cacheKey);
        if (cached) {
          setCatalogModules(cached.data);
          setCatalogCategories(cached.categories);
          setCatalogPagination(cached.pagination);
          return cached;
        }
      }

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
      }
      return null;
    },
    []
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
  }, []);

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

  // Initial parallel load on mount
  useEffect(() => {
    void Promise.all([
      fetchCatalog(),
      fetchDashboard(),
      fetchFavorites(),
      fetchTestimonials(),
    ]);
  }, [fetchCatalog, fetchDashboard, fetchFavorites, fetchTestimonials]);

  const openPlayer = useCallback(
    (mod: ModuleWithLessons, lessonId?: string) => {
      if (!mod.materiList || mod.materiList.length === 0) {
        showToast('Modul ini belum memiliki materi.', 'info');
        return;
      }
      setPlayerModule(mod);
      setPlayerLessonId(lessonId || mod.materiList[0].id);
      setPlayerOpen(true);
    },
    [showToast]
  );

  const openPlayerById = useCallback(
    async (moduleId: string, lessonId?: string) => {
      let target = catalogModules.find((m) => m.id === moduleId);
      if (!target) {
        const res = await fetchCatalog({ limit: 50, force: true });
        target = res?.data.find((m) => m.id === moduleId);
      }
      if (!target) {
        showToast('Modul tidak ditemukan atau belum dipublikasikan.', 'danger');
        return;
      }
      openPlayer(target, lessonId);
    },
    [catalogModules, fetchCatalog, openPlayer, showToast]
  );

  const toggleLessonComplete = useCallback(
    async (moduleId: string, lessonId: string) => {
      try {
        const res = await fetch('/api/progress/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ moduleId, lessonId }),
        });
        const json = await res.json();
        if (!res.ok || !json.success) {
          showToast(json.message || 'Gagal memperbarui status materi.', 'danger');
          return;
        }

        const newStatus = Boolean(json.selesai);

        // Optimistic UI update pada player & katalog aktif
        setPlayerModule((prev) => {
          if (!prev || prev.id !== moduleId) return prev;
          const updatedList = prev.materiList.map((l) =>
            l.id === lessonId ? { ...l, selesai: newStatus } : l
          );
          const doneCount = updatedList.filter((l) => l.selesai).length;
          return {
            ...prev,
            materiList: updatedList,
            selesaiMateri: doneCount,
            persenSelesai:
              updatedList.length > 0 ? Math.round((doneCount / updatedList.length) * 100) : 0,
          };
        });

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

        showToast(json.message, 'success');

        // Invalidate cache & refresh dashboard + catalog di background
        appCache.invalidatePrefix('catalog:');
        appCache.invalidatePrefix('dashboard:');
        void fetchDashboard(true);
      } catch {
        showToast('Gagal terhubung ke server saat memperbarui progres.', 'danger');
      }
    },
    [fetchDashboard, showToast]
  );

  const toggleFavorite = useCallback(
    async (tipe: 'Modul' | 'Materi', targetId: string, judul: string, deskripsi: string) => {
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
    [fetchFavorites, showToast]
  );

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
        loadingSync,
        fetchCatalog,
        fetchDashboard,
        fetchFavorites,
        fetchTestimonials,
        refreshAll,
        openPlayer,
        openPlayerById,
        openTestimoniModal: () => setTestimoniOpen(true),
        toggleLessonComplete,
        toggleFavorite,
        invalidatePortalData,
      }}
    >
      {children}

      <MediaPlayerModal
        open={playerOpen}
        module={playerModule}
        activeLessonId={playerLessonId}
        favoriteIds={favoriteTargetIds}
        onSelectLesson={(lessonId) => setPlayerLessonId(lessonId)}
        onToggleComplete={toggleLessonComplete}
        onToggleFavorite={toggleFavorite}
        onClose={() => setPlayerOpen(false)}
      />

      <TestimoniModal
        open={testimoniOpen}
        userName={user.nama}
        onClose={() => setTestimoniOpen(false)}
        onSubmitted={() => {
          appCache.invalidatePrefix('testimonials:');
          void fetchTestimonials(true);
        }}
      />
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
