import { NextResponse } from 'next/server';
import { requireActiveUser } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { isServiceRoleConfigured, isSupabaseConfigured } from '@/lib/supabase/env';
import type { ModerationStatus, TestimonialItem } from '@/types/lms';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireActiveUser(true);
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json({ success: true, data: [] });
    }

    const { searchParams } = new URL(request.url);
    const scope = searchParams.get('scope') || 'approved';
    const isAdminAll =
      scope === 'all' && auth.profile.role === 'Admin' && !auth.profile.isDemo;

    const db =
      auth.profile.isDemo && isServiceRoleConfigured()
        ? createAdminSupabaseClient()
        : await createServerSupabaseClient();

    let query = db
      .from('testimonials')
      .select(
        'id, testimonial_code, user_id, nama_siswa, profesi_atau_bisnis, isi_testimoni, rating, status_moderasi, created_at'
      )
      .order('created_at', { ascending: false });

    if (!isAdminAll) {
      query = query.eq('status_moderasi', 'Approved');
    }

    const { data: rows, error } = await query;
    if (error) throw new Error(error.message);

    const data: TestimonialItem[] = (rows || []).map((r) => ({
      id: r.id,
      testimonialCode: r.testimonial_code,
      userId: r.user_id,
      nama: r.nama_siswa,
      profesi: r.profesi_atau_bisnis || 'Member Academy AI',
      isi: r.isi_testimoni,
      rating: Number(r.rating) || 5,
      status: r.status_moderasi as ModerationStatus,
      tanggal: r.created_at ? r.created_at.slice(0, 10) : '',
    }));

    return NextResponse.json({ success: true, data });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memuat testimoni.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireActiveUser(false);
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const profesi = String(body?.profesi || 'Member Academy AI').trim();
    const isi = String(body?.isi || '').trim();
    const rating = Math.min(5, Math.max(1, Number(body?.rating) || 5));

    if (!isi || isi.length < 10) {
      return NextResponse.json(
        { success: false, message: 'Isi testimoni minimal 10 karakter.' },
        { status: 400 }
      );
    }

    const status: ModerationStatus = auth.profile.role === 'Admin' ? 'Approved' : 'Pending';
    const supabase = await createServerSupabaseClient();

    const { error } = await supabase.from('testimonials').insert({
      user_id: auth.profile.id,
      nama_siswa: auth.profile.nama,
      profesi_atau_bisnis: profesi,
      isi_testimoni: isi,
      rating,
      status_moderasi: status,
    });

    if (error) throw new Error(error.message);

    return NextResponse.json({
      success: true,
      message:
        status === 'Approved'
          ? 'Testimoni langsung ditayangkan!'
          : 'Testimoni Anda berhasil dikirim! Ulasan akan tampil setelah diverifikasi Admin.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal mengirim testimoni.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
