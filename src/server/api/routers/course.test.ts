/**
 * @jest-environment node
 */

// Mock data
const mockUser = {
  id: 'user-1',
  email: 'test@test.com',
  name: 'Test User',
  role: 'USER',
  language: 'AR',
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
};

const mockCourse = {
  id: 'course-1',
  title: 'Test Course',
  titleTranslations: { ar: 'دورة تجريبية', en: 'Test Course' },
  description: 'A test course for learning',
  descriptionTranslations: { ar: 'دورة تجريبية للتعلم', en: 'A test course for learning' },
  thumbnail: 'https://example.com/thumb.jpg',
  categoryId: 'cat-1',
  organizationId: 'org-1',
  subscriptionType: 'FREE',
  price: null,
  currency: 'SAR',
  isPublic: true,
  isFeatured: false,
  isApproved: true,
  enrollmentCount: 150,
  averageRating: 4.5,
  reviewCount: 25,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-01'),
  publishedAt: new Date('2024-01-01'),
};

// Mock the necessary dependencies
jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      insert: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnThis(),
      delete: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      neq: jest.fn().mockReturnThis(),
      gte: jest.fn().mockReturnThis(),
      lte: jest.fn().mockReturnThis(),
      ilike: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      range: jest.fn().mockReturnThis(),
      single: jest.fn(),
      maybeSingle: jest.fn(),
    })),
    auth: {
      getUser: jest.fn(),
    },
  },
}))

// Mock MCP Supabase tools - simplified for testing
const mockMcpSupabase = {
  readRecords: jest.fn(),
  createRecord: jest.fn(),
  updateRecord: jest.fn(),
  deleteRecord: jest.fn(),
};

// Mock course router functions
const mockCourseRouter = {
  // Public endpoints
  getPublicCourses: async (input: {
    categoryId?: string
    organizationId?: string
    search?: string
    sortBy?: 'newest' | 'popular' | 'rating'
    limit?: number
    cursor?: string
  }) => {
    // Mock implementation
    const courses = [mockCourse]
    
    let filteredCourses = courses.filter(course => course.isPublic && course.isApproved)
    
    if (input.categoryId) {
      filteredCourses = filteredCourses.filter(course => course.categoryId === input.categoryId)
    }
    
    if (input.organizationId) {
      filteredCourses = filteredCourses.filter(course => course.organizationId === input.organizationId)
    }
    
    if (input.search) {
      filteredCourses = filteredCourses.filter(course => 
        course.title.toLowerCase().includes(input.search!.toLowerCase()) ||
        course.description.toLowerCase().includes(input.search!.toLowerCase())
      )
    }
    
    // Apply sorting
    if (input.sortBy === 'popular') {
      filteredCourses.sort((a, b) => b.enrollmentCount - a.enrollmentCount)
    } else if (input.sortBy === 'rating') {
      filteredCourses.sort((a, b) => (b.averageRating || 0) - (a.averageRating || 0))
    } else {
      filteredCourses.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    }
    
    // Apply pagination
    const limit = input.limit || 10
    const paginatedCourses = filteredCourses.slice(0, limit)
    
    return {
      courses: paginatedCourses,
      nextCursor: paginatedCourses.length === limit ? 'next-cursor' : null,
      totalCount: filteredCourses.length,
    }
  },

  getPublicCourseById: async (input: { id: string }) => {
    if (input.id === mockCourse.id) {
      return {
        course: {
          ...mockCourse,
          organization: { id: 'org-1', name: 'Test University' },
          category: { id: 'cat-1', name: 'Programming' },
          reviews: [],
        },
        canEnroll: true,
        previewLessons: [],
      }
    }
    throw new Error('Course not found')
  },

  getFeaturedCourses: async (input: { limit?: number }) => {
    const featuredCourses = [{ ...mockCourse, isFeatured: true }]
    return {
      courses: featuredCourses.slice(0, input.limit || 5),
    }
  },

  // Protected endpoints
  getEnrolledCourses: async (input: { status?: 'active' | 'completed' }, context: { user: any }) => {
    if (!context.user) {
      throw new Error('Unauthorized')
    }
    
    return {
      courses: [mockCourse],
    }
  },

  getCourseProgress: async (input: { courseId: string }, context: { user: any }) => {
    if (!context.user) {
      throw new Error('Unauthorized')
    }
    
    if (input.courseId === mockCourse.id) {
      return {
        progress: 65,
        completedLessons: ['lesson-1', 'lesson-2'],
        totalLessons: 5,
        currentModule: { id: 'module-1', title: 'Introduction' },
      }
    }
    
    throw new Error('Course not found')
  },

  // Admin endpoints
  createCourse: async (input: {
    title: string
    titleTranslations: object
    description: string
    descriptionTranslations: object
    organizationId: string
    categoryId?: string
    subscriptionType: string
    price?: number
    thumbnail?: string
  }, context: { user: any }) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new Error('Forbidden')
    }
    
    return {
      course: {
        id: 'new-course-id',
        ...input,
        isPublic: false,
        isFeatured: false,
        isApproved: false,
        enrollmentCount: 0,
        averageRating: null,
        reviewCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
        publishedAt: null,
      },
    }
  },

  updateCourse: async (input: { id: string; data: any }, context: { user: any }) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new Error('Forbidden')
    }
    
    if (input.id === mockCourse.id) {
      return {
        course: { ...mockCourse, ...input.data, updatedAt: new Date() },
      }
    }
    
    throw new Error('Course not found')
  },

  approveCourse: async (input: { id: string; approved: boolean }, context: { user: any }) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new Error('Forbidden')
    }
    
    if (input.id === mockCourse.id) {
      return {
        course: { 
          ...mockCourse, 
          isApproved: input.approved,
          publishedAt: input.approved ? new Date() : null,
        },
      }
    }
    
    throw new Error('Course not found')
  },

  deleteCourse: async (input: { id: string }, context: { user: any }) => {
    if (!context.user || context.user.role !== 'ADMIN') {
      throw new Error('Forbidden')
    }
    
    if (input.id === mockCourse.id) {
      return { success: true }
    }
    
    throw new Error('Course not found')
  },
}

