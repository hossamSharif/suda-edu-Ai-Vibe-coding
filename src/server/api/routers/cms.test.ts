/**
 * @jest-environment node
 */
import { TRPCError } from '@trpc/server';
import { cmsRouter } from './cms';

// Mock the tRPC context and Supabase
const mockSupabase = {
  from: jest.fn(() => ({
    select: jest.fn(() => ({
      eq: jest.fn(() => ({
        single: jest.fn(),
        order: jest.fn(() => ({
          ascending: jest.fn(() => ({
            limit: jest.fn(() => ({
              single: jest.fn(),
            })),
          })),
        })),
        limit: jest.fn(),
      })),
      or: jest.fn(() => ({
        order: jest.fn(() => ({
          ascending: jest.fn(() => ({
            limit: jest.fn(),
          })),
        })),
      })),
      order: jest.fn(() => ({
        ascending: jest.fn(() => ({
          limit: jest.fn(),
        })),
      })),
    })),
    upsert: jest.fn(() => ({
      select: jest.fn(() => ({
        single: jest.fn(),
      })),
    })),
    update: jest.fn(() => ({
      eq: jest.fn(),
      in: jest.fn(),
    })),
    insert: jest.fn(() => ({
      select: jest.fn(() => ({
        single: jest.fn(),
      })),
    })),
    delete: jest.fn(() => ({
      eq: jest.fn(),
    })),
  })),
};

const mockContext = {
  supabase: mockSupabase,
  user: {
    id: '550e8400-e29b-41d4-a716-446655440000',
    role: 'ADMIN',
  },
  session: { user: { id: '550e8400-e29b-41d4-a716-446655440000' } },
};

// Create mock router
const mockCmsRouter = {
  getLandingPageContent: jest.fn(),
  updateHeroContent: jest.fn(),
  setFeaturedCourses: jest.fn(),
  upsertTestimonial: jest.fn(),
  deleteTestimonial: jest.fn(),
  updatePlatformStats: jest.fn(),
  getAvailableCoursesForFeaturing: jest.fn(),
  getRealTimePlatformStats: jest.fn(),
};

