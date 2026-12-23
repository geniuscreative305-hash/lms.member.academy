import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import type { AccountStatus, UserProfile, UserRole } from '@/types/lms';

interface ProfileRow {
  id: string;
  user_code: string;
  nama_lengkap: string;
  username: string;
  email: string;
  role: UserRole;
  whatsapp: string;
  status_akun: AccountStatus;
  created_at: string;
}

export function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    userCode: row.user_code,
    nama: row.nama_lengkap,
    username: row.username,
    email: row.email,
    role: row.role,
    whatsapp: row.whatsapp || '',
    status: row.status_akun,
    tanggalDaftar: row.created_at ? row.created_at.slice(0, 10) : '',
  };
}

export async function getAuthenticatedProfile(): Promise<{
  profile: UserProfile | null;
  error?: string;
}> {
  if (!isSupabaseConfigured()) {
    return { profile: null, error: 'SUPABASE_NOT_CONFIGURED' };
  }

  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { profile: null };
  }

  const { data: profileData, error: profileError } = await supabase
    .from('profiles')
    .select(
      'id, user_code, nama_lengkap, username, email, role, whatsapp, status_akun, created_at'
    )
    .eq('id', user.id)
    .maybeSingle<ProfileRow>();

  if (profileError || !profileData) {
    return { profile: null, error: profileError?.message || 'Profil tidak ditemukan.' };
  }

  return { profile: mapProfileRow(profileData) };
}

export async function requireActiveUser(): Promise<
  { ok: true; profile: UserProfile } | { ok: false; status: number; message: string }
> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      status: 503,
      message: 'Konfigurasi Supabase belum diisi di server environment variables.',
    };
  }

  const { profile } = await getAuthenticatedProfile();
  if (!profile) {
    return { ok: false, status: 401, message: 'Sesi Anda telah berakhir. Silakan login kembali.' };
  }

  if (profile.status === 'Pending') {
    return {
      ok: false,
      status: 403,
      message: 'Akun Anda masih berstatus Pending. Mohon tunggu persetujuan Admin.',
    };
  }

  if (profile.status === 'Suspended') {
    return {
      ok: false,
      status: 403,
      message: 'Akun Anda sedang dinonaktifkan. Silakan hubungi Admin Academy AI.',
    };
  }

  return { ok: true, profile };
}

export async function requireActiveAdmin(): Promise<
  { ok: true; profile: UserProfile } | { ok: false; status: number; message: string }
> {
  const auth = await requireActiveUser();
  if (!auth.ok) return auth;

  if (auth.profile.role !== 'Admin') {
    return {
      ok: false,
      status: 403,
      message: 'Akses ditolak. Fitur ini khusus untuk role Admin.',
    };
  }

  return auth;
}
