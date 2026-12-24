import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireActiveAdmin } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface LessonDraftInput {
  id?: string;
  judul: string;
  tipeSumber?: string;
  urlSumber?: string;
  storagePath?: string;
  durasi?: number;
  durationLabel?: string;
  catatan?: string;
  content?: string;
}

function parseMinutesFromLabel(label: string, fallback = 5): number {
  const m = String(label || '').match(/(\d+)/);
  return m ? Math.max(0, parseInt(m[1], 10)) : fallback;
}

function normalizeLessonType(raw?: string): string {
  const allowed = [
    'video',
    'pdf',
    'doc',
    'article',
    'YouTube',
    'StorageFile',
    'DriveFile',
    'LinkEksternal',
    'PDF',
    'Docx',
    'Excel',
  ];
  if (raw && allowed.includes(raw)) return raw;
  return 'video';
}

export async function POST(request: Request) {
  const auth = await requireActiveAdmin(false);
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const id = String(body?.id || '').trim();
    const judul = String(body?.judul || '').trim();
    const kategori = String(body?.kategori || 'Umum').trim();
    const deskripsi = String(body?.deskripsi || '').trim();
    const coverImage = String(body?.coverImage || '').trim();
    const badgeText = String(body?.badgeText || 'MODUL').trim();
    const totalDurationLabel = String(body?.totalDurationLabel || '15 Menit').trim();
    const richContent = String(body?.richContent || '').trim();
    const urutan = Math.max(1, Number(body?.urutan) || 1);
    const status = body?.status === 'Draft' ? 'Draft' : 'Publish';
    const lessonsInput: LessonDraftInput[] | null = Array.isArray(body?.lessons)
      ? body.lessons
      : null;

    if (!judul || !kategori) {
      return NextResponse.json(
        { success: false, message: 'Judul modul dan kategori wajib diisi.' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    let moduleId = id;

    const fullModPayload: Record<string, unknown> = {
      judul,
      kategori,
      deskripsi,
      cover_image: coverImage,
      badge_text: badgeText,
      total_duration_label: totalDurationLabel,
      rich_content: richContent,
      urutan,
      status,
    };

    const legacyModPayload = {
      judul,
      kategori,
      deskripsi,
      urutan,
      status,
    };

    if (moduleId) {
      let { error } = await supabase.from('modules').update(fullModPayload).eq('id', moduleId);
      if (error && error.message.includes('column')) {
        const retry = await supabase.from('modules').update(legacyModPayload).eq('id', moduleId);
        error = retry.error;
      }
      if (error) throw new Error(error.message);
    } else {
      let { data, error } = await supabase
        .from('modules')
        .insert(fullModPayload)
        .select('id, module_code')
        .single();
      if (error && error.message.includes('column')) {
        const retry = await supabase
          .from('modules')
          .insert(legacyModPayload)
          .select('id, module_code')
          .single();
        data = retry.data;
        error = retry.error;
      }
      if (error || !data) throw new Error(error?.message || 'Gagal membuat modul.');
      moduleId = data.id;
    }

    // Batch sync lessons dari Dynamic Lesson Builder jika dikirim
    if (lessonsInput) {
      const { data: existingLessons } = await supabase
        .from('lessons')
        .select('id')
        .eq('module_id', moduleId);

      const existingIds = new Set((existingLessons || []).map((l) => l.id));
      const keptIds = new Set<string>();

      for (let i = 0; i < lessonsInput.length; i++) {
        const item = lessonsInput[i];
        const cleanTitle = String(item.judul || '').trim();
        if (!cleanTitle) continue;

        const durLabel = String(item.durationLabel || `${item.durasi || 5} min`).trim();
        const durMins =
          typeof item.durasi === 'number' && !Number.isNaN(item.durasi)
            ? item.durasi
            : parseMinutesFromLabel(durLabel, 5);
        const tipe = normalizeLessonType(item.tipeSumber);
        const rawContent = String(item.content || '').trim();

        const fullLessonPayload: Record<string, unknown> = {
          module_id: moduleId,
          judul: cleanTitle,
          tipe_sumber: tipe,
          url_sumber: String(item.urlSumber || '').trim(),
          storage_path: String(item.storagePath || '').trim(),
          durasi_menit: durMins,
          duration_label: durLabel,
          catatan: String(item.catatan || '').trim() || rawContent.slice(0, 220),
          content: rawContent,
          urutan: i + 1,
        };

        const legacyLessonPayload = {
          module_id: moduleId,
          judul: cleanTitle,
          tipe_sumber:
            tipe === 'video'
              ? 'YouTube'
              : tipe === 'pdf'
                ? 'PDF'
                : tipe === 'doc'
                  ? 'Docx'
                  : tipe === 'article'
                    ? 'LinkEksternal'
                    : tipe,
          url_sumber: String(item.urlSumber || '').trim(),
          storage_path: String(item.storagePath || '').trim(),
          durasi_menit: durMins,
          catatan: rawContent || String(item.catatan || '').trim(),
          urutan: i + 1,
        };

        const existingId = item.id && existingIds.has(item.id) ? item.id : null;

        if (existingId) {
          keptIds.add(existingId);
          let { error: uErr } = await supabase
            .from('lessons')
            .update(fullLessonPayload)
            .eq('id', existingId);
          if (uErr && (uErr.message.includes('column') || uErr.message.includes('check'))) {
            const retry = await supabase
              .from('lessons')
              .update(legacyLessonPayload)
              .eq('id', existingId);
            uErr = retry.error;
          }
          if (uErr) throw new Error(uErr.message);
        } else {
          let { error: iErr } = await supabase.from('lessons').insert(fullLessonPayload);
          if (iErr && (iErr.message.includes('column') || iErr.message.includes('check'))) {
            const retry = await supabase.from('lessons').insert(legacyLessonPayload);
            iErr = retry.error;
          }
          if (iErr) throw new Error(iErr.message);
        }
      }

      // Hapus materi yang dihapus admin dari builder
      const toDelete = Array.from(existingIds).filter((oldId) => !keptIds.has(oldId));
      if (toDelete.length > 0) {
        await supabase.from('lessons').delete().in('id', toDelete);
      }
    }

    revalidateTag('catalog');
    return NextResponse.json({
      success: true,
      id: moduleId,
      message: 'Modul dan seluruh materinya berhasil disimpan ke katalog!',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan modul.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const auth = await requireActiveAdmin(false);
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = (searchParams.get('id') || '').trim();
    if (!id) {
      return NextResponse.json({ success: false, message: 'ID modul tidak valid.' }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('modules').delete().eq('id', id);
    if (error) throw new Error(error.message);

    revalidateTag('catalog');
    return NextResponse.json({
      success: true,
      message: 'Modul beserta seluruh materinya berhasil dihapus.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus modul.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
