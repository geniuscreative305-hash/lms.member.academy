import { NextResponse } from 'next/server';
import { requireActiveUser } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getJakartaDateString } from '@/lib/media';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireActiveUser();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const moduleId = String(body?.moduleId || '').trim();
    const lessonId = String(body?.lessonId || '').trim();

    if (!moduleId || !lessonId) {
      return NextResponse.json(
        { success: false, message: 'ID modul dan ID materi wajib disertakan.' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const { data: existing, error: fetchErr } = await supabase
      .from('learning_progress')
      .select('id, status_selesai')
      .eq('user_id', auth.profile.id)
      .eq('lesson_id', lessonId)
      .maybeSingle();

    if (fetchErr) throw new Error(fetchErr.message);

    const todayJakarta = getJakartaDateString();
    const newStatus = existing ? !existing.status_selesai : true;

    if (existing) {
      const { error: updateErr } = await supabase
        .from('learning_progress')
        .update({
          status_selesai: newStatus,
          tanggal_selesai: todayJakarta,
        })
        .eq('id', existing.id);

      if (updateErr) throw new Error(updateErr.message);
    } else {
      const { error: insertErr } = await supabase.from('learning_progress').insert({
        user_id: auth.profile.id,
        module_id: moduleId,
        lesson_id: lessonId,
        status_selesai: true,
        tanggal_selesai: todayJakarta,
      });

      if (insertErr) throw new Error(insertErr.message);
    }

    return NextResponse.json({
      success: true,
      selesai: newStatus,
      message: newStatus
        ? 'Materi berhasil ditandai selesai!'
        : 'Tanda selesai materi dibatalkan.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memperbarui progres belajar.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
