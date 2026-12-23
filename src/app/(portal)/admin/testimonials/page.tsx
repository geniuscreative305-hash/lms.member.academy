import React from 'react';
import { redirect } from 'next/navigation';
import { requireActiveAdmin } from '@/lib/auth';
import { AdminTestimonialsClient } from '@/components/admin/AdminTestimonialsClient';

export const dynamic = 'force-dynamic';

export default async function AdminTestimonialsPage() {
  const auth = await requireActiveAdmin(true);
  if (!auth.ok) {
    redirect('/home');
  }

  return <AdminTestimonialsClient isDemo={Boolean(auth.profile.isDemo)} />;
}
