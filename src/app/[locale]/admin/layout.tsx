'use client';

import { AdminProvider } from '@/lib/admin-auth';
import { AdminNavigation } from '@/components/admin/AdminNavigation';

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AdminProvider>
      <div className="min-h-screen bg-gray-50">
        <AdminNavigation />
        <main>
          {children}
        </main>
      </div>
    </AdminProvider>
  );
}