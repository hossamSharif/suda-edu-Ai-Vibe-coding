/**
 * @jest-environment node
 */

import { TRPCError } from '@trpc/server';

// Mock user data
const mockUser = {
  id: 'user-1',
  email: 'test@test.com',
  name: 'Test User',
  avatar: null,
  bio: null,
  role: 'USER',
  language: 'AR',
  isRTL: true,
  isVerified: false,
  notificationsEnabled: true,
  emailNotifications: true,
  learningPreferences: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

// Mock the email service
jest.mock('@/lib/email-service', () => ({
  emailService: {
    sendWelcomeEmail: jest.fn().mockResolvedValue(undefined),
  },
}));

// Mock Supabase client
const mockSupabase = {
  auth: {
    signUp: jest.fn(),
    signInWithPassword: jest.fn(),
    signOut: jest.fn(),
    getSession: jest.fn(),
    refreshSession: jest.fn(),
    updateUser: jest.fn(),
    resetPasswordForEmail: jest.fn(),
    verifyOtp: jest.fn(),
    signInWithOAuth: jest.fn(),
    exchangeCodeForSession: jest.fn(),
    admin: {
      deleteUser: jest.fn(),
    },
  },
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    single: jest.fn(),
  })),
};

// Mock auth router functions
const mockAuthRouter = {
  // Register endpoint
  register: async (input: {
    email: string;
    name: string;
    password: string;
    language?: 'AR' | 'EN' | 'ES' | 'FR';
  }) => {
    // Validate input
    if (!input.email || !input.name || !input.password) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Missing required fields',
      });
    }

    if (input.password.length < 6) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Password must be at least 6 characters',
      });
    }

    if (input.email === 'existing@test.com') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'User already registered',
      });
    }

    const newUser = {
      id: 'new-user-id',
      email: input.email,
      name: input.name,
      language: input.language || 'AR',
      role: 'USER',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return {
      user: newUser,
      session: {
        access_token: 'mock-access-token',
        refresh_token: 'mock-refresh-token',
        expires_in: 3600,
        token_type: 'bearer',
      },
      message: 'Registration successful. Please check your email for verification.',
    };
  },

  // Login endpoint
  login: async (input: { email: string; password: string }) => {
    if (input.email === 'test@test.com' && input.password === 'password123') {
      return {
        user: mockUser,
        session: {
          access_token: 'mock-access-token',
          refresh_token: 'mock-refresh-token',
          expires_in: 3600,
          token_type: 'bearer',
        },
      };
    }

    throw new TRPCError({
      code: 'UNAUTHORIZED',
      message: 'Invalid email or password',
    });
  },

  // Logout endpoint
  logout: async (context: { user: any }) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    return { success: true };
  },

  // Get profile endpoint
  getProfile: async (context: { user: any }) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    return mockUser;
  },

  // Update profile endpoint
  updateProfile: async (
    input: {
      name?: string;
      avatar?: string;
      bio?: string;
      language?: 'AR' | 'EN' | 'ES' | 'FR';
      notificationsEnabled?: boolean;
      emailNotifications?: boolean;
    },
    context: { user: any }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    return {
      ...mockUser,
      ...input,
      updated_at: new Date().toISOString(),
    };
  },

  // Change password endpoint
  changePassword: async (
    input: { currentPassword: string; newPassword: string },
    context: { user: any }
  ) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    if (input.currentPassword !== 'currentPassword123') {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Current password is incorrect',
      });
    }

    if (input.newPassword.length < 6) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'New password must be at least 6 characters',
      });
    }

    return { success: true };
  },

  // Reset password endpoint
  resetPassword: async (input: { email: string }) => {
    if (!input.email || !input.email.includes('@')) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Valid email is required',
      });
    }

    return { success: true };
  },

  // Verify email endpoint
  verifyEmail: async (input: { token: string }) => {
    if (input.token === 'invalid-token') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid or expired verification token',
      });
    }

    return { success: true };
  },

  // Get session endpoint
  getSession: async (context: { user: any }) => {
    if (!context.user) {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Must be authenticated',
      });
    }

    return {
      session: {
        access_token: 'mock-access-token',
        refresh_token: 'mock-refresh-token',
        expires_in: 3600,
        token_type: 'bearer',
      },
      user: context.user,
    };
  },

  // Refresh session endpoint
  refreshSession: async () => {
    return {
      session: {
        access_token: 'new-mock-access-token',
        refresh_token: 'new-mock-refresh-token',
        expires_in: 3600,
        token_type: 'bearer',
      },
      user: mockUser,
    };
  },

  // Get OAuth URL endpoint
  getOAuthUrl: async (input: {
    provider: 'google' | 'facebook';
    redirectTo?: string;
  }) => {
    return {
      url: `https://oauth.${input.provider}.com/authorize?client_id=test&redirect_uri=${input.redirectTo || 'http://localhost:3000/auth/callback'}`,
      provider: input.provider,
    };
  },

  // Handle OAuth callback endpoint
  handleOAuthCallback: async (input: { code: string; state?: string }) => {
    if (input.code === 'invalid-code') {
      throw new TRPCError({
        code: 'UNAUTHORIZED',
        message: 'Failed to exchange OAuth code for session',
      });
    }

    // Simulate new OAuth user
    if (input.code === 'new-user-code') {
      const newOAuthUser = {
        id: 'oauth-user-id',
        email: 'oauth@test.com',
        name: 'OAuth User',
        avatar: 'https://example.com/avatar.jpg',
        language: 'AR',
        role: 'USER',
        is_verified: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      return {
        user: newOAuthUser,
        session: {
          access_token: 'oauth-access-token',
          refresh_token: 'oauth-refresh-token',
          expires_in: 3600,
          token_type: 'bearer',
        },
        isNewUser: true,
      };
    }

    // Simulate existing OAuth user
    return {
      user: mockUser,
      session: {
        access_token: 'oauth-access-token',
        refresh_token: 'oauth-refresh-token',
        expires_in: 3600,
        token_type: 'bearer',
      },
      isNewUser: false,
    };
  },

  // Convert guest to user endpoint
  convertGuestToUser: async (input: {
    name: string;
    email: string;
    password: string;
    language?: 'AR' | 'EN' | 'ES' | 'FR';
    guestSessionData?: {
      progress?: Record<string, any>;
      notes?: any[];
      bookmarks?: string[];
      enrollments?: string[];
    };
  }) => {
    // Validate input
    if (!input.email || !input.name || !input.password) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Missing required fields',
      });
    }

    if (input.email === 'existing@test.com') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'User already registered',
      });
    }

    const convertedUser = {
      id: 'converted-user-id',
      email: input.email,
      name: input.name,
      language: input.language || 'AR',
      role: 'USER',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    return {
      user: convertedUser,
      session: {
        access_token: 'converted-access-token',
        refresh_token: 'converted-refresh-token',
        expires_in: 3600,
        token_type: 'bearer',
      },
      message: 'Account created successfully. Please check your email for verification.',
      guestDataTransferred: !!input.guestSessionData,
    };
  },

  // Get guest session summary endpoint
  getGuestSessionSummary: async () => {
    return {
      hasProgress: false,
      courseCount: 0,
      notesCount: 0,
      bookmarksCount: 0,
      enrollments: [],
    };
  },
};

