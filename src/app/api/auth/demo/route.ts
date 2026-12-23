import { NextResponse } from 'next/server';
import { buildDemoUser, DEMO_COOKIE_NAME } from '@/lib/demo';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const role = body?.role === 'Admin' ? 'Admin' : 'Member';
    const user = buildDemoUser(role);

    const response = NextResponse.json({
      success: true,
      user,
      message: `Berhasil masuk Mode Demo Sandbox (${role}). Aktivitas Anda tidak akan mengubah data server.`,
    });

    response.cookies.set(DEMO_COOKIE_NAME, role, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 8, // 8 jam
    });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, message: 'Gagal memulai sesi Mode Demo.' },
      { status: 500 }
    );
  }
}
