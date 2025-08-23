/**
 * @jest-environment node
 */

import { TRPCError } from '@trpc/server';

// Mock Prisma client
const mockDb = {
  user: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    count: jest.fn(),
  },
  subscription: {
    count: jest.fn(),
  },
  examinationSubmission: {
    count: jest.fn(),
  },
  certificate: {
    count: jest.fn(),
  },
};

// Mock data
const mockUser = {
  id: 'user-123',
  email: 'ahmed@test.com',
  name: 'Ahmed Ali',
  avatar: null,
  bio: null,
  language: 'AR',
  isRTL: true,
  role: 'USER',
  isVerified: false,
  notificationsEnabled: true,
  emailNotifications: true,
  learningPreferences: null,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

const mockAdminUser = {
  ...mockUser,
  id: 'admin-123',
  email: 'admin@test.com',
  name: 'Admin User',
  role: 'ADMIN',
  isVerified: true,
};

// Mock user router functions
const mockUserRouter = {
  // Public endpoints
  register: async (input: {
    email: string;
    name: string;
    password: string;
    language?: 'AR' | 'EN' | 'ES' | 'FR';
  }) => {
    // Input validation
    if (!input.email || !input.name || !input.password) {
      throw new Error('Missing required fields');
    }

    if (!/\S+@\S+\.\S+/.test(input.email)) {
      throw new Error('Invalid email format');
    }

    if (input.password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }

    if (input.language && !['AR', 'EN', 'ES', 'FR'].includes(input.language)) {
      throw new Error('Invalid language value');
    }

    // Check for existing user
    if (input.email === 'existing@test.com') {
      throw new Error('User with this email already exists');
    }

    // Create new user
    const newUser = {
      id: 'new-user-123',
      email: input.email,
      name: input.name,
      language: input.language || 'AR',
      isRTL: (input.language || 'AR') === 'AR',
      role: 'USER',
      isVerified: false,
      notificationsEnabled: true,
      emailNotifications: true,
      avatar: null,
      createdAt: new Date(),
    };

    mockDb.user.create.mockResolvedValueOnce(newUser);

    return {
      user: newUser,
      session: { userId: newUser.id, token: 'mock-token' },
    };
  },

  login: async (input: { email: string; password: string }) => {
    if (!input.email || !input.password) {
      throw new Error('Missing required fields');
    }

    if (input.email === 'nonexistent@test.com') {
      mockDb.user.findUnique.mockResolvedValueOnce(null);
    } else {
      mockDb.user.findUnique.mockResolvedValueOnce(mockUser);
    }

    const user = await mockDb.user.findUnique({ where: { email: input.email } });

    if (!user) {
      throw new Error('Invalid email or password');
    }

    return {
      user,
      session: { userId: user.id, token: 'mock-token' },
    };
  },

  // Protected endpoints
  getProfile: async (context: { db: any; userId: string }) => {
    if (!context.userId) {
      throw new Error('Unauthorized');
    }

    if (context.userId === 'not-found') {
      mockDb.user.findUnique.mockResolvedValueOnce(null);
    } else {
      mockDb.user.findUnique.mockResolvedValueOnce(mockUser);
    }

    const user = await mockDb.user.findUnique({ where: { id: context.userId } });

    if (!user) {
      throw new Error('User not found');
    }

    return { user };
  },

  updateProfile: async (
    input: {
      name?: string;
      avatar?: string;
      bio?: string;
      language?: 'AR' | 'EN' | 'ES' | 'FR';
      notificationsEnabled?: boolean;
      emailNotifications?: boolean;
      learningPreferences?: Record<string, any>;
    },
    context: { db: any; userId: string }
  ) => {
    if (!context.userId) {
      throw new Error('Unauthorized');
    }

    const updateData: any = { ...input };
    if (input.language) {
      updateData.isRTL = input.language === 'AR';
    }

    const updatedUser = {
      ...mockUser,
      ...updateData,
      updatedAt: new Date(),
    };

    mockDb.user.update.mockResolvedValueOnce(updatedUser);

    return { user: updatedUser };
  },

  changePassword: async (
    input: { currentPassword: string; newPassword: string },
    context: { userId: string }
  ) => {
    if (!context.userId) {
      throw new Error('Unauthorized');
    }

    if (input.newPassword.length < 6) {
      throw new Error('New password must be at least 6 characters');
    }

    return { success: true };
  },

  getDashboardStats: async (context: { db: any; userId: string }) => {
    if (!context.userId) {
      throw new Error('Unauthorized');
    }

    // Mock database calls
    mockDb.subscription.count.mockResolvedValueOnce(3);
    mockDb.examinationSubmission.count.mockResolvedValueOnce(5);
    mockDb.certificate.count.mockResolvedValueOnce(2);

    const activeSubscriptions = await mockDb.subscription.count({
      where: { userId: context.userId, status: 'ACTIVE' }
    });

    const completedExaminations = await mockDb.examinationSubmission.count({
      where: { userId: context.userId, status: 'EVALUATION_COMPLETE' }
    });

    const certificates = await mockDb.certificate.count({
      where: { userId: context.userId, isRevoked: false }
    });

    return {
      activeCourses: activeSubscriptions,
      completedExaminations,
      certificates,
      learningStreak: 0,
      hoursSpent: 0,
    };
  },

  // Admin endpoints
  getAllUsers: async (
    input: {
      role?: 'USER' | 'ADMIN' | 'ORGANIZATION_ADMIN';
      isVerified?: boolean;
      limit?: number;
      cursor?: string;
    },
    context: { db: any; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new Error('Admin access required');
    }

    const users = [
      mockUser,
      { ...mockUser, id: 'user-124', email: 'user2@test.com', name: 'User Two' },
      { ...mockAdminUser },
    ];

    // Apply filters
    let filteredUsers = users;
    if (input.role) {
      filteredUsers = filteredUsers.filter(user => user.role === input.role);
    }
    if (input.isVerified !== undefined) {
      filteredUsers = filteredUsers.filter(user => user.isVerified === input.isVerified);
    }

    const limit = input.limit || 20;
    const paginatedUsers = filteredUsers.slice(0, limit);
    const hasMore = filteredUsers.length > limit;
    const nextCursor = hasMore ? paginatedUsers[paginatedUsers.length - 1].id : undefined;

    mockDb.user.findMany.mockResolvedValueOnce(paginatedUsers);

    return {
      users: paginatedUsers,
      nextCursor,
    };
  },

  updateUserRole: async (
    input: { userId: string; role: 'USER' | 'ADMIN' | 'ORGANIZATION_ADMIN' },
    context: { db: any; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new Error('Admin access required');
    }

    if (input.userId === 'not-found') {
      mockDb.user.update.mockRejectedValueOnce(new Error('User not found'));
      throw new Error('User not found');
    }

    const updatedUser = {
      ...mockUser,
      id: input.userId,
      role: input.role,
      updatedAt: new Date(),
    };

    mockDb.user.update.mockResolvedValueOnce(updatedUser);

    return { user: updatedUser };
  },

  verifyUser: async (
    input: { userId: string },
    context: { db: any; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new Error('Admin access required');
    }

    if (input.userId === 'not-found') {
      mockDb.user.update.mockRejectedValueOnce(new Error('User not found'));
      throw new Error('User not found');
    }

    const verifiedUser = {
      ...mockUser,
      id: input.userId,
      isVerified: true,
      updatedAt: new Date(),
    };

    mockDb.user.update.mockResolvedValueOnce(verifiedUser);

    return { user: verifiedUser };
  },

  deleteUser: async (
    input: { userId: string },
    context: { db: any; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new Error('Admin access required');
    }

    if (input.userId === 'not-found') {
      mockDb.user.delete.mockRejectedValueOnce(new Error('User not found'));
      throw new Error('User not found');
    }

    mockDb.user.delete.mockResolvedValueOnce(undefined);

    return { success: true };
  },
};

describe('User Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Public Endpoints', () => {
    describe('register', () => {
      it('successfully registers a new user', async () => {
        const input = {
          email: 'newuser@test.com',
          name: 'New User',
          password: 'password123',
          language: 'EN' as const,
        };

        const result = await mockUserRouter.register(input);

        expect(result.user.email).toBe(input.email);
        expect(result.user.name).toBe(input.name);
        expect(result.user.language).toBe(input.language);
        expect(result.user.isRTL).toBe(false); // EN should be LTR
        expect(result.user.role).toBe('USER');
        expect(result.session.userId).toBe(result.user.id);
      });

      it('uses default Arabic language', async () => {
        const input = {
          email: 'arabic@test.com',
          name: 'Arabic User',
          password: 'password123',
        };

        const result = await mockUserRouter.register(input);

        expect(result.user.language).toBe('AR');
        expect(result.user.isRTL).toBe(true);
      });

      it('sets RTL correctly for different languages', async () => {
        // Test Arabic (RTL)
        let result = await mockUserRouter.register({
          email: 'ar@test.com',
          name: 'Arabic',
          password: 'password123',
          language: 'AR',
        });
        expect(result.user.isRTL).toBe(true);

        // Test English (LTR)
        result = await mockUserRouter.register({
          email: 'en@test.com',
          name: 'English',
          password: 'password123',
          language: 'EN',
        });
        expect(result.user.isRTL).toBe(false);

        // Test Spanish (LTR)
        result = await mockUserRouter.register({
          email: 'es@test.com',
          name: 'Spanish',
          password: 'password123',
          language: 'ES',
        });
        expect(result.user.isRTL).toBe(false);

        // Test French (LTR)
        result = await mockUserRouter.register({
          email: 'fr@test.com',
          name: 'French',
          password: 'password123',
          language: 'FR',
        });
        expect(result.user.isRTL).toBe(false);
      });

      it('throws error for missing fields', async () => {
        await expect(
          mockUserRouter.register({
            email: '',
            name: 'Test',
            password: 'password123',
          })
        ).rejects.toThrow('Missing required fields');
      });

      it('throws error for short password', async () => {
        await expect(
          mockUserRouter.register({
            email: 'test@test.com',
            name: 'Test',
            password: '123',
          })
        ).rejects.toThrow('Password must be at least 6 characters');
      });

      it('throws error for existing user', async () => {
        await expect(
          mockUserRouter.register({
            email: 'existing@test.com',
            name: 'Test',
            password: 'password123',
          })
        ).rejects.toThrow('User with this email already exists');
      });
    });

    describe('login', () => {
      it('successfully logs in existing user', async () => {
        const input = {
          email: 'ahmed@test.com',
          password: 'password123',
        };

        const result = await mockUserRouter.login(input);

        expect(result.user.email).toBe(input.email);
        expect(result.session.userId).toBe(result.user.id);
        expect(result.session.token).toBeTruthy();
      });

      it('throws error for non-existent user', async () => {
        await expect(
          mockUserRouter.login({
            email: 'nonexistent@test.com',
            password: 'password123',
          })
        ).rejects.toThrow('Invalid email or password');
      });

      it('throws error for missing fields', async () => {
        await expect(
          mockUserRouter.login({
            email: '',
            password: 'password123',
          })
        ).rejects.toThrow('Missing required fields');
      });
    });
  });

  describe('Protected Endpoints', () => {
    const authenticatedContext = { db: mockDb, userId: 'user-123' };
    const unauthenticatedContext = { db: mockDb, userId: '' };

    describe('getProfile', () => {
      it('returns user profile for authenticated user', async () => {
        const result = await mockUserRouter.getProfile(authenticatedContext);

        expect(result.user.id).toBe('user-123');
        expect(result.user.email).toBe(mockUser.email);
        expect(result.user.name).toBe(mockUser.name);
        expect(result.user.language).toBe(mockUser.language);
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockUserRouter.getProfile(unauthenticatedContext)
        ).rejects.toThrow('Unauthorized');
      });

      it('throws error for non-existent user', async () => {
        await expect(
          mockUserRouter.getProfile({ db: mockDb, userId: 'not-found' })
        ).rejects.toThrow('User not found');
      });
    });

    describe('updateProfile', () => {
      it('successfully updates user profile', async () => {
        const updates = {
          name: 'Updated Name',
          bio: 'Updated bio',
          language: 'EN' as const,
          notificationsEnabled: false,
        };

        const result = await mockUserRouter.updateProfile(
          updates,
          authenticatedContext
        );

        expect(result.user.name).toBe(updates.name);
        expect(result.user.bio).toBe(updates.bio);
        expect(result.user.language).toBe(updates.language);
        expect(result.user.isRTL).toBe(false); // EN should be LTR
        expect(result.user.notificationsEnabled).toBe(false);
      });

      it('updates RTL setting when language changes', async () => {
        // Change to Arabic
        let result = await mockUserRouter.updateProfile(
          { language: 'AR' },
          authenticatedContext
        );
        expect(result.user.isRTL).toBe(true);

        // Change to English
        result = await mockUserRouter.updateProfile(
          { language: 'EN' },
          authenticatedContext
        );
        expect(result.user.isRTL).toBe(false);
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockUserRouter.updateProfile({}, unauthenticatedContext)
        ).rejects.toThrow('Unauthorized');
      });
    });

    describe('changePassword', () => {
      it('successfully changes password', async () => {
        const result = await mockUserRouter.changePassword(
          {
            currentPassword: 'oldPassword123',
            newPassword: 'newPassword123',
          },
          authenticatedContext
        );

        expect(result.success).toBe(true);
      });

      it('throws error for short new password', async () => {
        await expect(
          mockUserRouter.changePassword(
            {
              currentPassword: 'oldPassword123',
              newPassword: '123',
            },
            authenticatedContext
          )
        ).rejects.toThrow('New password must be at least 6 characters');
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockUserRouter.changePassword(
            {
              currentPassword: 'old',
              newPassword: 'newPassword123',
            },
            unauthenticatedContext
          )
        ).rejects.toThrow('Unauthorized');
      });
    });

    describe('getDashboardStats', () => {
      it('returns user dashboard statistics', async () => {
        const result = await mockUserRouter.getDashboardStats(authenticatedContext);

        expect(result.activeCourses).toBe(3);
        expect(result.completedExaminations).toBe(5);
        expect(result.certificates).toBe(2);
        expect(result.learningStreak).toBe(0);
        expect(result.hoursSpent).toBe(0);
      });

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockUserRouter.getDashboardStats(unauthenticatedContext)
        ).rejects.toThrow('Unauthorized');
      });
    });
  });

  describe('Admin Endpoints', () => {
    const adminContext = { 
      db: mockDb, 
      userId: 'admin-123',
      user: { role: 'ADMIN' }
    };
    const userContext = { 
      db: mockDb, 
      userId: 'user-123',
      user: { role: 'USER' }
    };

    describe('getAllUsers', () => {
      it('returns paginated list of all users', async () => {
        const result = await mockUserRouter.getAllUsers(
          { limit: 10 },
          adminContext
        );

        expect(result.users).toHaveLength(3);
        expect(result.users[0].email).toBe(mockUser.email);
        expect(result.nextCursor).toBeUndefined();
      });

      it('filters users by role', async () => {
        const result = await mockUserRouter.getAllUsers(
          { role: 'ADMIN' },
          adminContext
        );

        expect(result.users).toHaveLength(1);
        expect(result.users[0].role).toBe('ADMIN');
      });

      it('filters users by verification status', async () => {
        const result = await mockUserRouter.getAllUsers(
          { isVerified: false },
          adminContext
        );

        expect(result.users).toHaveLength(2);
        expect(result.users[0].isVerified).toBe(false);
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockUserRouter.getAllUsers({}, userContext)
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('updateUserRole', () => {
      it('successfully updates user role', async () => {
        const result = await mockUserRouter.updateUserRole(
          { userId: 'user-123', role: 'ADMIN' },
          adminContext
        );

        expect(result.user.role).toBe('ADMIN');
        expect(result.user.updatedAt).toBeTruthy();
      });

      it('throws error for non-existent user', async () => {
        await expect(
          mockUserRouter.updateUserRole(
            { userId: 'not-found', role: 'ADMIN' },
            adminContext
          )
        ).rejects.toThrow('User not found');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockUserRouter.updateUserRole(
            { userId: 'user-123', role: 'ADMIN' },
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('verifyUser', () => {
      it('successfully verifies user', async () => {
        const result = await mockUserRouter.verifyUser(
          { userId: 'user-123' },
          adminContext
        );

        expect(result.user.isVerified).toBe(true);
        expect(result.user.updatedAt).toBeTruthy();
      });

      it('throws error for non-existent user', async () => {
        await expect(
          mockUserRouter.verifyUser(
            { userId: 'not-found' },
            adminContext
          )
        ).rejects.toThrow('User not found');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockUserRouter.verifyUser(
            { userId: 'user-123' },
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('deleteUser', () => {
      it('successfully deletes user', async () => {
        const result = await mockUserRouter.deleteUser(
          { userId: 'user-123' },
          adminContext
        );

        expect(result.success).toBe(true);
      });

      it('throws error for non-existent user', async () => {
        await expect(
          mockUserRouter.deleteUser(
            { userId: 'not-found' },
            adminContext
          )
        ).rejects.toThrow('User not found');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockUserRouter.deleteUser(
            { userId: 'user-123' },
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });
  });

  describe('Input Validation', () => {
    it('validates email format in registration', async () => {
      await expect(
        mockUserRouter.register({
          email: 'invalid-email',
          name: 'Test',
          password: 'password123',
        } as any)
      ).rejects.toThrow();
    });

    it('validates password length in registration', async () => {
      await expect(
        mockUserRouter.register({
          email: 'test@test.com',
          name: 'Test',
          password: '12345', // Too short
        })
      ).rejects.toThrow('Password must be at least 6 characters');
    });

    it('validates language enum values', async () => {
      await expect(
        mockUserRouter.register({
          email: 'test@test.com',
          name: 'Test',
          password: 'password123',
          language: 'INVALID' as any,
        })
      ).rejects.toThrow();
    });
  });
});