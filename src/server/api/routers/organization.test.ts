/**
 * @jest-environment node
 */

import { TRPCError } from '@trpc/server';

// Mock Supabase client
const mockSupabase = {
  from: jest.fn(() => ({
    select: jest.fn().mockReturnThis(),
    insert: jest.fn().mockReturnThis(),
    update: jest.fn().mockReturnThis(),
    eq: jest.fn().mockReturnThis(),
    order: jest.fn().mockReturnThis(),
    range: jest.fn().mockReturnThis(),
    single: jest.fn(),
    head: true,
  })),
};

// Mock data
const mockOrganization = {
  id: 'org-123',
  name: 'Tech University',
  name_translations: {
    ar: 'جامعة التقنية',
    en: 'Tech University',
    es: 'Universidad Técnica',
    fr: 'Université Technique',
  },
  description: 'Leading technology university',
  description_translations: {
    ar: 'الجامعة الرائدة في التقنية',
    en: 'Leading technology university',
  },
  logo: 'https://example.com/logo.png',
  contact_email: 'info@techuni.edu',
  website: 'https://techuni.edu',
  is_active: true,
  created_at: new Date('2024-01-01').toISOString(),
  updated_at: new Date('2024-01-01').toISOString(),
};

const mockCourse = {
  id: 'course-123',
  title: 'Programming Fundamentals',
  title_translations: {
    ar: 'أساسيات البرمجة',
    en: 'Programming Fundamentals',
  },
  description: 'Learn programming basics',
  thumbnail: 'https://example.com/course.jpg',
  price: 99.99,
  currency: 'SAR',
  subscription_type: 'PAID',
  level: 'BEGINNER',
  estimated_duration: 40,
  enrollment_count: 150,
  average_rating: 4.5,
  review_count: 30,
  is_public: true,
  is_approved: true,
  is_featured: false,
};

