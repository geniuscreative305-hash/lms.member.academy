import { NextResponse } from 'next/server';
import { requireActiveAdmin } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { ModerationStatus } from '@/types/lms';

export const dynamic = 'force-dynamic';

export async function PATCH(request: Request) {
  const auth = await requireActiveAdmin();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const id = String(body?.id || '').trim();
    const status = String(body?.status || '').trim() as ModerationStatus;

    if (!id || !['Approved', 'Pending', 'Rejected'].includes(status)) {
      return NextResponse.json(
        { success: false, message: 'ID testimoni atau status moderasi tidak valid.' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from('testimonials')
      .update({ status_moderasi: status })
      .eq('id', id);

    if (error) throw new Error(error.message);

    return NextResponse.json({
      success: true,
      message: `Status testimoni berhasil diubah menjadi: ${status}`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal moderasi testimoni.';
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
      return NextResponse.json(
        { success: false, message: 'ID testimoni tidak valid.' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('testimonials').delete().eq('id', id);
    if (error) throw new Error(error.message);

    return NextResponse.json({ success: true, message: 'Testimoni berhasil dihapus.' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal menghapus testimoni.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
