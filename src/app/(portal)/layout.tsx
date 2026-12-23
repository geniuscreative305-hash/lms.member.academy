import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedProfile } from '@/lib/auth';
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

  return (
    <PortalProvider initialUser={profile}>
      <PortalShell>{children}</PortalShell>
    </PortalProvider>
  );
}
