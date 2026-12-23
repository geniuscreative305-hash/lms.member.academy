import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { isServiceRoleConfigured, isSupabaseConfigured } from '@/lib/supabase/env';
import { mapProfileRow } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          success: false,
          message:
            'Konfigurasi Supabase belum diisi. Silakan atur NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY terlebih dahulu.',
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const identifier = String(body?.identifier || body?.username || body?.email || '').trim();
    const password = String(body?.password || '').trim();

    if (!identifier || !password) {
      return NextResponse.json(
        { success: false, message: 'Email/Username dan kata sandi wajib diisi.' },
        { status: 400 }
      );
    }

    let emailToLogin = identifier.toLowerCase();

    // Dukung login menggunakan Username (lookup email secara aman di server)
    if (!identifier.includes('@')) {
      if (!isServiceRoleConfigured()) {
        return NextResponse.json(
          {
            success: false,
            message:
              'Login menggunakan Username memerlukan SUPABASE_SERVICE_ROLE_KEY di server. Silakan login menggunakan alamat Email Anda.',
          },
          { status: 400 }
        );
      }

      const admin = createAdminSupabaseClient();
      const { data: foundProfile } = await admin
        .from('profiles')
        .select('email')
        .ilike('username', identifier)
        .maybeSingle();

      if (!foundProfile?.email) {
        return NextResponse.json(
          { success: false, message: 'Username atau kata sandi tidak cocok.' },
          { status: 401 }
        );
      }
      emailToLogin = foundProfile.email.toLowerCase();
    }

    const supabase = await createServerSupabaseClient();
    const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
      email: emailToLogin,
      password,
    });

    if (signInError || !signInData.user) {
      return NextResponse.json(
        { success: false, message: 'Email/Username atau kata sandi tidak cocok.' },
        { status: 401 }
      );
    }

    const { data: profile, error: profileErr } = await supabase
      .from('profiles')
      .select(
        'id, user_code, nama_lengkap, username, email, role, whatsapp, status_akun, created_at'
      )
      .eq('id', signInData.user.id)
      .maybeSingle();

    if (profileErr || !profile) {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          success: false,
          message:
            'Profil akun tidak ditemukan di tabel profiles. Pastikan skema SQL Supabase sudah dijalankan.',
        },
        { status: 500 }
      );
    }

    if (profile.status_akun === 'Pending') {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          success: false,
          message:
            "Akun Anda masih dalam status 'Pending'. Mohon tunggu verifikasi dan persetujuan dari Admin.",
        },
        { status: 403 }
      );
    }

    if (profile.status_akun === 'Suspended') {
      await supabase.auth.signOut();
      return NextResponse.json(
        {
          success: false,
          message: 'Akun Anda dinonaktifkan sementara. Silakan hubungi Admin Academy AI.',
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      user: mapProfileRow(profile),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Terjadi kesalahan saat login.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
