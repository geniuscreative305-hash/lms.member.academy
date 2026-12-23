import { NextResponse } from 'next/server';
import { requireActiveAdmin } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireActiveAdmin();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const id = String(body?.id || '').trim();
    const judul = String(body?.judul || '').trim();
    const kategori = String(body?.kategori || '').trim();
    const deskripsi = String(body?.deskripsi || '').trim();
    const urutan = Math.max(1, Number(body?.urutan) || 1);
    const status = body?.status === 'Draft' ? 'Draft' : 'Publish';

    if (!judul || !kategori) {
      return NextResponse.json(
        { success: false, message: 'Judul modul dan kategori wajib diisi.' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();

    if (id) {
      const { error } = await supabase
        .from('modules')
        .update({ judul, kategori, deskripsi, urutan, status })
        .eq('id', id);

      if (error) throw new Error(error.message);
      return NextResponse.json({ success: true, message: 'Modul berhasil diperbarui!' });
    }

    const { data, error } = await supabase
      .from('modules')
      .insert({ judul, kategori, deskripsi, urutan, status })
      .select('id, module_code')
      .single();

    if (error) throw new Error(error.message);

    return NextResponse.json({
      success: true,
      id: data.id,
      moduleCode: data.module_code,
      message: 'Modul baru berhasil dibuat!',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menyimpan modul.';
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
      return NextResponse.json({ success: false, message: 'ID modul tidak valid.' }, { status: 400 });
    }

    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('modules').delete().eq('id', id);
    if (error) throw new Error(error.message);

    return NextResponse.json({
      success: true,
      message: 'Modul beserta seluruh materinya berhasil dihapus.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus modul.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
