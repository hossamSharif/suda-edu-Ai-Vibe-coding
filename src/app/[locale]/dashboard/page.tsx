'use client';

import { useAuth, withAuth } from '@/lib/auth';
import { DashboardContent } from '@/components/dashboard/DashboardContent';

function DashboardPageContent() {
  const { user, logout } = useAuth();

  if (!user) return null; // Will be handled by withAuth HOC

  return <DashboardContent user={user} onLogout={logout} />;
}

export default withAuth(DashboardPageContent);