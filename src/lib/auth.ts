import { cookies } from 'next/headers';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { buildDemoUser, DEMO_COOKIE_NAME, getAvatarUrl } from '@/lib/demo';
import type { AccountStatus, UserProfile, UserRole } from '@/types/lms';

export interface ProfileRow {
  id: string;
  user_code: string;
  nama_lengkap: string;
  username: string;
  email: string;
  role: UserRole;
  whatsapp?: string;
  avatar_url?: string;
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
    avatarUrl: getAvatarUrl(row.nama_lengkap, row.avatar_url, row.role),
    status: row.status_akun,
    tanggalDaftar: row.created_at ? row.created_at.slice(0, 10) : '',
    isDemo: false,
  };
}

export async function getDemoProfileFromCookies(): Promise<UserProfile | null> {
  const cookieStore = await cookies();
  const demoRole = cookieStore.get(DEMO_COOKIE_NAME)?.value;
  if (demoRole === 'Admin' || demoRole === 'Member') {
    return buildDemoUser(demoRole);
  }
  return null;
}

export async function getAuthenticatedProfile(): Promise<{
  profile: UserProfile | null;
  error?: string;
}> {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createServerSupabaseClient();
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (!authError && user) {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle<ProfileRow>();

        if (!profileError && profileData) {
          return { profile: mapProfileRow(profileData) };
        }
      }
    } catch {
      // Fallback ke cek mode demo
    }
  }

  const demoUser = await getDemoProfileFromCookies();
  if (demoUser) {
    return { profile: demoUser };
  }

  return { profile: null };
}

export async function requireActiveUser(allowDemo = false): Promise<
  { ok: true; profile: UserProfile } | { ok: false; status: number; message: string }
> {
  const { profile } = await getAuthenticatedProfile();
  if (!profile) {
    return { ok: false, status: 401, message: 'Sesi Anda telah berakhir. Silakan login kembali.' };
  }

  if (profile.isDemo && !allowDemo) {
    return {
      ok: false,
      status: 403,
      message: 'Mode Demo Sandbox hanya untuk simulasi lokal dan tidak mengubah data server.',
    };
  }

  if (profile.status === 'Pending') {
    return {
      ok: false,
      status: 403,
      message:
        'Pendaftaran akun Anda masih menunggu persetujuan (approval) dari Administrator.',
    };
  }

  if (profile.status !== 'Active') {
    return {
      ok: false,
      status: 403,
      message: 'Akun Anda dinonaktifkan atau ditolak oleh administrator.',
    };
  }

  return { ok: true, profile };
}

export async function requireActiveAdmin(allowDemo = false): Promise<
  { ok: true; profile: UserProfile } | { ok: false; status: number; message: string }
> {
  const auth = await requireActiveUser(allowDemo);
  if (!auth.ok) return auth;

  if (auth.profile.role !== 'Admin') {
    return {
      ok: false,
      status: 403,
      message: 'Akses ditolak. Fitur ini khusus untuk Administrator.',
    };
  }

  return auth;
}