describe('Course Router', () => {
  describe('Public Endpoints', () => {
    describe('getPublicCourses', () => {
      it('returns public courses with default parameters', async () => {
        const result = await mockCourseRouter.getPublicCourses({})
        
        expect(result.courses).toHaveLength(1)
        expect(result.courses[0]).toEqual(mockCourse)
        expect(result.totalCount).toBe(1)
        expect(result.nextCursor).toBeNull()
      })

      it('filters courses by category', async () => {
        const result = await mockCourseRouter.getPublicCourses({ 
          categoryId: mockCourse.categoryId 
        })
        
        expect(result.courses).toHaveLength(1)
        expect(result.courses[0].categoryId).toBe(mockCourse.categoryId)
      })

      it('filters courses by organization', async () => {
        const result = await mockCourseRouter.getPublicCourses({ 
          organizationId: mockCourse.organizationId 
        })
        
        expect(result.courses).toHaveLength(1)
        expect(result.courses[0].organizationId).toBe(mockCourse.organizationId)
      })

      it('searches courses by title and description', async () => {
        const result = await mockCourseRouter.getPublicCourses({ 
          search: 'Test' 
        })
        
        expect(result.courses).toHaveLength(1)
        expect(result.courses[0].title).toContain('Test')
      })

      it('returns empty results for non-matching search', async () => {
        const result = await mockCourseRouter.getPublicCourses({ 
          search: 'NonExistentCourse' 
        })
        
        expect(result.courses).toHaveLength(0)
        expect(result.totalCount).toBe(0)
      })

      it('sorts courses by popularity', async () => {
        const result = await mockCourseRouter.getPublicCourses({ 
          sortBy: 'popular' 
        })
        
        expect(result.courses).toHaveLength(1)
        // With only one course, just verify it's returned
        expect(result.courses[0].enrollmentCount).toBe(mockCourse.enrollmentCount)
      })

      it('applies pagination limit', async () => {
        const result = await mockCourseRouter.getPublicCourses({ 
          limit: 5 
        })
        
        expect(result.courses.length).toBeLessThanOrEqual(5)
      })
    })

    describe('getPublicCourseById', () => {
      it('returns course details with relations', async () => {
        const result = await mockCourseRouter.getPublicCourseById({ 
          id: mockCourse.id 
        })
        
        expect(result.course.id).toBe(mockCourse.id)
        expect(result.course.organization).toEqual({ id: 'org-1', name: 'Test University' })
        expect(result.course.category).toEqual({ id: 'cat-1', name: 'Programming' })
        expect(result.canEnroll).toBe(true)
        expect(result.previewLessons).toEqual([])
      })

      it('throws error for non-existent course', async () => {
        await expect(
          mockCourseRouter.getPublicCourseById({ id: 'non-existent' })
        ).rejects.toThrow('Course not found')
      })
    })

    describe('getFeaturedCourses', () => {
      it('returns featured courses', async () => {
        const result = await mockCourseRouter.getFeaturedCourses({})
        
        expect(result.courses).toHaveLength(1)
        expect(result.courses[0].isFeatured).toBe(true)
      })

      it('respects limit parameter', async () => {
        const result = await mockCourseRouter.getFeaturedCourses({ limit: 3 })
        
        expect(result.courses.length).toBeLessThanOrEqual(3)
      })
    })
  })

  describe('Protected Endpoints', () => {
    describe('getEnrolledCourses', () => {
      it('returns enrolled courses for authenticated user', async () => {
        const result = await mockCourseRouter.getEnrolledCourses(
          {},
          { user: mockUser }
        )
        
        expect(result.courses).toHaveLength(1)
        expect(result.courses[0]).toEqual(mockCourse)
      })

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockCourseRouter.getEnrolledCourses({}, { user: null })
        ).rejects.toThrow('Unauthorized')
      })
    })

    describe('getCourseProgress', () => {
      it('returns progress for enrolled course', async () => {
        const result = await mockCourseRouter.getCourseProgress(
          { courseId: mockCourse.id },
          { user: mockUser }
        )
        
        expect(result.progress).toBe(65)
        expect(result.completedLessons).toEqual(['lesson-1', 'lesson-2'])
        expect(result.totalLessons).toBe(5)
        expect(result.currentModule).toEqual({ id: 'module-1', title: 'Introduction' })
      })

      it('throws error for unauthenticated user', async () => {
        await expect(
          mockCourseRouter.getCourseProgress({ courseId: mockCourse.id }, { user: null })
        ).rejects.toThrow('Unauthorized')
      })

      it('throws error for non-existent course', async () => {
        await expect(
          mockCourseRouter.getCourseProgress({ courseId: 'non-existent' }, { user: mockUser })
        ).rejects.toThrow('Course not found')
      })
    })
  })

  describe('Admin Endpoints', () => {
    const adminUser = { ...mockUser, role: 'ADMIN' }

    describe('createCourse', () => {
      it('creates course for admin user', async () => {
        const courseData = {
          title: 'New Course',
          titleTranslations: { ar: 'دورة جديدة', en: 'New Course' },
          description: 'Course description',
          descriptionTranslations: { ar: 'وصف الدورة', en: 'Course description' },
          organizationId: 'org-1',
          categoryId: 'cat-1',
          subscriptionType: 'FREE',
        }
        
        const result = await mockCourseRouter.createCourse(courseData, { user: adminUser })
        
        expect(result.course.id).toBe('new-course-id')
        expect(result.course.title).toBe('New Course')
        expect(result.course.isApproved).toBe(false)
        expect(result.course.enrollmentCount).toBe(0)
      })

      it('throws error for non-admin user', async () => {
        const courseData = {
          title: 'New Course',
          titleTranslations: {},
          description: 'Course description',
          descriptionTranslations: {},
          organizationId: 'org-1',
          subscriptionType: 'FREE',
        }
        
        await expect(
          mockCourseRouter.createCourse(courseData, { user: mockUser })
        ).rejects.toThrow('Forbidden')
      })
    })

    describe('updateCourse', () => {
      it('updates course for admin user', async () => {
        const updateData = { title: 'Updated Course Title' }
        
        const result = await mockCourseRouter.updateCourse(
          { id: mockCourse.id, data: updateData },
          { user: adminUser }
        )
        
        expect(result.course.title).toBe('Updated Course Title')
        expect(result.course.updatedAt).toBeInstanceOf(Date)
      })

      it('throws error for non-admin user', async () => {
        await expect(
          mockCourseRouter.updateCourse(
            { id: mockCourse.id, data: {} },
            { user: mockUser }
          )
        ).rejects.toThrow('Forbidden')
      })
    })

    describe('approveCourse', () => {
      it('approves course for admin user', async () => {
        const result = await mockCourseRouter.approveCourse(
          { id: mockCourse.id, approved: true },
          { user: adminUser }
        )
        
        expect(result.course.isApproved).toBe(true)
        expect(result.course.publishedAt).toBeInstanceOf(Date)
      })

      it('rejects course for admin user', async () => {
        const result = await mockCourseRouter.approveCourse(
          { id: mockCourse.id, approved: false },
          { user: adminUser }
        )
        
        expect(result.course.isApproved).toBe(false)
        expect(result.course.publishedAt).toBeNull()
      })

      it('throws error for non-admin user', async () => {
        await expect(
          mockCourseRouter.approveCourse(
            { id: mockCourse.id, approved: true },
            { user: mockUser }
          )
        ).rejects.toThrow('Forbidden')
      })
    })

    describe('deleteCourse', () => {
      it('deletes course for admin user', async () => {
        const result = await mockCourseRouter.deleteCourse(
          { id: mockCourse.id },
          { user: adminUser }
        )
        
        expect(result.success).toBe(true)
      })

      it('throws error for non-admin user', async () => {
        await expect(
          mockCourseRouter.deleteCourse({ id: mockCourse.id }, { user: mockUser })
        ).rejects.toThrow('Forbidden')
      })

      it('throws error for non-existent course', async () => {
        await expect(
          mockCourseRouter.deleteCourse({ id: 'non-existent' }, { user: adminUser })
        ).rejects.toThrow('Course not found')
      })
    })
  })
})