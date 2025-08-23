'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { createClient } from '@supabase/supabase-js';
// Direct HTTP calls to tRPC endpoints instead of using hooks
import guestSession from '@/lib/guest-session';
import type { User as SupabaseUser } from '@supabase/supabase-js';

// User interface that matches our database schema
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'USER' | 'ADMIN' | 'ORGANIZATION_ADMIN';
  language: 'AR' | 'EN' | 'ES' | 'FR';
  isVerified: boolean;
  avatar?: string;
  bio?: string;
  notificationsEnabled: boolean;
  emailNotifications: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  loginWithProvider: (provider: 'google' | 'facebook') => Promise<{ success: boolean; url?: string; error?: string }>;
  convertGuestToUser: (name: string, email: string, password: string, language?: 'AR' | 'EN' | 'ES' | 'FR') => Promise<{ success: boolean; error?: string; guestDataTransferred?: boolean }>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
  isGuest: boolean;
  hasGuestData: boolean;
  getGuestSessionSummary: () => any;
  supabaseUser: SupabaseUser | null;
  refreshSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Create Supabase client for authentication
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [supabaseUser, setSupabaseUser] = useState<SupabaseUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [hasGuestData, setHasGuestData] = useState(false);

  // Check for existing session and setup auth state listener
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // Get initial session from Supabase
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
          console.error('Error getting session:', error);
          setUser(null);
          setSupabaseUser(null);
          localStorage.removeItem('authToken');
          setIsLoading(false);
          return;
        }

        if (session?.user && session?.access_token) {
          await handleAuthUser(session.user, session.access_token);
        } else {
          // No session found, user is not authenticated
          setUser(null);
          setSupabaseUser(null);
          localStorage.removeItem('authToken');
        }
      } catch (error) {
        console.error('Error initializing auth:', error);
        // Even on error, make sure to clear loading state
        setUser(null);
        setSupabaseUser(null);
        localStorage.removeItem('authToken');
      } finally {
        // Always set loading to false, regardless of success or failure
        setIsLoading(false);
      }
    };

    // Setup auth state change listener
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event);
        
        if (event === 'SIGNED_IN' && session?.user) {
          await handleAuthUser(session.user, session.access_token);
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setSupabaseUser(null);
          localStorage.removeItem('authToken');
        } else if (event === 'TOKEN_REFRESHED' && session?.user) {
          // Update the stored token
          localStorage.setItem('authToken', session.access_token);
          setSupabaseUser(session.user);
        }
      }
    );

    initializeAuth();

    // Check for guest session data
    const checkGuestData = () => {
      const summary = guestSession.getSessionSummary();
      setHasGuestData(summary.hasProgress || summary.courseCount > 0);
    };

    checkGuestData();
    
    // Set up periodic check for guest data changes
    const guestDataInterval = setInterval(checkGuestData, 5000);

    // Cleanup subscription on unmount
    return () => {
      subscription?.unsubscribe();
      clearInterval(guestDataInterval);
    };
  }, []);

  // Handle authenticated user by fetching profile from our database
  const handleAuthUser = async (authUser: SupabaseUser, accessToken: string) => {
    try {
      setSupabaseUser(authUser);
      localStorage.setItem('authToken', accessToken);

      // Only try to fetch user profile if we have a valid session
      if (authUser && accessToken) {
        try {
          // Fetch user profile from our database using direct HTTP request
          const response = await fetch('/api/trpc/auth.getProfile', {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${accessToken}`,
            },
          });

          const data = await response.json();
          const userProfile = data.result?.data?.json;
          
          if (userProfile) {
            const user: User = {
              id: userProfile.id,
              email: userProfile.email,
              name: userProfile.name,
              role: userProfile.role as 'USER' | 'ADMIN' | 'ORGANIZATION_ADMIN',
              language: userProfile.language as 'AR' | 'EN' | 'ES' | 'FR',
              isVerified: userProfile.is_verified || false,
              avatar: userProfile.avatar || undefined,
              bio: userProfile.bio || undefined,
              notificationsEnabled: userProfile.notifications_enabled ?? true,
              emailNotifications: userProfile.email_notifications ?? true,
              createdAt: new Date(userProfile.created_at),
              updatedAt: new Date(userProfile.updated_at),
            };
            
            setUser(user);
          }
        } catch (profileError) {
          console.error('Error fetching user profile:', profileError);
          // If profile fetch fails, create a fallback user object from auth data
          const fallbackUser: User = {
            id: authUser.id,
            email: authUser.email || '',
            name: authUser.user_metadata?.name || authUser.email || 'User',
            role: 'USER',
            language: 'AR',
            isVerified: authUser.email_confirmed_at ? true : false,
            avatar: authUser.user_metadata?.avatar_url,
            bio: undefined,
            notificationsEnabled: true,
            emailNotifications: true,
            createdAt: new Date(authUser.created_at || Date.now()),
            updatedAt: new Date(authUser.updated_at || Date.now()),
          };
          setUser(fallbackUser);
        }
      }
    } catch (error) {
      console.error('Error handling authenticated user:', error);
      setUser(null);
    }
  };

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/trpc/auth.login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          json: { email, password }
        }),
      });

      const data = await response.json();
      
      if (data.result?.data?.json?.user && data.result?.data?.json?.session) {
        const result = data.result.data.json;
        await handleAuthUser(result.session.user, result.session.access_token);
        return { success: true };
      }
      
      return { success: false, error: data.error?.message || 'Login failed' };
    } catch (error: any) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: error.message || 'Login failed. Please check your credentials.' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (name: string, email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/trpc/auth.register', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          json: { 
            name, 
            email, 
            password,
            language: 'AR' // Default to Arabic
          }
        }),
      });

      const data = await response.json();
      
      if (data.result?.data?.json?.user) {
        const result = data.result.data.json;
        // Registration successful, but user may need to verify email
        if (result.session) {
          await handleAuthUser(result.session.user, result.session.access_token);
        }
        return { 
          success: true,
          error: result.message || 'Registration successful. Please check your email for verification.'
        };
      }
      
      return { success: false, error: data.error?.message || 'Registration failed' };
    } catch (error: any) {
      console.error('Registration error:', error);
      return { 
        success: false, 
        error: error.message || 'Registration failed. Please try again.' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/trpc/auth.logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`,
        },
        body: JSON.stringify({ json: {} }),
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
    
    // Clear local state
    setUser(null);
    setSupabaseUser(null);
    localStorage.removeItem('authToken');
  };

  const loginWithProvider = async (provider: 'google' | 'facebook'): Promise<{ success: boolean; url?: string; error?: string }> => {
    try {
      // Make direct HTTP request to tRPC endpoint
      const response = await fetch('/api/trpc/auth.getOAuthUrl', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('authToken') || ''}`,
        },
        body: JSON.stringify({
          json: {
            provider,
            redirectTo: `${window.location.origin}/auth/callback`,
          }
        }),
      });

      const data = await response.json();
      
      if (data.result?.data?.json?.url) {
        const url = data.result.data.json.url;
        // Redirect to OAuth provider
        window.location.href = url;
        return { success: true, url };
      }
      
      return { success: false, error: data.error?.message || 'Failed to get OAuth URL' };
    } catch (error: any) {
      console.error(`${provider} login error:`, error);
      return { 
        success: false, 
        error: error.message || `Failed to login with ${provider}` 
      };
    }
  };

  const convertGuestToUser = async (
    name: string, 
    email: string, 
    password: string, 
    language: 'AR' | 'EN' | 'ES' | 'FR' = 'AR'
  ): Promise<{ success: boolean; error?: string; guestDataTransferred?: boolean }> => {
    setIsLoading(true);
    try {
      // Get guest session data for transfer
      const guestSessionData = guestSession.exportForConversion();
      
      const response = await fetch('/api/trpc/auth.convertGuestToUser', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          json: {
            name,
            email,
            password,
            language,
            guestSessionData,
          }
        }),
      });

      const data = await response.json();
      const result = data.result?.data?.json;
      
      if (result.user) {
        // Clear guest session after successful conversion
        guestSession.clearSession();
        setHasGuestData(false);
        
        // Handle the new authenticated user
        if (result.session) {
          await handleAuthUser(result.session.user, result.session.access_token);
        }
        
        return { 
          success: true, 
          guestDataTransferred: result.guestDataTransferred 
        };
      }
      
      return { success: false, error: 'Guest conversion failed' };
    } catch (error: any) {
      console.error('Guest conversion error:', error);
      return { 
        success: false, 
        error: error.message || 'Failed to convert guest to registered user.' 
      };
    } finally {
      setIsLoading(false);
    }
  };

  const getGuestSessionSummary = () => {
    return guestSession.getSessionSummary();
  };

  const refreshSession = async () => {
    try {
      const { data, error } = await supabase.auth.refreshSession();
      
      if (error) {
        console.error('Session refresh error:', error);
        return;
      }
      
      if (data.session?.user) {
        await handleAuthUser(data.session.user, data.session.access_token);
      }
    } catch (error) {
      console.error('Error refreshing session:', error);
    }
  };

  const value: AuthContextType = {
    user,
    isLoading,
    login,
    register,
    loginWithProvider,
    convertGuestToUser,
    logout,
    isAuthenticated: !!user && !!supabaseUser,
    isGuest: !user && !supabaseUser,
    hasGuestData,
    getGuestSessionSummary,
    supabaseUser,
    refreshSession,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// HOC for protecting routes
export function withAuth<P extends object>(Component: React.ComponentType<P>) {
  return function AuthenticatedComponent(props: P) {
    const { isAuthenticated, isLoading, user } = useAuth();
    
    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      );
    }
    
    if (!isAuthenticated) {
      // Redirect to login page
      if (typeof window !== 'undefined') {
        window.location.href = '/ar/login';
      }
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              يرجى تسجيل الدخول
            </h1>
            <p className="text-gray-600">
              يجب تسجيل الدخول للوصول إلى هذه الصفحة
            </p>
          </div>
        </div>
      );
    }
    
    return <Component {...props} />;
  };
}

// HOC for role-based protection
export function withRole<P extends object>(
  Component: React.ComponentType<P>,
  requiredRole: 'USER' | 'ADMIN' | 'ORGANIZATION_ADMIN' = 'USER'
) {
  return function RoleProtectedComponent(props: P) {
    const { isAuthenticated, isLoading, user } = useAuth();
    
    if (isLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      );
    }
    
    if (!isAuthenticated || !user) {
      if (typeof window !== 'undefined') {
        window.location.href = '/ar/login';
      }
      return null;
    }

    // Check role permissions
    if (requiredRole === 'ADMIN' && user.role !== 'ADMIN') {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              غير مصرح
            </h1>
            <p className="text-gray-600">
              ليس لديك صلاحية للوصول إلى هذه الصفحة
            </p>
          </div>
        </div>
      );
    }
    
    if (requiredRole === 'ORGANIZATION_ADMIN' && 
        user.role !== 'ADMIN' && 
        user.role !== 'ORGANIZATION_ADMIN') {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900 mb-4">
              غير مصرح
            </h1>
            <p className="text-gray-600">
              ليس لديك صلاحية للوصول إلى هذه الصفحة
            </p>
          </div>
        </div>
      );
    }
    
    return <Component {...props} />;
  };
}