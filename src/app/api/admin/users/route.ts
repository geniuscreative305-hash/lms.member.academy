import { NextResponse } from 'next/server';
import { mapProfileRow, requireActiveAdmin, type ProfileRow } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import type { AccountStatus, UserRole } from '@/types/lms';

export const dynamic = 'force-dynamic';

const VALID_STATUSES: AccountStatus[] = [
  'Active',
  'Pending',
  'Rejected',
  'Inactive',
  'Suspended',
];

export async function GET(request: Request) {
  const auth = await requireActiveAdmin(true);
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  // Mode Demo Admin tidak boleh mengakses data privat member asli
  if (auth.profile.isDemo) {
    return NextResponse.json({
      success: true,
      data: [
        {
          id: 'DEMO-USR-1',
          userCode: 'USR-0001',
          nama: 'Archana (Simulasi Demo)',
          username: 'archana.demo',
          email: 'archana.demo@academy.ai',
          role: 'Member',
          whatsapp: '6281200000001',
          avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Archana',
          status: 'Active',
          tanggalDaftar: new Date().toISOString().slice(0, 10),
          materiSelesai: 6,
          totalMateri: 9,
          persen: 67,
        },
        {
          id: 'DEMO-USR-2',
          userCode: 'USR-0002',
          nama: 'Budi Pratama (Simulasi Demo)',
          username: 'budi.demo',
          email: 'budi.demo@academy.ai',
          role: 'Member',
          whatsapp: '6281200000002',
          avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Budi',
          status: 'Pending',
          tanggalDaftar: new Date().toISOString().slice(0, 10),
          materiSelesai: 0,
          totalMateri: 9,
          persen: 0,
        },
      ],
      counts: { all: 2, pending: 1, active: 1 },
      pagination: { page: 1, limit: 20, total: 2, totalPages: 1 },
    });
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
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });

    if (status && VALID_STATUSES.includes(status as AccountStatus)) {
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

    const [usersRes, allStatusRes, lessonsCountRes, progressRes] = await Promise.all([
      query,
      supabase.from('profiles').select('status_akun'),
      supabase.from('lessons').select('id', { count: 'exact', head: true }),
      supabase.from('learning_progress').select('user_id').eq('status_selesai', true),
    ]);

    if (usersRes.error) throw new Error(usersRes.error.message);

    const statusRows = allStatusRes.data || [];
    const counts = {
      all: statusRows.length,
      pending: statusRows.filter((r) => r.status_akun === 'Pending').length,
      active: statusRows.filter((r) => r.status_akun === 'Active').length,
    };

    const totalMateri = lessonsCountRes.count || 0;
    const progressMap = new Map<string, number>();
    for (const p of progressRes.data || []) {
      const uid = String(p.user_id);
      progressMap.set(uid, (progressMap.get(uid) || 0) + 1);
    }

    const mapped = ((usersRes.data || []) as ProfileRow[]).map((row) => {
      const base = mapProfileRow(row);
      const selesai = progressMap.get(base.id) || 0;
      const persen = totalMateri > 0 ? Math.round((selesai / totalMateri) * 100) : 0;
      return {
        ...base,
        materiSelesai: selesai,
        totalMateri,
        persen: Math.min(100, persen),
      };
    });

    const total = usersRes.count ?? mapped.length;

    return NextResponse.json({
      success: true,
      data: mapped,
      counts,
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
  const auth = await requireActiveAdmin(false);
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

    if (
      userId === auth.profile.id &&
      ((newStatus && newStatus !== 'Active') || newRole === 'Member')
    ) {
      return NextResponse.json(
        {
          success: false,
          message: 'Anda tidak dapat menonaktifkan atau menurunkan role akun Admin milik sendiri.',
        },
        { status: 400 }
      );
    }

    const patch: Record<string, string> = {};
    if (newStatus && VALID_STATUSES.includes(newStatus)) {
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
    let { error } = await supabase.from('profiles').update(patch).eq('id', userId);
    // Fallback jika user belum menjalankan 0002 (Inactive/Rejected -> Suspended)
    if (
      error &&
      error.message.includes('profiles_status_akun_check') &&
      (patch.status_akun === 'Inactive' || patch.status_akun === 'Rejected')
    ) {
      const retry = await supabase
        .from('profiles')
        .update({ ...patch, status_akun: 'Suspended' })
        .eq('id', userId);
      error = retry.error;
    }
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