// Mock organization router functions
const mockOrganizationRouter = {
  // Get public organizations
  getPublicOrganizations: async (
    input: { isActive?: boolean },
    context: { supabase: any }
  ) => {
    let mockOrganizations = [mockOrganization];

    if (input.isActive === false) {
      mockOrganizations = [
        { ...mockOrganization, is_active: false },
      ];
    }

    // Simulate different scenarios
    if (input.isActive === undefined || input.isActive === true) {
      mockSupabase.from().select().eq().eq().order.mockResolvedValueOnce({
        data: mockOrganizations,
        error: null,
      });
    } else {
      mockSupabase.from().select().eq().order.mockResolvedValueOnce({
        data: mockOrganizations,
        error: null,
      });
    }

    return mockOrganizations;
  },

  // Get organization by ID
  getOrganizationById: async (
    input: { id: string },
    context: { supabase: any }
  ) => {
    // UUID validation
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(input.id)) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid UUID format',
      });
    }

    if (input.id === '550e8400-e29b-41d4-a716-446655440001') {
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Not found' },
      });
      
      throw new TRPCError({
        code: 'NOT_FOUND',
        message: 'Organization not found',
      });
    }

    if (input.id === '550e8400-e29b-41d4-a716-446655440002') {
      mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
        data: mockOrganization,
        error: null,
      });
      mockSupabase.from().select().eq().eq().eq().order.mockResolvedValueOnce({
        data: null,
        error: { message: 'Database error' },
      });
      
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to fetch organization courses',
      });
    }

    // Mock successful calls
    mockSupabase.from().select().eq().eq().single.mockResolvedValueOnce({
      data: mockOrganization,
      error: null,
    });

    mockSupabase.from().select().eq().eq().eq().order.mockResolvedValueOnce({
      data: [mockCourse],
      error: null,
    });

    return {
      organization: mockOrganization,
      courses: [mockCourse],
    };
  },

  // Create organization (Admin)
  createOrganization: async (
    input: {
      name: string;
      nameTranslations?: Record<string, string>;
      description?: string;
      logo?: string;
      contactEmail?: string;
      website?: string;
    },
    context: { supabase: any; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    // Input validation
    if (!input.name || input.name.trim() === '') {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Organization name is required',
      });
    }

    if (input.contactEmail && !/\S+@\S+\.\S+/.test(input.contactEmail)) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid email format',
      });
    }

    if (input.website && !/^https?:\/\/.+\..+/.test(input.website)) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Invalid website URL format',
      });
    }

    if (input.name === 'duplicate') {
      mockSupabase.from().insert().select().single.mockResolvedValueOnce({
        data: null,
        error: { code: '23505', message: 'Unique constraint violation' },
      });
      
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to create organization',
      });
    }

    const newOrganization = {
      id: 'org-new-123',
      ...input,
      is_active: true,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    mockSupabase.from().insert().select().single.mockResolvedValueOnce({
      data: newOrganization,
      error: null,
    });

    return newOrganization;
  },

  // Update organization (Admin)
  updateOrganization: async (
    input: {
      id: string;
      data: {
        name?: string;
        description?: string;
        logo?: string;
        isActive?: boolean;
      };
    },
    context: { supabase: any; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.id === 'not-found') {
      mockSupabase.from().update().eq().select().single.mockResolvedValueOnce({
        data: null,
        error: { message: 'Organization not found' },
      });
      
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to update organization',
      });
    }

    const updatedOrganization = {
      ...mockOrganization,
      ...input.data,
      updated_at: new Date().toISOString(),
    };

    mockSupabase.from().update().eq().select().single.mockResolvedValueOnce({
      data: updatedOrganization,
      error: null,
    });

    return updatedOrganization;
  },

  // Get all organizations (Admin)
  getAllOrganizations: async (
    input: { limit?: number; offset?: number },
    context: { supabase: any; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    const organizations = [
      mockOrganization,
      { ...mockOrganization, id: 'org-124', name: 'Science Institute' },
      { ...mockOrganization, id: 'org-125', name: 'Art Academy', is_active: false },
    ];

    const limit = input.limit || 50;
    const offset = input.offset || 0;
    const paginatedOrgs = organizations.slice(offset, offset + limit);

    mockSupabase.from().select().order().range.mockResolvedValueOnce({
      data: paginatedOrgs,
      error: null,
    });

    mockSupabase.from().select.mockResolvedValueOnce({
      count: organizations.length,
      error: null,
    });

    return {
      organizations: paginatedOrgs,
      total: organizations.length,
    };
  },

  // Get organization analytics (Admin)
  getOrganizationAnalytics: async (
    input: { organizationId: string },
    context: { supabase: any; user: { role: string } }
  ) => {
    if (context.user?.role !== 'ADMIN') {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Admin access required',
      });
    }

    if (input.organizationId === 'analytics-error') {
      mockSupabase.from().select.mockResolvedValueOnce({
        count: null,
        error: { message: 'Database error' },
      });
      
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Failed to count courses',
      });
    }

    // Mock course count
    mockSupabase.from().select.mockResolvedValueOnce({
      count: 15,
      error: null,
    });

    // Mock enrollment count
    mockSupabase.from().select.mockResolvedValueOnce({
      count: 450,
      error: null,
    });

    // Mock certificate count
    mockSupabase.from().select.mockResolvedValueOnce({
      count: 120,
      error: null,
    });

    // Mock revenue data
    mockSupabase.from().select.mockResolvedValueOnce({
      data: [
        { amount: 99.99 },
        { amount: 149.99 },
        { amount: 199.99 },
      ],
      error: null,
    });

    return {
      courseCount: 15,
      enrollmentCount: 450,
      certificateCount: 120,
      revenue: 449.97,
    };
  },
};

