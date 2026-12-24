import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseAnonKey, getSupabaseUrl, isSupabaseConfigured } from '@/lib/supabase/env';
import { DEMO_COOKIE_NAME } from '@/lib/demo';

const PUBLIC_PATHS = [
  '/',
  '/login',
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/logout',
  '/api/auth/demo',
];

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => (p === '/' ? pathname === '/' : pathname === p || pathname.startsWith(`${p}/`)));
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname.match(/\.(svg|png|jpg|jpeg|gif|webp|ico)$/)
  ) {
    return NextResponse.next();
  }

  // Fast-path: API routes melakukan validasi sesi sendiri via requireActiveUser / requireActiveAdmin.
  // Menghindari double network round-trip auth.getUser() di setiap request API.
  if (pathname.startsWith('/api/')) {
    return NextResponse.next();
  }

  const demoRole = request.cookies.get(DEMO_COOKIE_NAME)?.value;
  const hasDemoSession = demoRole === 'Admin' || demoRole === 'Member';
  const isPublic = isPublicRoute(pathname);

  if (!isSupabaseConfigured()) {
    if (!hasDemoSession && !isPublic) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      return NextResponse.redirect(loginUrl);
    }
    if (hasDemoSession && pathname === '/login') {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = '/home';
      return NextResponse.redirect(homeUrl);
    }
    return NextResponse.next();
  }

  // Fast-path: jika pengunjung belum memiliki cookie Supabase Auth sama sekali,
  // langsung lolosan halaman publik (Landing Page / & /login) dalam 0ms tanpa network hop!
  const hasSupabaseAuthCookie = request.cookies
    .getAll()
    .some((c) => c.name.startsWith('sb-') && c.name.includes('-auth-token'));

  if (!hasSupabaseAuthCookie) {
    if (hasDemoSession && pathname === '/login') {
      const homeUrl = request.nextUrl.clone();
      homeUrl.pathname = '/home';
      return NextResponse.redirect(homeUrl);
    }
    if (!hasDemoSession && !isPublic) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // Landing page '/' tetap bisa diakses siapa saja tanpa memblokir render
  if (pathname === '/') {
    return NextResponse.next();
  }

  // Fast-path untuk navigasi RSC client-side & prefetch antar-menu portal:
  // Saat pengguna sudah memiliki cookie sesi Supabase/Demo, hindari network round-trip auth.getUser()
  // pada setiap klik menu (verifikasi penuh tetap berjalan di document load, Server Layout, & semua API routes).
  const isRscOrPrefetch =
    request.headers.get('rsc') === '1' ||
    request.headers.get('next-router-prefetch') === '1' ||
    request.nextUrl.searchParams.has('_rsc');

  if (isRscOrPrefetch && (hasSupabaseAuthCookie || hasDemoSession)) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request: {
            headers: request.headers,
          },
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isAuthenticated = Boolean(user) || hasDemoSession;

  if (!isAuthenticated && !isPublic) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthenticated && pathname === '/login') {
    const homeUrl = request.nextUrl.clone();
    homeUrl.pathname = '/home';
    return NextResponse.redirect(homeUrl);
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
