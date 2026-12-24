import { unstable_cache } from 'next/cache';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import {
  getDefaultAdminWhatsapp,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from '@/lib/supabase/env';
import type {
  CatalogResponse,
  DashboardData,
  FavoriteItem,
  FavoriteType,
  LessonItem,
  LessonSourceType,
  ModuleProgressSummary,
  ModuleStatus,
  ModuleWithLessons,
  NextLessonSummary,
  TestimonialItem,
  UserProfile,
} from '@/types/lms';

export interface PortalBootstrapData {
  dashboard: DashboardData;
  catalog: CatalogResponse;
  favorites: FavoriteItem[];
}

export interface LandingModulePreview {
  id: string;
  moduleCode: string;
  judul: string;
  kategori: string;
  deskripsi: string;
  badgeText: string;
  totalDurationLabel: string;
  totalMateri: number;
  urutan: number;
}

export interface PublicLandingData {
  totalModules: number;
  totalLessons: number;
  totalCategories: number;
  categories: Record<string, number>;
  modules: LandingModulePreview[];
  testimonials: TestimonialItem[];
  adminWhatsapp: string;
}

interface SlimModuleRow {
  id: string;
  module_code: string;
  judul: string;
  kategori: string;
  deskripsi?: string;
  cover_image?: string;
  badge_text?: string;
  total_duration_label?: string;
  urutan: number;
  status: ModuleStatus;
}

interface SlimLessonRow {
  id: string;
  lesson_code: string;
  module_id: string;
  judul: string;
  tipe_sumber: LessonSourceType;
  url_sumber?: string;
  storage_path?: string;
  durasi_menit?: number;
  duration_label?: string;
  urutan: number;
}

interface FavoriteRow {
  id: string;
  favorite_code: string;
  tipe_item: FavoriteType;
  target_id: string;
  judul_item: string;
  deskripsi_singkat?: string;
  extra_meta?: {
    lang?: string;
    code?: string;
    moduleTitle?: string;
  };
  created_at: string;
}

/**
 * Cache server-side (60 detik, di-invalidate via revalidateTag('catalog')) untuk metadata publik
 * tabel modules, lessons (kolom ringan), dan AdminWhatsApp sehingga PortalLayout hanya perlu
 * query data kecil milik user (learning_progress & favorites).
 */
async function fetchSharedSlimCatalogUncached(): Promise<{
  modules: SlimModuleRow[];
  lessons: SlimLessonRow[];
  adminWhatsappSetting: string;
}> {
  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return { modules: [], lessons: [], adminWhatsappSetting: '' };
  }
  const db = createAdminSupabaseClient();
  const [modulesRes, lessonsRes, settingsRes] = await Promise.all([
    db
      .from('modules')
      .select(
        'id, module_code, judul, kategori, deskripsi, cover_image, badge_text, total_duration_label, urutan, status'
      )
      .eq('status', 'Publish')
      .order('urutan', { ascending: true })
      .order('created_at', { ascending: true }),
    db
      .from('lessons')
      .select(
        'id, lesson_code, module_id, judul, tipe_sumber, url_sumber, storage_path, durasi_menit, duration_label, urutan'
      )
      .order('urutan', { ascending: true })
      .order('created_at', { ascending: true }),
    db
      .from('app_settings')
      .select('setting_key, setting_value')
      .eq('setting_key', 'AdminWhatsApp')
      .maybeSingle(),
  ]);

  return {
    modules: (modulesRes.data || []) as SlimModuleRow[],
    lessons: (lessonsRes.data || []) as SlimLessonRow[],
    adminWhatsappSetting: String(settingsRes.data?.setting_value || '').replace(/[^0-9]/g, ''),
  };
}

const getSharedSlimCatalog = unstable_cache(
  fetchSharedSlimCatalogUncached,
  ['academy-ai-slim-catalog-v1'],
  { revalidate: 60, tags: ['catalog'] }
);

/**
 * Mengambil seluruh data awal Portal LMS dalam 1 siklus paralel server-side.
 * - Menggunakan shared cached catalog (0ms DB overhead untuk katalog bersama)
 * - Hanya menarik progress & favorites milik user aktif
 * - Limit awal 50 agar seluruh 25+ modul langsung siap difilter 0ms di klien
 */
