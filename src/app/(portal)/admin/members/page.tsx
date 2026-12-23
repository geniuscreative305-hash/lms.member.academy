import React from 'react';
import { redirect } from 'next/navigation';
import { requireActiveAdmin } from '@/lib/auth';
import { AdminMembersClient } from '@/components/admin/AdminMembersClient';

export const dynamic = 'force-dynamic';

export default async function AdminMembersPage() {
  const auth = await requireActiveAdmin(true);
  if (!auth.ok) {
    redirect('/home');
  }

  return (
    <AdminMembersClient
      currentAdminId={auth.profile.id}
      isDemo={Boolean(auth.profile.isDemo)}
    />
  );
}
