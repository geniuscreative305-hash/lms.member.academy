import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      await supabase.auth.signOut();
    }
    return NextResponse.json({ success: true, message: 'Anda telah berhasil keluar.' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal keluar.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
