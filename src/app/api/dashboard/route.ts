import { NextResponse } from 'next/server';
import { requireActiveUser } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import {
  getDefaultAdminWhatsapp,
  isServiceRoleConfigured,
  isSupabaseConfigured,
} from '@/lib/supabase/env';
import type { DashboardData, ModuleProgressSummary, NextLessonSummary } from '@/types/lms';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireActiveUser(true);
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    if (!isSupabaseConfigured()) {
      const empty: DashboardData = {
        totalWaktuMenit: 0,
        totalMateri: 0,
        totalSelesai: 0,
        persenKelulusan: 0,
        activeCalendarDates: {},
        nextMateri: null,
        moduleSummaries: [],
        adminWhatsapp: getDefaultAdminWhatsapp(),
      };
      return NextResponse.json({ success: true, data: empty });
    }

    const db =
      auth.profile.isDemo && isServiceRoleConfigured()
        ? createAdminSupabaseClient()
        : await createServerSupabaseClient();

    const progressPromise = auth.profile.isDemo
      ? Promise.resolve({
          data: [] as Array<{ lesson_id: string; tanggal_selesai: string }>,
          error: null,
        })
      : db
          .from('learning_progress')
          .select('lesson_id, tanggal_selesai')
          .eq('user_id', auth.profile.id)
          .eq('status_selesai', true);

    const [modulesRes, lessonsRes, progressRes, settingsRes] = await Promise.all([
      db
        .from('modules')
        .select('*')
        .eq('status', 'Publish')
        .order('urutan', { ascending: true }),
      db
        .from('lessons')
        .select('id, module_id, judul, catatan, durasi_menit, urutan')
        .order('urutan', { ascending: true }),
      progressPromise,
      db
        .from('app_settings')
        .select('setting_key, setting_value')
        .eq('setting_key', 'AdminWhatsApp')
        .maybeSingle(),
    ]);

    if (modulesRes.error) throw new Error(modulesRes.error.message);
    if (lessonsRes.error) throw new Error(lessonsRes.error.message);
    if (progressRes.error) throw new Error(progressRes.error.message);

    const modules = modulesRes.data || [];
    const moduleMap = new Map(modules.map((m) => [m.id, m]));

    const publishedLessons = (lessonsRes.data || [])
      .filter((l) => moduleMap.has(l.module_id))
      .sort((a, b) => {
        const modA = moduleMap.get(a.module_id)?.urutan ?? 999;
        const modB = moduleMap.get(b.module_id)?.urutan ?? 999;
        if (modA !== modB) return modA - modB;
        return (a.urutan ?? 1) - (b.urutan ?? 1);
      });

    const completedSet = new Set<string>();
    const activeCalendarDates: Record<string, number> = {};

    for (const row of progressRes.data || []) {
      completedSet.add(String(row.lesson_id));
      const tgl = String(row.tanggal_selesai || '');
      if (tgl) {
        activeCalendarDates[tgl] = (activeCalendarDates[tgl] || 0) + 1;
      }
    }

    let totalWaktuMenit = 0;
    let totalSelesai = 0;
    let nextMateri: NextLessonSummary | null = null;

    const lessonsByMod = new Map<string, typeof publishedLessons>();
    for (const lesson of publishedLessons) {
      const arr = lessonsByMod.get(lesson.module_id) || [];
      arr.push(lesson);
      lessonsByMod.set(lesson.module_id, arr);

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
          moduleDeskripsi: mod?.deskripsi || lesson.catatan || '',
          moduleKategori: mod?.kategori || 'Kurikulum',
          moduleDurationLabel: mod?.total_duration_label || `${lesson.durasi_menit || 5} Menit`,
          judul: lesson.judul,
          catatan: lesson.catatan || mod?.deskripsi || 'Lanjutkan sesi praktek Anda dari materi terakhir.',
          durasi: Number(lesson.durasi_menit) || 0,
        };
      }
    }

    if (!nextMateri && publishedLessons.length > 0) {
      const first = publishedLessons[0];
      const mod = moduleMap.get(first.module_id);
      nextMateri = {
        id: first.id,
        moduleId: first.module_id,
        moduleCode: mod?.module_code || '',
        moduleJudul: mod?.judul || first.judul,
        moduleDeskripsi: mod?.deskripsi || first.catatan || '',
        moduleKategori: mod?.kategori || 'Kurikulum',
        moduleDurationLabel: mod?.total_duration_label || `${first.durasi_menit || 5} Menit`,
        judul: first.judul,
        catatan: first.catatan || mod?.deskripsi || 'Seluruh materi telah tuntas. Anda dapat mengulang kapan saja.',
        durasi: Number(first.durasi_menit) || 0,
      };
    }

    const totalMateri = publishedLessons.length;
    const persenKelulusan =
      totalMateri > 0 ? Math.round((totalSelesai / totalMateri) * 100) : 0;

    const moduleSummaries: ModuleProgressSummary[] = modules.map((m) => {
      const mats = lessonsByMod.get(m.id) || [];
      const done = mats.filter((x) => completedSet.has(x.id)).length;
      const durasi = mats.reduce((acc, x) => acc + (Number(x.durasi_menit) || 0), 0);
      return {
        id: m.id,
        moduleCode: m.module_code,
        judul: m.judul,
        kategori: m.kategori,
        totalMateri: mats.length,
        selesaiMateri: done,
        persenSelesai: mats.length > 0 ? Math.round((done / mats.length) * 100) : 0,
        totalDurasi: durasi,
      };
    });

    const envWa = getDefaultAdminWhatsapp();
    const settingWa = String(settingsRes.data?.setting_value || '').replace(/[^0-9]/g, '');
    const adminWhatsapp = envWa && envWa !== '6281234567890' ? envWa : settingWa || envWa;

    const data: DashboardData = {
      totalWaktuMenit,
      totalMateri,
      totalSelesai,
      persenKelulusan,
      activeCalendarDates,
      nextMateri,
      moduleSummaries,
      adminWhatsapp,
    };

    return NextResponse.json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memuat dashboard.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