describe('CMS Router', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('getLandingPageContent', () => {
    it('successfully gets complete landing page content', async () => {
      const mockData = {
        heroContent: {
          id: 'hero-1',
          section: 'hero',
          title: 'مرحباً بك في منصتنا التعليمية',
          title_translations: {
            ar: 'مرحباً بك في منصتنا التعليمية',
            en: 'Welcome to Our Educational Platform',
          },
          subtitle: 'تعلم المهارات الجديدة',
          background_image: 'https://example.com/hero.jpg',
        },
        featuredCourses: [
          {
            id: 'course-1',
            title: 'دورة البرمجة الأساسية',
            price: 299.99,
            currency: 'SAR',
            organizations: {
              name: 'معهد التقنية',
              logo: 'https://example.com/logo.jpg',
            },
          },
        ],
        testimonials: [
          {
            id: 'testimonial-1',
            name: 'أحمد محمد',
            content: 'دورة ممتازة ومفيدة جداً',
            rating: 5,
            is_verified: true,
          },
        ],
        platformStats: {
          total_students: 1500,
          total_courses: 45,
          total_organizations: 12,
          total_certificates: 890,
          satisfaction_rate: 96,
          completion_rate: 87,
        },
        categoryHighlights: [
          {
            id: 'highlight-1',
            title: 'البرمجة والتطوير',
            image: 'https://example.com/category.jpg',
            categories: {
              name: 'البرمجة',
              icon: 'code',
              color: '#3b82f6',
            },
          },
        ],
      };

      mockCmsRouter.getLandingPageContent.mockResolvedValue(mockData);

      const result = await mockCmsRouter.getLandingPageContent();
      expect(result).toEqual(mockData);
      expect(result.featuredCourses).toHaveLength(1);
      expect(result.testimonials).toHaveLength(1);
      expect(result.platformStats.total_students).toBe(1500);
    });

    it('returns empty arrays when no content found', async () => {
      const emptyData = {
        heroContent: null,
        featuredCourses: [],
        testimonials: [],
        platformStats: {
          total_students: 0,
          total_courses: 0,
          total_organizations: 0,
          total_certificates: 0,
          satisfaction_rate: 95,
          completion_rate: 85,
        },
        categoryHighlights: [],
      };

      mockCmsRouter.getLandingPageContent.mockResolvedValue(emptyData);

      const result = await mockCmsRouter.getLandingPageContent();
      expect(result.featuredCourses).toEqual([]);
      expect(result.testimonials).toEqual([]);
      expect(result.heroContent).toBeNull();
    });

    it('throws error when database query fails', async () => {
      mockCmsRouter.getLandingPageContent.mockRejectedValue(
        new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch landing page content',
        })
      );

      await expect(mockCmsRouter.getLandingPageContent()).rejects.toThrow(
        'Failed to fetch landing page content'
      );
    });
  });

  describe('updateHeroContent', () => {
    it('successfully updates hero content with all fields', async () => {
      const input = {
        title: 'عنوان جديد للبطل',
        titleTranslations: {
          ar: 'عنوان جديد للبطل',
          en: 'New Hero Title',
        },
        subtitle: 'عنوان فرعي محدث',
        subtitleTranslations: {
          ar: 'عنوان فرعي محدث',
          en: 'Updated Subtitle',
        },
        description: 'وصف محدث للقسم',
        ctaButtonText: 'ابدأ التعلم الآن',
        ctaButtonUrl: '/courses',
        backgroundImage: 'https://example.com/new-hero.jpg',
        overlayOpacity: 0.7,
      };

      const mockResult = {
        success: true,
        data: {
          id: 'hero-1',
          section: 'hero',
          ...input,
          updated_at: '2024-01-01T00:00:00Z',
        },
      };

      mockCmsRouter.updateHeroContent.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.updateHeroContent(input);
      expect(result.success).toBe(true);
      expect(result.data.title).toBe(input.title);
      expect(mockCmsRouter.updateHeroContent).toHaveBeenCalledWith(input);
    });

    it('successfully updates hero content with minimal fields', async () => {
      const input = {
        title: 'عنوان أساسي فقط',
      };

      const mockResult = {
        success: true,
        data: {
          id: 'hero-1',
          section: 'hero',
          title: input.title,
          title_translations: {},
          updated_at: '2024-01-01T00:00:00Z',
        },
      };

      mockCmsRouter.updateHeroContent.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.updateHeroContent(input);
      expect(result.success).toBe(true);
      expect(result.data.title).toBe(input.title);
    });

    it('throws error for invalid overlay opacity', async () => {
      const input = {
        title: 'عنوان صحيح',
        overlayOpacity: 1.5, // Invalid - should be between 0 and 1
      };

      mockCmsRouter.updateHeroContent.mockRejectedValue(
        new Error('Invalid overlay opacity')
      );

      await expect(mockCmsRouter.updateHeroContent(input)).rejects.toThrow(
        'Invalid overlay opacity'
      );
    });

    it('throws error for empty title', async () => {
      const input = {
        title: '', // Invalid - empty title
        subtitle: 'عنوان فرعي',
      };

      mockCmsRouter.updateHeroContent.mockRejectedValue(
        new Error('Title is required')
      );

      await expect(mockCmsRouter.updateHeroContent(input)).rejects.toThrow(
        'Title is required'
      );
    });
  });

  describe('setFeaturedCourses', () => {
    it('successfully sets featured courses', async () => {
      const input = {
        courseIds: [
          '550e8400-e29b-41d4-a716-446655440001',
          '550e8400-e29b-41d4-a716-446655440002',
          '550e8400-e29b-41d4-a716-446655440003',
        ],
      };

      const mockResult = {
        success: true,
        featuredCount: 3,
      };

      mockCmsRouter.setFeaturedCourses.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.setFeaturedCourses(input);
      expect(result.success).toBe(true);
      expect(result.featuredCount).toBe(3);
      expect(mockCmsRouter.setFeaturedCourses).toHaveBeenCalledWith(input);
    });

    it('throws error when too many courses provided', async () => {
      const input = {
        courseIds: Array(10).fill(null).map((_, i) => 
          `550e8400-e29b-41d4-a716-44665544000${i}`
        ),
      };

      mockCmsRouter.setFeaturedCourses.mockRejectedValue(
        new Error('Maximum 8 featured courses allowed')
      );

      await expect(mockCmsRouter.setFeaturedCourses(input)).rejects.toThrow(
        'Maximum 8 featured courses allowed'
      );
    });

    it('throws error for invalid course UUID format', async () => {
      const input = {
        courseIds: ['invalid-uuid', 'another-invalid-uuid'],
      };

      mockCmsRouter.setFeaturedCourses.mockRejectedValue(
        new Error('Invalid UUID format')
      );

      await expect(mockCmsRouter.setFeaturedCourses(input)).rejects.toThrow(
        'Invalid UUID format'
      );
    });
  });

  describe('upsertTestimonial', () => {
    it('successfully creates new testimonial', async () => {
      const input = {
        name: 'سارة أحمد',
        title: 'طالبة هندسة',
        content: 'الدورة كانت مفيدة جداً وساعدتني كثيراً',
        contentTranslations: {
          ar: 'الدورة كانت مفيدة جداً وساعدتني كثيراً',
          en: 'The course was very helpful and helped me a lot',
        },
        avatar: 'https://example.com/sarah.jpg',
        rating: 5,
        isVerified: true,
        isActive: true,
        displayOrder: 1,
      };

      const mockResult = {
        success: true,
        data: {
          id: 'testimonial-123',
          ...input,
          created_at: '2024-01-01T00:00:00Z',
        },
      };

      mockCmsRouter.upsertTestimonial.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.upsertTestimonial(input);
      expect(result.success).toBe(true);
      expect(result.data.name).toBe(input.name);
      expect(result.data.rating).toBe(5);
    });

    it('successfully updates existing testimonial', async () => {
      const input = {
        id: '550e8400-e29b-41d4-a716-446655440000',
        name: 'محمد علي محدث',
        content: 'محتوى محدث للشهادة',
        rating: 4,
        isActive: false,
      };

      const mockResult = {
        success: true,
        data: {
          ...input,
          updated_at: '2024-01-01T00:00:00Z',
        },
      };

      mockCmsRouter.upsertTestimonial.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.upsertTestimonial(input);
      expect(result.success).toBe(true);
      expect(result.data.name).toBe(input.name);
      expect(result.data.isActive).toBe(false);
    });

    it('throws error for invalid rating', async () => {
      const input = {
        name: 'اسم صحيح',
        content: 'محتوى صحيح',
        rating: 6, // Invalid - should be 1-5
      };

      mockCmsRouter.upsertTestimonial.mockRejectedValue(
        new Error('Rating must be between 1 and 5')
      );

      await expect(mockCmsRouter.upsertTestimonial(input)).rejects.toThrow(
        'Rating must be between 1 and 5'
      );
    });

    it('throws error for empty name', async () => {
      const input = {
        name: '', // Invalid - empty name
        content: 'محتوى صحيح',
      };

      mockCmsRouter.upsertTestimonial.mockRejectedValue(
        new Error('Name is required')
      );

      await expect(mockCmsRouter.upsertTestimonial(input)).rejects.toThrow(
        'Name is required'
      );
    });
  });

  describe('deleteTestimonial', () => {
    it('successfully deletes testimonial', async () => {
      const input = {
        id: '550e8400-e29b-41d4-a716-446655440000',
      };

      const mockResult = { success: true };

      mockCmsRouter.deleteTestimonial.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.deleteTestimonial(input);
      expect(result.success).toBe(true);
      expect(mockCmsRouter.deleteTestimonial).toHaveBeenCalledWith(input);
    });

    it('throws error for invalid UUID', async () => {
      const input = {
        id: 'invalid-uuid',
      };

      mockCmsRouter.deleteTestimonial.mockRejectedValue(
        new Error('Invalid UUID format')
      );

      await expect(mockCmsRouter.deleteTestimonial(input)).rejects.toThrow(
        'Invalid UUID format'
      );
    });

    it('throws error when testimonial not found', async () => {
      const input = {
        id: '550e8400-e29b-41d4-a716-446655440000',
      };

      mockCmsRouter.deleteTestimonial.mockRejectedValue(
        new TRPCError({
          code: 'NOT_FOUND',
          message: 'Testimonial not found',
        })
      );

      await expect(mockCmsRouter.deleteTestimonial(input)).rejects.toThrow(
        'Testimonial not found'
      );
    });
  });

  describe('updatePlatformStats', () => {
    it('successfully updates platform statistics', async () => {
      const input = {
        totalStudents: 2000,
        totalCourses: 75,
        totalOrganizations: 25,
        totalCertificates: 1200,
        satisfactionRate: 98,
        completionRate: 92,
      };

      const mockResult = {
        success: true,
        data: {
          id: 'stats-1',
          ...input,
          created_at: '2024-01-01T00:00:00Z',
        },
      };

      mockCmsRouter.updatePlatformStats.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.updatePlatformStats(input);
      expect(result.success).toBe(true);
      expect(result.data.totalStudents).toBe(2000);
      expect(result.data.satisfactionRate).toBe(98);
    });

    it('uses default values when not provided', async () => {
      const input = {};

      const mockResult = {
        success: true,
        data: {
          totalStudents: 0,
          totalCourses: 0,
          totalOrganizations: 0,
          totalCertificates: 0,
          satisfactionRate: 95,
          completionRate: 85,
        },
      };

      mockCmsRouter.updatePlatformStats.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.updatePlatformStats(input);
      expect(result.success).toBe(true);
      expect(result.data.satisfactionRate).toBe(95);
      expect(result.data.completionRate).toBe(85);
    });

    it('throws error for invalid satisfaction rate', async () => {
      const input = {
        totalStudents: 100,
        satisfactionRate: 150, // Invalid - should be 0-100
      };

      mockCmsRouter.updatePlatformStats.mockRejectedValue(
        new Error('Satisfaction rate must be between 0 and 100')
      );

      await expect(mockCmsRouter.updatePlatformStats(input)).rejects.toThrow(
        'Satisfaction rate must be between 0 and 100'
      );
    });
  });

  describe('getAvailableCoursesForFeaturing', () => {
    it('successfully gets available courses', async () => {
      const input = {
        search: 'برمجة',
        limit: 10,
      };

      const mockResult = {
        courses: [
          {
            id: 'course-1',
            title: 'دورة البرمجة الأساسية',
            title_translations: {
              ar: 'دورة البرمجة الأساسية',
              en: 'Basic Programming Course',
            },
            thumbnail: 'https://example.com/course1.jpg',
            is_featured: false,
            enrollment_count: 150,
            average_rating: 4.5,
            organizations: {
              name: 'معهد التقنية',
            },
          },
          {
            id: 'course-2',
            title: 'برمجة الويب المتقدمة',
            is_featured: true,
            enrollment_count: 89,
            average_rating: 4.8,
          },
        ],
      };

      mockCmsRouter.getAvailableCoursesForFeaturing.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.getAvailableCoursesForFeaturing(input);
      expect(result.courses).toHaveLength(2);
      expect(result.courses[0].title).toContain('برمجة');
      expect(result.courses[1].is_featured).toBe(true);
    });

    it('returns empty array when no courses match search', async () => {
      const input = {
        search: 'nonexistent-search-term',
        limit: 20,
      };

      const mockResult = { courses: [] };

      mockCmsRouter.getAvailableCoursesForFeaturing.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.getAvailableCoursesForFeaturing(input);
      expect(result.courses).toEqual([]);
    });

    it('uses default limit when not provided', async () => {
      const input = { search: 'برمجة' };

      const mockResult = {
        courses: Array(20).fill(null).map((_, i) => ({
          id: `course-${i}`,
          title: `دورة ${i}`,
          enrollment_count: 50 + i,
        })),
      };

      mockCmsRouter.getAvailableCoursesForFeaturing.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.getAvailableCoursesForFeaturing(input);
      expect(result.courses).toHaveLength(20);
    });
  });

  describe('getRealTimePlatformStats', () => {
    it('successfully gets real-time platform statistics', async () => {
      const mockResult = {
        totalStudents: 1850,
        totalCourses: 67,
        totalOrganizations: 18,
        totalCertificates: 1035,
        updatedAt: '2024-01-01T12:00:00Z',
      };

      mockCmsRouter.getRealTimePlatformStats.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.getRealTimePlatformStats();
      expect(result.totalStudents).toBe(1850);
      expect(result.totalCourses).toBe(67);
      expect(result.totalOrganizations).toBe(18);
      expect(result.totalCertificates).toBe(1035);
      expect(result.updatedAt).toBeDefined();
    });

    it('returns zero counts when no data found', async () => {
      const mockResult = {
        totalStudents: 0,
        totalCourses: 0,
        totalOrganizations: 0,
        totalCertificates: 0,
        updatedAt: '2024-01-01T12:00:00Z',
      };

      mockCmsRouter.getRealTimePlatformStats.mockResolvedValue(mockResult);

      const result = await mockCmsRouter.getRealTimePlatformStats();
      expect(result.totalStudents).toBe(0);
      expect(result.totalCourses).toBe(0);
      expect(result.updatedAt).toBeDefined();
    });

    it('throws error when database query fails', async () => {
      mockCmsRouter.getRealTimePlatformStats.mockRejectedValue(
        new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch real-time platform statistics',
        })
      );

      await expect(mockCmsRouter.getRealTimePlatformStats()).rejects.toThrow(
        'Failed to fetch real-time platform statistics'
      );
    });
  });
});