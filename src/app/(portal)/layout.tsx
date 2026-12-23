import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedProfile } from '@/lib/auth';
import { getPortalBootstrapData } from '@/lib/portal-data';
import { PortalProvider } from '@/components/lms/PortalContext';
import { PortalShell } from '@/components/layout/PortalShell';

export const dynamic = 'force-dynamic';

export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { profile } = await getAuthenticatedProfile();

  if (!profile || profile.status !== 'Active') {
    redirect('/login');
  }

  // Hydrate initial dashboard, slim catalog, dan favorites langsung dari server dalam 1 siklus paralel
  const initialBootstrap = await getPortalBootstrapData(profile);

  return (
    <PortalProvider initialUser={profile} initialBootstrap={initialBootstrap}>
      <PortalShell>{children}</PortalShell>
    </PortalProvider>
  );
}