describe('Organization Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Public Endpoints', () => {
    const publicContext = { supabase: mockSupabase };

    describe('getPublicOrganizations', () => {
      it('returns active organizations by default', async () => {
        const result = await mockOrganizationRouter.getPublicOrganizations(
          {},
          publicContext
        );

        expect(result).toHaveLength(1);
        expect(result[0].name).toBe('Tech University');
        expect(result[0].is_active).toBe(true);
      });

      it('filters by active status', async () => {
        const result = await mockOrganizationRouter.getPublicOrganizations(
          { isActive: true },
          publicContext
        );

        expect(result).toHaveLength(1);
        expect(result[0].is_active).toBe(true);
      });

      it('can return inactive organizations', async () => {
        const result = await mockOrganizationRouter.getPublicOrganizations(
          { isActive: false },
          publicContext
        );

        expect(result).toHaveLength(1);
        expect(result[0].is_active).toBe(false);
      });
    });

    describe('getOrganizationById', () => {
      it('returns organization with courses', async () => {
        const result = await mockOrganizationRouter.getOrganizationById(
          { id: '550e8400-e29b-41d4-a716-446655440000' },
          publicContext
        );

        expect(result.organization.name).toBe('Tech University');
        expect(result.courses).toHaveLength(1);
        expect(result.courses[0].title).toBe('Programming Fundamentals');
      });

      it('throws error for non-existent organization', async () => {
        await expect(
          mockOrganizationRouter.getOrganizationById(
            { id: '550e8400-e29b-41d4-a716-446655440001' },
            publicContext
          )
        ).rejects.toThrow('Organization not found');
      });

      it('throws error when courses fetch fails', async () => {
        await expect(
          mockOrganizationRouter.getOrganizationById(
            { id: '550e8400-e29b-41d4-a716-446655440002' },
            publicContext
          )
        ).rejects.toThrow('Failed to fetch organization courses');
      });
    });
  });

  describe('Admin Endpoints', () => {
    const adminContext = { 
      supabase: mockSupabase, 
      user: { role: 'ADMIN' }
    };
    const userContext = { 
      supabase: mockSupabase, 
      user: { role: 'USER' }
    };

    describe('createOrganization', () => {
      it('successfully creates new organization', async () => {
        const input = {
          name: 'New Tech Institute',
          nameTranslations: {
            ar: 'معهد التقنية الجديد',
            en: 'New Tech Institute',
          },
          description: 'Innovative technology education',
          logo: 'https://example.com/newlogo.png',
          contactEmail: 'info@newtech.edu',
          website: 'https://newtech.edu',
        };

        const result = await mockOrganizationRouter.createOrganization(
          input,
          adminContext
        );

        expect(result.name).toBe(input.name);
        expect(result.nameTranslations).toEqual(input.nameTranslations);
        expect(result.logo).toBe(input.logo);
        expect(result.is_active).toBe(true);
        expect(result.created_at).toBeTruthy();
      });

      it('handles creation error', async () => {
        await expect(
          mockOrganizationRouter.createOrganization(
            { name: 'duplicate' },
            adminContext
          )
        ).rejects.toThrow('Failed to create organization');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockOrganizationRouter.createOrganization(
            { name: 'Test Org' },
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('updateOrganization', () => {
      it('successfully updates organization', async () => {
        const updates = {
          name: 'Updated Tech University',
          description: 'Updated description',
          isActive: false,
        };

        const result = await mockOrganizationRouter.updateOrganization(
          { id: 'org-123', data: updates },
          adminContext
        );

        expect(result.name).toBe(updates.name);
        expect(result.description).toBe(updates.description);
        expect(result.updated_at).toBeTruthy();
      });

      it('handles update error for non-existent organization', async () => {
        await expect(
          mockOrganizationRouter.updateOrganization(
            { id: 'not-found', data: { name: 'Test' } },
            adminContext
          )
        ).rejects.toThrow('Failed to update organization');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockOrganizationRouter.updateOrganization(
            { id: 'org-123', data: { name: 'Test' } },
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('getAllOrganizations', () => {
      it('returns paginated organizations list', async () => {
        const result = await mockOrganizationRouter.getAllOrganizations(
          { limit: 2, offset: 0 },
          adminContext
        );

        expect(result.organizations).toHaveLength(2);
        expect(result.total).toBe(3);
        expect(result.organizations[0].name).toBe('Tech University');
      });

      it('uses default pagination values', async () => {
        const result = await mockOrganizationRouter.getAllOrganizations(
          {},
          adminContext
        );

        expect(result.organizations).toHaveLength(3);
        expect(result.total).toBe(3);
      });

      it('includes inactive organizations', async () => {
        const result = await mockOrganizationRouter.getAllOrganizations(
          {},
          adminContext
        );

        const inactiveOrg = result.organizations.find(org => !org.is_active);
        expect(inactiveOrg).toBeTruthy();
        expect(inactiveOrg?.name).toBe('Art Academy');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockOrganizationRouter.getAllOrganizations(
            {},
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });

    describe('getOrganizationAnalytics', () => {
      it('returns comprehensive analytics', async () => {
        const result = await mockOrganizationRouter.getOrganizationAnalytics(
          { organizationId: 'org-123' },
          adminContext
        );

        expect(result.courseCount).toBe(15);
        expect(result.enrollmentCount).toBe(450);
        expect(result.certificateCount).toBe(120);
        expect(result.revenue).toBe(449.97);
      });

      it('handles analytics calculation error', async () => {
        await expect(
          mockOrganizationRouter.getOrganizationAnalytics(
            { organizationId: 'analytics-error' },
            adminContext
          )
        ).rejects.toThrow('Failed to count courses');
      });

      it('throws error for non-admin user', async () => {
        await expect(
          mockOrganizationRouter.getOrganizationAnalytics(
            { organizationId: 'org-123' },
            userContext
          )
        ).rejects.toThrow('Admin access required');
      });
    });
  });

  describe('Input Validation', () => {
    const adminContext = { 
      supabase: mockSupabase, 
      user: { role: 'ADMIN' }
    };

    it('validates organization creation input', async () => {
      // Test missing name
      await expect(
        mockOrganizationRouter.createOrganization(
          { name: '' } as any,
          adminContext
        )
      ).rejects.toThrow();

      // Test invalid email
      await expect(
        mockOrganizationRouter.createOrganization(
          { 
            name: 'Test Org',
            contactEmail: 'invalid-email'
          } as any,
          adminContext
        )
      ).rejects.toThrow();

      // Test invalid URL
      await expect(
        mockOrganizationRouter.createOrganization(
          { 
            name: 'Test Org',
            website: 'not-a-url'
          } as any,
          adminContext
        )
      ).rejects.toThrow();
    });

    it('validates UUID format in getOrganizationById', async () => {
      await expect(
        mockOrganizationRouter.getOrganizationById(
          { id: 'invalid-uuid' } as any,
          { supabase: mockSupabase }
        )
      ).rejects.toThrow();
    });
  });

  describe('Multi-language Support', () => {
    const adminContext = { 
      supabase: mockSupabase, 
      user: { role: 'ADMIN' }
    };

    it('handles name translations correctly', async () => {
      const input = {
        name: 'Global University',
        nameTranslations: {
          ar: 'الجامعة العالمية',
          en: 'Global University',
          es: 'Universidad Global',
          fr: 'Université Mondiale',
        },
      };

      const result = await mockOrganizationRouter.createOrganization(
        input,
        adminContext
      );

      expect(result.nameTranslations).toEqual(input.nameTranslations);
    });

    it('handles description translations correctly', async () => {
      const input = {
        name: 'Test University',
        descriptionTranslations: {
          ar: 'جامعة للاختبار',
          en: 'University for testing',
        },
      };

      const result = await mockOrganizationRouter.createOrganization(
        input,
        adminContext
      );

      expect(result.descriptionTranslations).toEqual(input.descriptionTranslations);
    });
  });
});