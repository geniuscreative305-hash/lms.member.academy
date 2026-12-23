import { NextResponse } from 'next/server';
import { requireActiveAdmin } from '@/lib/auth';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getAvatarUrl } from '@/lib/demo';
import type { AccountStatus, StudentRecapItem, UserRole } from '@/types/lms';

export const dynamic = 'force-dynamic';

function csvEscape(val: unknown): string {
  const str = String(val ?? '');
  return `"${str.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const auth = await requireActiveAdmin();
  if (!auth.ok) {
    return NextResponse.json({ success: false, message: auth.message }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const format = (searchParams.get('format') || 'json').trim().toLowerCase();
    const page = Math.max(1, Number(searchParams.get('page') || 1) || 1);
    const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') || 20) || 20));
    const offset = (page - 1) * limit;

    const supabase = await createServerSupabaseClient();

    let profilesQuery = supabase
      .from('profiles')
      .select(
        'id, user_code, nama_lengkap, username, email, role, whatsapp, status_akun, created_at',
        { count: 'exact' }
      )
      .order('created_at', { ascending: false });

    if (search) {
      const safe = search.replace(/[%_,]/g, ' ').trim();
      if (safe) {
        profilesQuery = profilesQuery.or(
          `nama_lengkap.ilike.%${safe}%,username.ilike.%${safe}%,email.ilike.%${safe}%,user_code.ilike.%${safe}%`
        );
      }
    }

    if (format !== 'csv') {
      profilesQuery = profilesQuery.range(offset, offset + limit - 1);
    }

    const [profilesRes, lessonsCountRes, progressRes] = await Promise.all([
      profilesQuery,
      supabase.from('lessons').select('id', { count: 'exact', head: true }),
      supabase.from('learning_progress').select('user_id').eq('status_selesai', true),
    ]);

    if (profilesRes.error) throw new Error(profilesRes.error.message);
    if (lessonsCountRes.error) throw new Error(lessonsCountRes.error.message);
    if (progressRes.error) throw new Error(progressRes.error.message);

    const totalMateri = lessonsCountRes.count || 0;
    const progressCountMap = new Map<string, number>();

    for (const row of progressRes.data || []) {
      const uId = String(row.user_id);
      progressCountMap.set(uId, (progressCountMap.get(uId) || 0) + 1);
    }

    const list: StudentRecapItem[] = (profilesRes.data || []).map((u) => {
      const selesai = progressCountMap.get(u.id) || 0;
      const persen = totalMateri > 0 ? Math.round((selesai / totalMateri) * 100) : 0;
      return {
        id: u.id,
        userCode: u.user_code,
        nama: u.nama_lengkap,
        username: u.username,
        email: u.email,
        role: u.role as UserRole,
        whatsapp: u.whatsapp || '',
        avatarUrl: getAvatarUrl(u.nama_lengkap, undefined, u.role),
        status: u.status_akun as AccountStatus,
        tanggalDaftar: u.created_at ? u.created_at.slice(0, 10) : '',
        materiSelesai: selesai,
        totalMateri,
        persen,
      };
    });

    if (format === 'csv') {
      const header = 'ID,Nama,Username,Email,WhatsApp,Role,Status,MateriSelesai,TotalMateri,Persen\n';
      const rows = list
        .map((r) =>
          [
            csvEscape(r.userCode),
            csvEscape(r.nama),
            csvEscape(r.username),
            csvEscape(r.email),
            csvEscape(r.whatsapp),
            csvEscape(r.role),
            csvEscape(r.status),
            r.materiSelesai,
            r.totalMateri,
            `${r.persen}%`,
          ].join(',')
        )
        .join('\n');

      const today = new Date().toISOString().slice(0, 10);
      return new NextResponse(header + rows, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="Rekap_Progres_Academy_AI_${today}.csv"`,
        },
      });
    }

    const total = profilesRes.count ?? list.length;

    return NextResponse.json({
      success: true,
      data: list,
      totalMateriGlobal: totalMateri,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal memuat rekap progres member.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
