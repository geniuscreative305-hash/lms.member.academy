'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePortal } from '@/components/lms/PortalContext';
import { AdminModulesClient } from '@/components/admin/AdminModulesClient';

export default function AdminModulesPage() {
  const { user } = usePortal();
  const router = useRouter();

  useEffect(() => {
    if (user.role !== 'Admin') {
      router.replace('/home');
    }
  }, [router, user.role]);

  if (user.role !== 'Admin') return null;

  return <AdminModulesClient isDemo={Boolean(user.isDemo)} />;
}
