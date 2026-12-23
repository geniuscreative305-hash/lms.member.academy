import { NextResponse } from 'next/server';
import { mapProfileRow, requireActiveAdmin } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { AccountStatus, UserRole } from '@/types/lms';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const auth = await requireActiveAdmin();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const status = (searchParams.get('status') || '').trim();
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') || 20) || 20));
    const offset = (page - 1) * limit;

    const supabase = await createServerSupabaseClient();
    let query = supabase
      .from('profiles')
      .select(
        'id, user_code, nama_lengkap, username, email, role, whatsapp, status_akun, created_at',
        { count: 'exact' }
      )
      .order('created_at', { ascending: false });

    if (status && ['Active', 'Pending', 'Suspended'].includes(status)) {
      query = query.eq('status_akun', status);
    }
    if (search) {
      const safe = search.replace(/[%_,]/g, ' ').trim();
      if (safe) {
        query = query.or(
          `nama_lengkap.ilike.%${safe}%,username.ilike.%${safe}%,email.ilike.%${safe}%,whatsapp.ilike.%${safe}%,user_code.ilike.%${safe}%`
        );
      }
    }

    query = query.range(offset, offset + limit - 1);

    const { data: rows, count, error } = await query;
    if (error) throw new Error(error.message);

    const total = count ?? (rows?.length || 0);

    return NextResponse.json({
      success: true,
      data: (rows || []).map(mapProfileRow),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memuat daftar member.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const auth = await requireActiveAdmin();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const body = await request.json();
    const userId = String(body?.userId || '').trim();
    const newStatus = body?.status ? (String(body.status) as AccountStatus) : undefined;
    const newRole = body?.role ? (String(body.role) as UserRole) : undefined;

    if (!userId) {
      return NextResponse.json({ success: false, message: 'ID member tidak valid.' }, { status: 400 });
    }

    if (userId === auth.profile.id && (newStatus === 'Pending' || newStatus === 'Suspended' || newRole === 'Member')) {
      return NextResponse.json(
        {
          success: false,
          message: 'Anda tidak dapat menonaktifkan atau menurunkan role akun Admin milik sendiri.',
        },
        { status: 400 }
      );
    }

    const patch: Record<string, string> = {};
    if (newStatus && ['Active', 'Pending', 'Suspended'].includes(newStatus)) {
      patch.status_akun = newStatus;
    }
    if (newRole && ['Admin', 'Member'].includes(newRole)) {
      patch.role = newRole;
    }

    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { success: false, message: 'Tidak ada perubahan yang dikirim.' },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const { error } = await supabase.from('profiles').update(patch).eq('id', userId);
    if (error) throw new Error(error.message);

    return NextResponse.json({
      success: true,
      message: 'Status / role akun member berhasil diperbarui!',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memperbarui akun member.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
