import { NextResponse } from 'next/server';
import { requireActiveUser } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { LessonItem, LessonSourceType, ModuleStatus, ModuleWithLessons } from '@/types/lms';

export const dynamic = 'force-dynamic';

interface ModuleRow {
  id: string;
  module_code: string;
  judul: string;
  kategori: string;
  deskripsi: string;
  urutan: number;
  status: ModuleStatus;
}

interface LessonRow {
  id: string;
  lesson_code: string;
  module_id: string;
  judul: string;
  tipe_sumber: LessonSourceType;
  url_sumber: string;
  storage_path: string;
  durasi_menit: number;
  catatan: string;
  urutan: number;
}

export async function GET(request: Request) {
  const auth = await requireActiveUser();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const category = (searchParams.get('category') || '').trim();
    const search = (searchParams.get('search') || '').trim();
    const includeDraft = searchParams.get('includeDraft') === 'true' && auth.profile.role === 'Admin';
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit') || 12) || 12));
    const offset = (page - 1) * limit;

    const supabase = await createServerSupabaseClient();

    // 1. Hitung kategori dari modul yang boleh diakses
    let catQuery = supabase.from('modules').select('kategori, status');
    if (!includeDraft) {
      catQuery = catQuery.eq('status', 'Publish');
    }

    // 2. Query utama modul dengan backend search, filter kategori, & pagination (Limit & Offset)
    let modulesQuery = supabase
      .from('modules')
      .select('id, module_code, judul, kategori, deskripsi, urutan, status', { count: 'exact' })
      .order('urutan', { ascending: true })
      .order('created_at', { ascending: true });

    if (!includeDraft) {
      modulesQuery = modulesQuery.eq('status', 'Publish');
    }
    if (category && category !== 'Semua Modul') {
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

    const [catResult, modulesResult, progressResult] = await Promise.all([
      catQuery,
      modulesQuery,
      supabase
        .from('learning_progress')
        .select('lesson_id')
        .eq('user_id', auth.profile.id)
        .eq('status_selesai', true),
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
      const { data: lessonRows, error: lessonErr } = await supabase
        .from('lessons')
        .select(
          'id, lesson_code, module_id, judul, tipe_sumber, url_sumber, storage_path, durasi_menit, catatan, urutan'
        )
        .in('module_id', moduleIds)
        .order('urutan', { ascending: true })
        .order('created_at', { ascending: true });

      if (lessonErr) {
        throw new Error(lessonErr.message);
      }

      for (const l of (lessonRows || []) as LessonRow[]) {
        const list = lessonsByModule.get(l.module_id) || [];
        list.push({
          id: l.id,
          lessonCode: l.lesson_code,
          moduleId: l.module_id,
          judul: l.judul,
          tipeSumber: l.tipe_sumber,
          urlSumber: l.url_sumber || '',
          storagePath: l.storage_path || '',
          durasi: Number(l.durasi_menit) || 0,
          catatan: l.catatan || '',
          urutan: Number(l.urutan) || 1,
          selesai: completedSet.has(l.id),
        });
        lessonsByModule.set(l.module_id, list);
      }
    }

    const data: ModuleWithLessons[] = moduleRows.map((m) => {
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
        deskripsi: m.deskripsi,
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
