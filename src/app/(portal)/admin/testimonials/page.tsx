'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { usePortal } from '@/components/lms/PortalContext';
import { AdminTestimonialsClient } from '@/components/admin/AdminTestimonialsClient';

export default function AdminTestimonialsPage() {
  const { user } = usePortal();
  const router = useRouter();

  useEffect(() => {
    if (user.role !== 'Admin') {
      router.replace('/home');
    }
  }, [router, user.role]);

  if (user.role !== 'Admin') return null;

  return <AdminTestimonialsClient isDemo={Boolean(user.isDemo)} />;
}