export async function getPortalBootstrapData(
  profile: UserProfile
): Promise<PortalBootstrapData> {
  const defaultWa = getDefaultAdminWhatsapp();

  if (!isSupabaseConfigured()) {
    return {
      dashboard: {
        totalWaktuMenit: 0,
        totalMateri: 0,
        totalSelesai: 0,
        persenKelulusan: 0,
        activeCalendarDates: {},
        nextMateri: null,
        moduleSummaries: [],
        adminWhatsapp: defaultWa,
      },
      catalog: {
        success: true,
        data: [],
        categories: { 'Semua Modul': 0 },
        pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
      },
      favorites: [],
    };
  }

  const db =
    profile.isDemo && isServiceRoleConfigured()
      ? createAdminSupabaseClient()
      : await createServerSupabaseClient();

  const progressPromise = profile.isDemo
    ? Promise.resolve({
        data: [] as Array<{ lesson_id: string; tanggal_selesai: string }>,
        error: null,
      })
    : db
        .from('learning_progress')
        .select('lesson_id, tanggal_selesai')
        .eq('user_id', profile.id)
        .eq('status_selesai', true);

  const favoritesPromise = profile.isDemo
    ? Promise.resolve({ data: [] as FavoriteRow[], error: null })
    : db
        .from('favorites')
        .select(
          'id, favorite_code, tipe_item, target_id, judul_item, deskripsi_singkat, extra_meta, created_at'
        )
        .eq('user_id', profile.id)
        .order('created_at', { ascending: false });

  const [sharedCatalog, progressRes, favoritesRes] = await Promise.all([
    isServiceRoleConfigured()
      ? getSharedSlimCatalog()
      : Promise.all([
          db
            .from('modules')
            .select(
              'id, module_code, judul, kategori, deskripsi, cover_image, badge_text, total_duration_label, urutan, status'
            )
            .eq('status', 'Publish')
            .order('urutan', { ascending: true })
            .order('created_at', { ascending: true }),
          db
            .from('lessons')
            .select(
              'id, lesson_code, module_id, judul, tipe_sumber, url_sumber, storage_path, durasi_menit, duration_label, urutan'
            )
            .order('urutan', { ascending: true })
            .order('created_at', { ascending: true }),
          db
            .from('app_settings')
            .select('setting_key, setting_value')
            .eq('setting_key', 'AdminWhatsApp')
            .maybeSingle(),
        ]).then(([m, l, s]) => ({
          modules: (m.data || []) as SlimModuleRow[],
          lessons: (l.data || []) as SlimLessonRow[],
          adminWhatsappSetting: String(s.data?.setting_value || '').replace(/[^0-9]/g, ''),
        })),
    progressPromise,
    favoritesPromise,
  ]);

  const moduleRows = sharedCatalog.modules;
  const lessonRows = sharedCatalog.lessons;
  const moduleMap = new Map(moduleRows.map((m) => [m.id, m]));

  const completedSet = new Set<string>();
  const activeCalendarDates: Record<string, number> = {};
  for (const row of progressRes.data || []) {
    completedSet.add(String(row.lesson_id));
    const tgl = String(row.tanggal_selesai || '');
    if (tgl) {
      activeCalendarDates[tgl] = (activeCalendarDates[tgl] || 0) + 1;
    }
  }

  const lessonModuleMap = new Map<string, string>();
  const lessonsByModule = new Map<string, LessonItem[]>();
  const publishedLessonsSorted: SlimLessonRow[] = [];

  for (const l of lessonRows) {
    if (!moduleMap.has(l.module_id)) continue;
    publishedLessonsSorted.push(l);
    lessonModuleMap.set(l.id, l.module_id);
    const list = lessonsByModule.get(l.module_id) || [];
    const dur = Number(l.durasi_menit) || 0;
    list.push({
      id: l.id,
      lessonCode: l.lesson_code,
      moduleId: l.module_id,
      judul: l.judul,
      tipeSumber: l.tipe_sumber,
      urlSumber: l.url_sumber || '',
      storagePath: l.storage_path || '',
      durasi: dur,
      durationLabel: l.duration_label || `${dur || 5} min`,
      catatan: '',
      content: '',
      urutan: Number(l.urutan) || 1,
      selesai: completedSet.has(l.id),
    });
    lessonsByModule.set(l.module_id, list);
  }

  publishedLessonsSorted.sort((a, b) => {
    const modA = moduleMap.get(a.module_id)?.urutan ?? 999;
    const modB = moduleMap.get(b.module_id)?.urutan ?? 999;
    if (modA !== modB) return modA - modB;
    return (a.urutan ?? 1) - (b.urutan ?? 1);
  });

  let totalWaktuMenit = 0;
  let totalSelesai = 0;
  let nextMateri: NextLessonSummary | null = null;

  for (const lesson of publishedLessonsSorted) {
    const isDone = completedSet.has(lesson.id);
    if (isDone) {
      totalSelesai += 1;
      totalWaktuMenit += Number(lesson.durasi_menit) || 5;
    } else if (!nextMateri) {
      const mod = moduleMap.get(lesson.module_id);
      nextMateri = {
        id: lesson.id,
        moduleId: lesson.module_id,
        moduleCode: mod?.module_code || '',
        moduleJudul: mod?.judul || lesson.judul,
        moduleDeskripsi: mod?.deskripsi || '',
        moduleKategori: mod?.kategori || 'Kurikulum',
        moduleDurationLabel:
          mod?.total_duration_label || `${lesson.durasi_menit || 5} Menit`,
        judul: lesson.judul,
        catatan: mod?.deskripsi || 'Lanjutkan sesi praktek Anda dari materi terakhir.',
        durasi: Number(lesson.durasi_menit) || 0,
      };
    }
  }

  if (!nextMateri && publishedLessonsSorted.length > 0) {
    const first = publishedLessonsSorted[0];
    const mod = moduleMap.get(first.module_id);
    nextMateri = {
      id: first.id,
      moduleId: first.module_id,
      moduleCode: mod?.module_code || '',
      moduleJudul: mod?.judul || first.judul,
      moduleDeskripsi: mod?.deskripsi || '',
      moduleKategori: mod?.kategori || 'Kurikulum',
      moduleDurationLabel:
        mod?.total_duration_label || `${first.durasi_menit || 5} Menit`,
      judul: first.judul,
      catatan: mod?.deskripsi || 'Seluruh materi telah tuntas. Anda dapat mengulang kapan saja.',
      durasi: Number(first.durasi_menit) || 0,
    };
  }

  const categories: Record<string, number> = { 'Semua Modul': 0 };
  const moduleSummaries: ModuleProgressSummary[] = [];
  const allModulesWithLessons: ModuleWithLessons[] = moduleRows.map((m, idx) => {
    categories['Semua Modul'] += 1;
    const catName = String(m.kategori || 'Umum');
    categories[catName] = (categories[catName] || 0) + 1;

    const materiList = lessonsByModule.get(m.id) || [];
    const selesaiMateri = materiList.filter((l) => l.selesai).length;
    const totalMateri = materiList.length;
    const totalDurasi = materiList.reduce((acc, item) => acc + item.durasi, 0);
    const persenSelesai =
      totalMateri > 0 ? Math.round((selesaiMateri / totalMateri) * 100) : 0;

    moduleSummaries.push({
      id: m.id,
      moduleCode: m.module_code,
      judul: m.judul,
      kategori: m.kategori,
      totalMateri,
      selesaiMateri,
      persenSelesai,
      totalDurasi,
    });

    return {
      id: m.id,
      moduleCode: m.module_code,
      judul: m.judul,
      kategori: m.kategori,
      deskripsi: m.deskripsi || '',
      coverImage: m.cover_image || '',
      badgeText: m.badge_text || `MODUL ${String(m.urutan || idx + 1).padStart(2, '0')}`,
      totalDurationLabel: m.total_duration_label || `${totalDurasi || 15} Menit`,
      richContent: '',
      urutan: m.urutan,
      status: m.status,
      totalMateri,
      selesaiMateri,
      persenSelesai,
      totalDurasi,
      materiList,
    };
  });

  const totalMateri = publishedLessonsSorted.length;
  const persenKelulusan =
    totalMateri > 0 ? Math.round((totalSelesai / totalMateri) * 100) : 0;

  const settingWa = sharedCatalog.adminWhatsappSetting;
  const adminWhatsapp =
    defaultWa && defaultWa !== '6281234567890' ? defaultWa : settingWa || defaultWa;

  const limit = 50;
  const total = allModulesWithLessons.length;
  const pagedModules = allModulesWithLessons.slice(0, limit);

  const favorites: FavoriteItem[] = ((favoritesRes.data || []) as FavoriteRow[]).map((r) => ({
    id: r.id,
    favoriteCode: r.favorite_code,
    tipe: r.tipe_item,
    targetId: r.target_id,
    moduleId: r.tipe_item === 'Materi' ? lessonModuleMap.get(r.target_id) : r.target_id,
    judul: r.judul_item,
    deskripsi: r.deskripsi_singkat || '',
    extraMeta: r.extra_meta || undefined,
    tanggal: r.created_at ? r.created_at.slice(0, 10) : '',
  }));

  return {
    dashboard: {
      totalWaktuMenit,
      totalMateri,
      totalSelesai,
      persenKelulusan,
      activeCalendarDates,
      nextMateri,
      moduleSummaries,
      adminWhatsapp,
    },
    catalog: {
      success: true,
      data: pagedModules,
      categories,
      pagination: {
        page: 1,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    },
    favorites,
  };
}

/**
 * Data publik untuk Landing Page (`/`), di-cache 60 detik di server (ISR).
 * HANYA memuat ringkasan metadata modul Publish (tanpa bocorkan isi prompt/materi berbayar)
 * dan testimoni Approved.
 */
async function fetchPublicLandingDataUncached(): Promise<PublicLandingData> {
  const defaultWa = getDefaultAdminWhatsapp();

  if (!isSupabaseConfigured() || !isServiceRoleConfigured()) {
    return {
      totalModules: 25,
      totalLessons: 100,
      totalCategories: 8,
      categories: { 'Semua Modul': 0 },
      modules: [],
      testimonials: [],
      adminWhatsapp: defaultWa,
    };
  }

  try {
    const db = createAdminSupabaseClient();

    const [modulesRes, lessonsRes, testimonialsRes, settingsRes] = await Promise.all([
      db
        .from('modules')
        .select('id, module_code, judul, kategori, deskripsi, badge_text, total_duration_label, urutan')
        .eq('status', 'Publish')
        .order('urutan', { ascending: true })
        .order('created_at', { ascending: true }),
      db.from('lessons').select('id, module_id'),
      db
        .from('testimonials')
        .select('id, testimonial_code, user_id, nama_siswa, profesi_atau_bisnis, isi_testimoni, rating, status_moderasi, created_at')
        .eq('status_moderasi', 'Approved')
        .order('created_at', { ascending: false })
        .limit(9),
      db
        .from('app_settings')
        .select('setting_key, setting_value')
        .eq('setting_key', 'AdminWhatsApp')
        .maybeSingle(),
    ]);

    const rawModules = modulesRes.data || [];
    const lessonCountByModule = new Map<string, number>();
    let totalPublishedLessons = 0;
    const publishedIds = new Set(rawModules.map((m) => m.id));

    for (const l of lessonsRes.data || []) {
      if (!publishedIds.has(l.module_id)) continue;
      totalPublishedLessons += 1;
      lessonCountByModule.set(l.module_id, (lessonCountByModule.get(l.module_id) || 0) + 1);
    }

    const categories: Record<string, number> = { 'Semua Modul': rawModules.length };
    const modules: LandingModulePreview[] = rawModules.map((m, idx) => {
      const cat = String(m.kategori || 'Umum');
      categories[cat] = (categories[cat] || 0) + 1;
      return {
        id: m.id,
        moduleCode: m.module_code,
        judul: m.judul,
        kategori: cat,
        deskripsi: m.deskripsi || '',
        badgeText: m.badge_text || `MODUL ${String(m.urutan || idx + 1).padStart(2, '0')}`,
        totalDurationLabel: m.total_duration_label || '15 Menit',
        totalMateri: lessonCountByModule.get(m.id) || 1,
        urutan: Number(m.urutan) || idx + 1,
      };
    });

    const testimonials: TestimonialItem[] = (testimonialsRes.data || []).map((r) => ({
      id: r.id,
      testimonialCode: r.testimonial_code,
      userId: r.user_id,
      nama: r.nama_siswa,
      profesi: r.profesi_atau_bisnis || 'Member Academy AI',
      isi: r.isi_testimoni,
      rating: Number(r.rating) || 5,
      status: 'Approved',
      tanggal: r.created_at ? r.created_at.slice(0, 10) : '',
    }));

    const settingWa = String(settingsRes.data?.setting_value || '').replace(/[^0-9]/g, '');
    const adminWhatsapp =
      defaultWa && defaultWa !== '6281234567890' ? defaultWa : settingWa || defaultWa;

    return {
      totalModules: modules.length,
      totalLessons: totalPublishedLessons,
      totalCategories: Math.max(0, Object.keys(categories).length - 1),
      categories,
      modules,
      testimonials,
      adminWhatsapp,
    };
  } catch {
    return {
      totalModules: 25,
      totalLessons: 100,
      totalCategories: 8,
      categories: { 'Semua Modul': 0 },
      modules: [],
      testimonials: [],
      adminWhatsapp: defaultWa,
    };
  }
}

export const getPublicLandingData = unstable_cache(
  fetchPublicLandingDataUncached,
  ['academy-ai-public-landing-v1'],
  { revalidate: 60, tags: ['catalog'] }
);