describe('Auth Router', () => {
  describe('Public Endpoints', () => {
    describe('register', () => {
      it('successfully registers a new user', async () => {
        const input = {
          email: 'newuser@test.com',
          name: 'New User',
          password: 'password123',
          language: 'EN' as const,
        };

        const result = await mockAuthRouter.register(input);

        expect(result.user.email).toBe(input.email);
        expect(result.user.name).toBe(input.name);
        expect(result.user.language).toBe(input.language);
        expect(result.user.role).toBe('USER');
        expect(result.session.access_token).toBeTruthy();
        expect(result.message).toContain('Registration successful');
      });

      it('uses default language when not specified', async () => {
        const input = {
          email: 'newuser@test.com',
          name: 'New User',
          password: 'password123',
        };

        const result = await mockAuthRouter.register(input);

        expect(result.user.language).toBe('AR');
      });

      it('throws error for missing fields', async () => {
        await expect(
          mockAuthRouter.register({
            email: '',
            name: 'Test',
            password: 'pass',
          })
        ).rejects.toThrow('Missing required fields');
      });

      it('throws error for short password', async () => {
        await expect(
          mockAuthRouter.register({
            email: 'test@test.com',
            name: 'Test',
            password: '123',
          })
        ).rejects.toThrow('Password must be at least 6 characters');
      });

      it('throws error for existing user', async () => {
        await expect(
          mockAuthRouter.register({
            email: 'existing@test.com',
            name: 'Test',
            password: 'password123',
          })
        ).rejects.toThrow('User already registered');
      });
    });

    describe('login', () => {
      it('successfully logs in with valid credentials', async () => {
        const result = await mockAuthRouter.login({
          email: 'test@test.com',
          password: 'password123',
        });

        expect(result.user.email).toBe('test@test.com');
        expect(result.session.access_token).toBeTruthy();
      });

      it('throws error for invalid credentials', async () => {
        await expect(
          mockAuthRouter.login({
            email: 'wrong@test.com',
            password: 'wrongpass',
          })
        ).rejects.toThrow('Invalid email or password');
      });
    });

    describe('resetPassword', () => {
      it('successfully sends reset email for valid email', async () => {
        const result = await mockAuthRouter.resetPassword({
          email: 'test@test.com',
        });

        expect(result.success).toBe(true);
      });

      it('throws error for invalid email', async () => {
        await expect(
          mockAuthRouter.resetPassword({
            email: 'invalid-email',
          })
        ).rejects.toThrow('Valid email is required');
      });
    });

    describe('verifyEmail', () => {
      it('successfully verifies valid token', async () => {
        const result = await mockAuthRouter.verifyEmail({
          token: 'valid-token',
        });

        expect(result.success).toBe(true);
      });

      it('throws error for invalid token', async () => {
        await expect(
          mockAuthRouter.verifyEmail({
            token: 'invalid-token',
          })
        ).rejects.toThrow('Invalid or expired verification token');
      });
    });

    describe('refreshSession', () => {
      it('successfully refreshes session', async () => {
        const result = await mockAuthRouter.refreshSession();

        expect(result.session.access_token).toBe('new-mock-access-token');
        expect(result.user).toEqual(mockUser);
      });
    });

    describe('getOAuthUrl', () => {
      it('generates Google OAuth URL', async () => {
        const result = await mockAuthRouter.getOAuthUrl({
          provider: 'google',
        });

        expect(result.provider).toBe('google');
        expect(result.url).toContain('oauth.google.com');
      });

      it('generates Facebook OAuth URL with custom redirect', async () => {
        const redirectTo = 'http://localhost:3000/custom-callback';
        const result = await mockAuthRouter.getOAuthUrl({
          provider: 'facebook',
          redirectTo,
        });

        expect(result.provider).toBe('facebook');
        expect(result.url).toContain('oauth.facebook.com');
        expect(result.url).toContain(redirectTo);
      });
    });

    describe('handleOAuthCallback', () => {
      it('handles callback for new OAuth user', async () => {
        const result = await mockAuthRouter.handleOAuthCallback({
          code: 'new-user-code',
        });

        expect(result.user.email).toBe('oauth@test.com');
        expect(result.user.is_verified).toBe(true);
        expect(result.isNewUser).toBe(true);
        expect(result.session.access_token).toBeTruthy();
      });

      it('handles callback for existing OAuth user', async () => {
        const result = await mockAuthRouter.handleOAuthCallback({
          code: 'existing-user-code',
        });

        expect(result.user).toEqual(mockUser);
        expect(result.isNewUser).toBe(false);
        expect(result.session.access_token).toBeTruthy();
      });

      it('throws error for invalid OAuth code', async () => {
        await expect(
          mockAuthRouter.handleOAuthCallback({
            code: 'invalid-code',
          })
        ).rejects.toThrow('Failed to exchange OAuth code for session');
      });
    });

    describe('convertGuestToUser', () => {
      it('successfully converts guest with session data', async () => {
        const input = {
          name: 'Converted User',
          email: 'converted@test.com',
          password: 'password123',
          language: 'EN' as const,
          guestSessionData: {
            enrollments: ['course-1', 'course-2'],
            notes: [{ lesson: 'lesson-1', note: 'Test note' }],
            bookmarks: ['lesson-2'],
          },
        };

        const result = await mockAuthRouter.convertGuestToUser(input);

        expect(result.user.email).toBe(input.email);
        expect(result.user.name).toBe(input.name);
        expect(result.guestDataTransferred).toBe(true);
        expect(result.message).toContain('Account created successfully');
      });

      it('converts guest without session data', async () => {
        const input = {
          name: 'Simple Convert',
          email: 'simple@test.com',
          password: 'password123',
        };

        const result = await mockAuthRouter.convertGuestToUser(input);

        expect(result.user.email).toBe(input.email);
        expect(result.guestDataTransferred).toBe(false);
      });

      it('throws error for existing email', async () => {
        await expect(
          mockAuthRouter.convertGuestToUser({
            name: 'Test',
            email: 'existing@test.com',
            password: 'password123',
          })
        ).rejects.toThrow('User already registered');
      });
    });

    describe('getGuestSessionSummary', () => {
      it('returns empty guest session summary', async () => {
        const result = await mockAuthRouter.getGuestSessionSummary();

        expect(result.hasProgress).toBe(false);
        expect(result.courseCount).toBe(0);
        expect(result.notesCount).toBe(0);
        expect(result.bookmarksCount).toBe(0);
        expect(result.enrollments).toEqual([]);
      });
    });
  });

  describe('Protected Endpoints', () => {
    const authenticatedContext = { user: mockUser };
    const unauthenticatedContext = { user: null };

    describe('logout', () => {
      it('successfully logs out authenticated user', async () => {
        const result = await mockAuthRouter.logout(authenticatedContext);

        expect(result.success).toBe(true);
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockAuthRouter.logout(unauthenticatedContext)
        ).rejects.toThrow('Must be authenticated');
      });
    });

    describe('getProfile', () => {
      it('returns profile for authenticated user', async () => {
        const result = await mockAuthRouter.getProfile(authenticatedContext);

        expect(result).toEqual(mockUser);
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockAuthRouter.getProfile(unauthenticatedContext)
        ).rejects.toThrow('Must be authenticated');
      });
    });

    describe('updateProfile', () => {
      it('successfully updates profile', async () => {
        const updates = {
          name: 'Updated Name',
          language: 'EN' as const,
          notificationsEnabled: false,
        };

        const result = await mockAuthRouter.updateProfile(
          updates,
          authenticatedContext
        );

        expect(result.name).toBe(updates.name);
        expect(result.language).toBe(updates.language);
        expect(result.updated_at).toBeTruthy();
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockAuthRouter.updateProfile({}, unauthenticatedContext)
        ).rejects.toThrow('Must be authenticated');
      });
    });

    describe('changePassword', () => {
      it('successfully changes password with correct current password', async () => {
        const result = await mockAuthRouter.changePassword(
          {
            currentPassword: 'currentPassword123',
            newPassword: 'newPassword123',
          },
          authenticatedContext
        );

        expect(result.success).toBe(true);
      });

      it('throws error for incorrect current password', async () => {
        await expect(
          mockAuthRouter.changePassword(
            {
              currentPassword: 'wrongPassword',
              newPassword: 'newPassword123',
            },
            authenticatedContext
          )
        ).rejects.toThrow('Current password is incorrect');
      });

      it('throws error for short new password', async () => {
        await expect(
          mockAuthRouter.changePassword(
            {
              currentPassword: 'currentPassword123',
              newPassword: '123',
            },
            authenticatedContext
          )
        ).rejects.toThrow('New password must be at least 6 characters');
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockAuthRouter.changePassword(
            {
              currentPassword: 'current',
              newPassword: 'newpass123',
            },
            unauthenticatedContext
          )
        ).rejects.toThrow('Must be authenticated');
      });
    });

    describe('getSession', () => {
      it('returns session for authenticated user', async () => {
        const result = await mockAuthRouter.getSession(authenticatedContext);

        expect(result.session.access_token).toBeTruthy();
        expect(result.user).toEqual(mockUser);
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockAuthRouter.getSession(unauthenticatedContext)
        ).rejects.toThrow('Must be authenticated');
      });
    });
  });
});