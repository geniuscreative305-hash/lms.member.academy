import { NextResponse } from 'next/server';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { DEMO_COOKIE_NAME } from '@/lib/demo';

export const dynamic = 'force-dynamic';

export async function POST() {
  try {
    if (isSupabaseConfigured()) {
      const supabase = await createServerSupabaseClient();
      await supabase.auth.signOut();
    }
    const response = NextResponse.json({
      success: true,
      message: 'Anda telah keluar dari aplikasi.',
    });
    response.cookies.delete(DEMO_COOKIE_NAME);
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gagal keluar.';
    return NextResponse.json({ success: false, message }, { status: 500 });
  }
}
