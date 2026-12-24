import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireActiveAdmin } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { LessonSourceType } from '@/types/lms';

export const dynamic = 'force-dynamic';

const VALID_TYPES: LessonSourceType[] = [
  'YouTube',
  'StorageFile',
  'DriveFile',
  'LinkEksternal',
  'PDF',
  'Docx',
  'Excel',
];

export async function POST(request: Request) {
  const auth = await requireActiveAdmin();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const id = String(body?.id || '').trim();
    const moduleId = String(body?.moduleId || '').trim();
    const judul = String(body?.judul || '').trim();
    const tipeSumber = String(body?.tipeSumber || 'YouTube').trim() as LessonSourceType;
    const urlSumber = String(body?.urlSumber || '').trim();
    const storagePath = String(body?.storagePath || '').trim();
    const durasi = Math.max(0, Number(body?.durasi) || 0);
    const catatan = String(body?.catatan || '').trim();
    const urutan = Math.max(1, Number(body?.urutan) || 1);

    if (!moduleId || !judul) {
      return NextResponse.json(
        { success: false, message: 'Modul tujuan dan judul materi wajib diisi.' },
        { status: 400 }
      );
    }
    if (!VALID_TYPES.includes(tipeSumber)) {
      return NextResponse.json(
        { success: false, message: 'Tipe sumber materi tidak dikenali.' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();

    if (id) {
      const { error } = await supabase
        .from('lessons')
        .update({
          module_id: moduleId,
          judul,
          tipe_sumber: tipeSumber,
          url_sumber: urlSumber,
          storage_path: storagePath,
          durasi_menit: durasi,
          catatan,
          urutan,
        })
        .eq('id', id);

      if (error) throw new Error(error.message);
      return NextResponse.json({ success: true, message: 'Materi berhasil diperbarui!' });
    }

    // Jika urutan tidak ditentukan secara khusus, otomatis letakkan di urutan terakhir modul
    let finalUrutan = urutan;
    if (!body?.urutan) {
      const { count } = await supabase
        .from('lessons')
        .select('id', { count: 'exact', head: true })
        .eq('module_id', moduleId);
      finalUrutan = (count || 0) + 1;
    }

    const { data, error } = await supabase
      .from('lessons')
      .insert({
        module_id: moduleId,
        judul,
        tipe_sumber: tipeSumber,
        url_sumber: urlSumber,
        storage_path: storagePath,
        durasi_menit: durasi,
        catatan,
        urutan: finalUrutan,
      })
      .select('id, lesson_code')
      .single();

    if (error) throw new Error(error.message);

    revalidateTag('catalog');
    return NextResponse.json({
      success: true,
      id: data.id,
      lessonCode: data.lesson_code,
      message: 'Materi baru berhasil ditambahkan!',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan materi.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireActiveAdmin();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get('id') || '').trim();
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID materi tidak valid.' }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();

    // Cek apakah ada file di Supabase Storage agar ikut dibersihkan
    const { data: lesson } = await supabase
      .from('lessons')
      .select('storage_path')
      .eq('id', id)
      .maybeSingle();

    const { error } = await supabase.from('lessons').delete().eq('id', id);
    if (error) throw new Error(error.message);

    if (lesson?.storage_path) {
      await supabase.storage.from('materi-files').remove([lesson.storage_path]);
    }

    revalidateTag('catalog');
    return NextResponse.json({ success: true, message: 'Materi berhasil dihapus.' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus materi.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
