import React from 'react';
import { cookies } from 'next/headers';
import { getAuthenticatedProfile } from '@/lib/auth';
import { getPublicLandingData } from '@/lib/portal-data';
import { DEMO_COOKIE_NAME } from '@/lib/demo';
import { LandingClient } from '@/components/landing/LandingClient';

export default async function LandingPage() {
  const cookieStore = await cookies();
  const allCookies = cookieStore.getAll();
  const hasAuthOrDemoCookie = allCookies.some(
    (c) =>
      c.name === DEMO_COOKIE_NAME ||
      (c.name.startsWith('sb-') && c.name.includes('-auth-token'))
  );

  // Fast-path: pengunjung publik tanpa cookie sesi tidak perlu memanggil Supabase Auth sama sekali!
  const [landingData, authResult] = await Promise.all([
    getPublicLandingData(),
    hasAuthOrDemoCookie ? getAuthenticatedProfile() : Promise.resolve({ profile: null }),
  ]);

  const activeUser =
    authResult.profile && authResult.profile.status === 'Active'
      ? {
          nama: authResult.profile.nama,
          role: authResult.profile.role,
          isDemo: Boolean(authResult.profile.isDemo),
        }
      : null;

  return <LandingClient data={landingData} activeUser={activeUser} />;
}
