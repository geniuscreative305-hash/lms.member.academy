export function getSupabaseUrl(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
}

export function getSupabaseAnonKey(): string {
  return process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || '';
}

export function getSupabaseServiceRoleKey(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() || '';
}

export function isSupabaseConfigured(): boolean {
  const url = getSupabaseUrl();
  const anon = getSupabaseAnonKey();
  return Boolean(
    url &&
      anon &&
      url.startsWith('http') &&
      !url.includes('your-project-ref') &&
      !anon.includes('your-supabase-anon-key')
  );
}

export function isServiceRoleConfigured(): boolean {
  const key = getSupabaseServiceRoleKey();
  return Boolean(key && !key.includes('your-supabase-service-role-key'));
}

export function getDefaultAdminWhatsapp(): string {
  return (process.env.NEXT_PUBLIC_ADMIN_WHATSAPP || '6281234567890').replace(/[^0-9]/g, '');
}
