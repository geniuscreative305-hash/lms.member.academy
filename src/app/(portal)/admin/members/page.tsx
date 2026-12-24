'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePortal } from '@/components/lms/PortalContext';
import { AdminMembersClient } from '@/components/admin/AdminMembersClient';

export default function AdminMembersPage() {
  const { user } = usePortal();
  const router = useRouter();

  useEffect(() => {
    if (user.role !== 'Admin') {
      router.replace('/home');
    }
  }, [router, user.role]);

  if (user.role !== 'Admin') return null;

  return <AdminMembersClient currentAdminId={user.id} isDemo={Boolean(user.isDemo)} />;
}
