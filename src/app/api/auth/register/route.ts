import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { isServiceRoleConfigured, isSupabaseConfigured } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        {
          success: false,
          message: 'Konfigurasi Supabase belum diisi di server environment variables.',
        },
        { status: 503 }
      );
    }

    const body = await request.json();
    const namaLengkap = String(body?.namaLengkap || '').trim();
    const email = String(body?.email || '').trim().toLowerCase();
    const username = String(body?.username || '').trim().toLowerCase();
    const whatsapp = String(body?.whatsapp || '').trim();
    const password = String(body?.password || '').trim();

    if (!namaLengkap || namaLengkap.length < 2) {
      return NextResponse.json(
        { success: false, message: 'Nama lengkap minimal 2 karakter.' },
        { status: 400 }
      );
    }
    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { success: false, message: 'Masukkan alamat email yang valid.' },
        { status: 400 }
      );
    }
    if (!username || username.length < 3 || !/^[a-z0-9._-]+$/.test(username)) {
      return NextResponse.json(
        {
          success: false,
          message:
            'Username minimal 3 karakter dan hanya boleh huruf, angka, titik, garis bawah, atau tanda hubung.',
        },
        { status: 400 }
      );
    }
    if (!password || password.length < 6) {
      return NextResponse.json(
        { success: false, message: 'Kata sandi minimal 6 karakter.' },
        { status: 400 }
      );
    }

    if (isServiceRoleConfigured()) {
      const admin = createAdminSupabaseClient();

      // Cek duplikasi username atau email
      const { data: existingUsername } = await admin
        .from('profiles')
        .select('id')
        .ilike('username', username)
        .maybeSingle();

      if (existingUsername) {
        return NextResponse.json(
          {
            success: false,
            message: `Username '${username}' sudah digunakan. Silakan pilih username lain.`,
          },
          { status: 409 }
        );
      }

      const { data: existingEmail } = await admin
        .from('profiles')
        .select('id')
        .ilike('email', email)
        .maybeSingle();

      if (existingEmail) {
        return NextResponse.json(
          {
            success: false,
            message: 'Alamat email ini sudah terdaftar. Silakan langsung masuk.',
          },
          { status: 409 }
        );
      }

      const { data: createdUser, error: createErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: {
          nama_lengkap: namaLengkap,
          username,
          whatsapp,
        },
      });

      if (createErr || !createdUser.user) {
        return NextResponse.json(
          {
            success: false,
            message: createErr?.message || 'Gagal mendaftarkan akun baru.',
          },
          { status: 400 }
        );
      }

      // Pastikan profil tersimpan lengkap dengan status Pending (fallback jika trigger lambat/belum jalan)
      await admin.from('profiles').upsert(
        {
          id: createdUser.user.id,
          nama_lengkap: namaLengkap,
          username,
          email,
          whatsapp,
          role: 'Member',
          status_akun: 'Pending',
        },
        { onConflict: 'id' }
      );

      return NextResponse.json({
        success: true,
        message:
          'Pendaftaran berhasil! Akun Anda berstatus Pending dan menunggu persetujuan Admin sebelum dapat login.',
      });
    }

    // Fallback menggunakan anon signUp bila service role belum diisi
    const supabase = await createServerSupabaseClient();
    const { error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          nama_lengkap: namaLengkap,
          username,
          whatsapp,
        },
      },
    });

    if (signUpError) {
      return NextResponse.json(
        { success: false, message: signUpError.message },
        { status: 400 }
      );
    }

    await supabase.auth.signOut();

    return NextResponse.json({
      success: true,
      message:
        'Pendaftaran berhasil! Akun Anda sedang menunggu verifikasi dan aktivasi dari Admin sebelum dapat login.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Registrasi gagal.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
