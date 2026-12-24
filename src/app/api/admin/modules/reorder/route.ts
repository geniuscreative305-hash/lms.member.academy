import { revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import { requireActiveAdmin } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const auth = await requireActiveAdmin(false);
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const moduleId = String(body?.moduleId || '').trim();
    const direction = body?.direction === 'up' ? 'up' : body?.direction === 'down' ? 'down' : null;

    if (!moduleId || !direction) {
      return NextResponse.json(
        { success: false, message: 'Parameter reorder tidak lengkap.' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const { data: rows, error } = await supabase
      .from('modules')
      .select('id, urutan')
      .order('urutan', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) throw new Error(error.message);
    const list = rows || [];

    const idx = list.findIndex((m) => m.id === moduleId);
    if (idx === -1) {
      return NextResponse.json({ success: false, message: 'Modul tidak ditemukan.' }, { status: 404 });
    }

    const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= list.length) {
      return NextResponse.json({
        success: false,
        message: `Modul sudah berada di posisi paling ${direction === 'up' ? 'atas' : 'bawah'}.`,
      });
    }

    const nextList = [...list];
    const temp = nextList[idx];
    nextList[idx] = nextList[swapIdx];
    nextList[swapIdx] = temp;

    // Normalisasi urutan 1..N secara paralel
    await Promise.all(
      nextList.map((item, position) =>
        supabase
          .from('modules')
          .update({ urutan: position + 1 })
          .eq('id', item.id)
      )
    );

    revalidateTag('catalog');
    return NextResponse.json({
      success: true,
      message: 'Urutan modul berhasil diperbarui.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengubah urutan modul.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
