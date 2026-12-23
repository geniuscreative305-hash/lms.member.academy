import { NextResponse } from 'next/server';
import { requireActiveUser } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { isServiceRoleConfigured, isSupabaseConfigured } from '@/lib/supabase/env';
import type { LessonItem, LessonSourceType, ModuleStatus, ModuleWithLessons } from '@/types/lms';

export const dynamic = 'force-dynamic';

interface ModuleRow {
  id: string;
  module_code: string;
  judul: string;
  kategori: string;
  deskripsi?: string;
  cover_image?: string;
  badge_text?: string;
  total_duration_label?: string;
  rich_content?: string;
  urutan: number;
  status: ModuleStatus;
}

interface LessonRow {
  id: string;
  lesson_code: string;
  module_id: string;
  judul: string;
  tipe_sumber: LessonSourceType;
  url_sumber?: string;
  storage_path?: string;
  durasi_menit?: number;
  duration_label?: string;
  catatan?: string;
  content?: string;
  urutan: number;
}

export async function GET(request: Request) {
  const auth = await requireActiveUser(true);
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const category = (searchParams.get('category') || '').trim();
    const search = (searchParams.get('search') || '').trim();
    const includeDraft =
      searchParams.get('includeDraft') === 'true' &&
      auth.profile.role === 'Admin' &&
      !auth.profile.isDemo;
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 24) || 24));
    const offset = (page - 1) * limit;

    if (!isSupabaseConfigured()) {
      return NextResponse.json({
        success: true,
        data: [],
        categories: { 'Semua Modul': 0 },
        pagination: { page: 1, limit, total: 0, totalPages: 1 },
      });
    }

    // Mode Demo hanya membaca katalog Published via service-role read-only (tanpa data privat user lain)
    const db =
      auth.profile.isDemo && isServiceRoleConfigured()
        ? createAdminSupabaseClient()
        : await createServerSupabaseClient();

    let catQuery = db.from('modules').select('kategori, status');
    if (!includeDraft) {
      catQuery = catQuery.eq('status', 'Publish');
    }

    let modulesQuery = db
      .from('modules')
      .select('*', { count: 'exact' })
      .order('urutan', { ascending: true })
      .order('created_at', { ascending: true });

    if (!includeDraft) {
      modulesQuery = modulesQuery.eq('status', 'Publish');
    }
    if (category && category !== 'Semua Modul' && category !== 'Semua') {
      modulesQuery = modulesQuery.ilike('kategori', category);
    }
    if (search) {
      const safeSearch = search.replace(/[%_,]/g, ' ').trim();
      if (safeSearch) {
        modulesQuery = modulesQuery.or(
          `judul.ilike.%${safeSearch}%,deskripsi.ilike.%${safeSearch}%,kategori.ilike.%${safeSearch}%,module_code.ilike.%${safeSearch}%`
        );
      }
    }

    modulesQuery = modulesQuery.range(offset, offset + limit - 1);

    const progressPromise = auth.profile.isDemo
      ? Promise.resolve({ data: [] as Array<{ lesson_id: string }>, error: null })
      : db
          .from('learning_progress')
          .select('lesson_id')
          .eq('user_id', auth.profile.id)
          .eq('status_selesai', true);

    const [catResult, modulesResult, progressResult] = await Promise.all([
      catQuery,
      modulesQuery,
      progressPromise,
    ]);

    if (modulesResult.error) {
      throw new Error(modulesResult.error.message);
    }

    const categories: Record<string, number> = { 'Semua Modul': 0 };
    for (const row of catResult.data || []) {
      categories['Semua Modul'] += 1;
      const catName = String(row.kategori || 'Umum');
      categories[catName] = (categories[catName] || 0) + 1;
    }

    const moduleRows = (modulesResult.data || []) as ModuleRow[];
    const moduleIds = moduleRows.map((m) => m.id);

    const completedSet = new Set<string>(
      (progressResult.data || []).map((p) => String(p.lesson_id))
    );

    const lessonsByModule = new Map<string, LessonItem[]>();
    if (moduleIds.length > 0) {
      const { data: lessonRows, error: lessonErr } = await db
        .from('lessons')
        .select('*')
        .in('module_id', moduleIds)
        .order('urutan', { ascending: true })
        .order('created_at', { ascending: true });

      if (lessonErr) {
        throw new Error(lessonErr.message);
      }

      for (const l of (lessonRows || []) as LessonRow[]) {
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
          catatan: l.catatan || '',
          content: l.content || l.catatan || '',
          urutan: Number(l.urutan) || 1,
          selesai: completedSet.has(l.id),
        });
        lessonsByModule.set(l.module_id, list);
      }
    }

    const data: ModuleWithLessons[] = moduleRows.map((m, idx) => {
      const materiList = lessonsByModule.get(m.id) || [];
      const selesaiMateri = materiList.filter((l) => l.selesai).length;
      const totalMateri = materiList.length;
      const totalDurasi = materiList.reduce((acc, item) => acc + item.durasi, 0);
      const persenSelesai =
        totalMateri > 0 ? Math.round((selesaiMateri / totalMateri) * 100) : 0;

      return {
        id: m.id,
        moduleCode: m.module_code,
        judul: m.judul,
        kategori: m.kategori,
        deskripsi: m.deskripsi || '',
        coverImage: m.cover_image || '',
        badgeText: m.badge_text || `MODUL ${String(m.urutan || idx + 1).padStart(2, '0')}`,
        totalDurationLabel:
          m.total_duration_label || `${totalDurasi || 15} Menit`,
        richContent: m.rich_content || '',
        urutan: m.urutan,
        status: m.status,
        totalMateri,
        selesaiMateri,
        persenSelesai,
        totalDurasi,
        materiList,
      };
    });

    const total = modulesResult.count ?? data.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({
      success: true,
      data,
      categories,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memuat katalog modul.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
