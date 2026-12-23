import { NextResponse } from 'next/server';
import { requireActiveAdmin } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 50 * 1024 * 1024; // 50 MB

export async function POST(request: Request) {
  const auth = await requireActiveAdmin();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: 'File tidak ditemukan dalam permintaan.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { success: false, message: 'Ukuran file melebihi batas maksimal 50 MB.' },
        { status: 400 }
      );
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `uploads/${Date.now()}-${safeFileName}`;
    const arrayBuffer = await file.arrayBuffer();

    const supabase = await createServerSupabaseClient();
    const { error: uploadErr } = await supabase.storage
      .from('materi-files')
      .upload(storagePath, arrayBuffer, {
        contentType: file.type || 'application/octet-stream',
        upsert: true,
      });

    if (uploadErr) {
      throw new Error(uploadErr.message);
    }

    const { data: publicUrlData } = supabase.storage
      .from('materi-files')
      .getPublicUrl(storagePath);

    return NextResponse.json({
      success: true,
      url: publicUrlData.publicUrl,
      storagePath,
      fileName: file.name,
      message: 'File berhasil diunggah ke Supabase Storage!',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengunggah file.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
