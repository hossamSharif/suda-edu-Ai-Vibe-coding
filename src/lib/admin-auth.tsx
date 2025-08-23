'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { createClient } from '@supabase/supabase-js';

// Admin user interface
export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'ORGANIZATION_ADMIN';
  isVerified: boolean;
  avatar?: string;
}

// Admin context interface
interface AdminContextType {
  adminUser: AdminUser | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  checkAdminAccess: () => boolean;
}

const AdminContext = createContext<AdminContextType>({
  adminUser: null,
  isLoading: true,
  login: async () => ({ success: false }),
  logout: async () => {},
  checkAdminAccess: () => false,
});

// Create Supabase client for admin authentication
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check for existing admin session on mount
  useEffect(() => {
    const checkAdminSession = async () => {
      try {
        // Check if user is authenticated with Supabase
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting session:', error);
          setIsLoading(false);
          return;
        }

        if (session?.user) {
          // Verify user has admin role using tRPC
          try {
            // Get user profile to check role using tRPC client
            const userProfile = await api.auth.getProfile.query();
            const user = userProfile;
            
            if (user && (user.role === 'ADMIN' || user.role === 'ORGANIZATION_ADMIN')) {
              const adminUser: AdminUser = {
                id: user.id,
                email: user.email,
                name: user.name,
                role: user.role,
                isVerified: user.isVerified || false,
                avatar: user.avatar,
              };
              
              setAdminUser(adminUser);
              // Store token for API calls
              localStorage.setItem('authToken', session.access_token);
            }
          } catch (apiError) {
            console.error('Error verifying admin role:', apiError);
          }
        }
      } catch (error) {
        console.error('Error checking admin session:', error);
      }
      setIsLoading(false);
    };

    checkAdminSession();
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    
    try {
      // Authenticate with Supabase
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (authError || !authData.session || !authData.user) {
        setIsLoading(false);
        return { 
          success: false, 
          error: authError?.message || 'Login failed. Please check your credentials.' 
        };
      }

      // Verify user has admin role using tRPC client
      try {
        const userProfile = await api.auth.getProfile.query();
        const user = userProfile;

        if (!user || (user.role !== 'ADMIN' && user.role !== 'ORGANIZATION_ADMIN')) {
          // Sign out the user since they don't have admin access
          await supabase.auth.signOut();
          setIsLoading(false);
          return { 
            success: false, 
            error: 'Access denied. Admin privileges required.' 
          };
        }

        // Create admin user object
        const adminUser: AdminUser = {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          isVerified: user.isVerified || false,
          avatar: user.avatar,
        };

        // Store authentication token
        localStorage.setItem('authToken', authData.session.access_token);
        
        setAdminUser(adminUser);
        setIsLoading(false);
        return { success: true };

      } catch (apiError) {
        // Sign out on API error
        await supabase.auth.signOut();
        setIsLoading(false);
        return { 
          success: false, 
          error: 'Failed to verify admin access. Please try again.' 
        };
      }

    } catch (error) {
      setIsLoading(false);
      return { 
        success: false, 
        error: 'Login failed. Please check your internet connection and try again.' 
      };
    }
  };

  const logout = async () => {
    try {
      // Sign out from Supabase
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
    
    // Clear local storage
    localStorage.removeItem('authToken');
    setAdminUser(null);
  };

  const checkAdminAccess = () => {
    return adminUser !== null && (adminUser.role === 'ADMIN' || adminUser.role === 'ORGANIZATION_ADMIN');
  };

  const value: AdminContextType = {
    adminUser,
    isLoading,
    login,
    logout,
    checkAdminAccess,
  };

  return (
    <AdminContext.Provider value={value}>
      {children}
    </AdminContext.Provider>
  );
}

// Hook to use admin context
export function useAdmin() {
  const context = useContext(AdminContext);
  if (!context) {
    throw new Error('useAdmin must be used within AdminProvider');
  }
  return context;
}

// Higher-order component to protect admin routes
export function withAdminAuth<P extends object>(Component: React.ComponentType<P>) {
  return function AdminProtectedComponent(props: P) {
    const { adminUser, isLoading } = useAdmin();
    const router = useRouter();

    useEffect(() => {
      if (!isLoading && !adminUser) {
        router.push('/admin/login');
      }
    }, [adminUser, isLoading, router]);

    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Verifying admin access...</p>
          </div>
        </div>
      );
    }

    if (!adminUser) {
      return null; // Will redirect to login
    }

    return <Component {...props} />;
  };
}

// Component to check admin permissions
export function AdminOnly({ 
  children, 
  requiredRole = 'ADMIN',
  fallback = <div>Access denied. Admin privileges required.</div>
}: { 
  children: React.ReactNode;
  requiredRole?: 'ADMIN' | 'ORGANIZATION_ADMIN';
  fallback?: React.ReactNode;
}) {
  const { adminUser } = useAdmin();

  if (!adminUser) {
    return fallback;
  }

  // Admin role has access to everything
  if (adminUser.role === 'ADMIN') {
    return <>{children}</>;
  }

  // Organization admin has limited access
  if (adminUser.role === 'ORGANIZATION_ADMIN' && requiredRole === 'ORGANIZATION_ADMIN') {
    return <>{children}</>;
  }

  return fallback;
}