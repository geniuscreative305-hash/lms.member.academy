import React from 'react';
import { redirect } from 'next/navigation';
import { requireActiveAdmin } from '@/lib/auth';
import { AdminPanelClient } from '@/components/admin/AdminPanelClient';

export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const auth = await requireActiveAdmin();
  if (!auth.ok) {
    redirect('/');
  }

  return <AdminPanelClient currentAdminId={auth.profile.id} />;
}
