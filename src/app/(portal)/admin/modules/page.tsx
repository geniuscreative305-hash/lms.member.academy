import React from 'react';
import { redirect } from 'next/navigation';
import { requireActiveAdmin } from '@/lib/auth';
import { AdminModulesClient } from '@/components/admin/AdminModulesClient';

export const dynamic = 'force-dynamic';

export default async function AdminModulesPage() {
  const auth = await requireActiveAdmin(true);
  if (!auth.ok) {
    redirect('/home');
  }

  return <AdminModulesClient isDemo={Boolean(auth.profile.isDemo)} />;
}
