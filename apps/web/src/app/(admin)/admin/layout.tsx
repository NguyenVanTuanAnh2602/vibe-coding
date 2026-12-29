'use client';

import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { AdminSidebar } from '@/components/layout/admin-sidebar';
import { Skeleton } from '@/components/ui/card';
import { useAuth } from '@/features/auth/auth-context';

export default function AdminLayout({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { user, isHydrating } = useAuth();

  useEffect(() => {
    if (!isHydrating && !user) {
      router.replace('/login');
    }
  }, [isHydrating, user, router]);

  if (isHydrating || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-6">
        <div className="w-full max-w-md space-y-3">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-background lg:flex-row">
      <AdminSidebar />
      <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
    </div>
  );
}
