import { z } from 'zod';
import { createTRPCRouter, adminProcedure, publicProcedure } from '@/server/api/trpc';
import { TRPCError } from '@trpc/server';

/**
 * CMS (Content Management System) Router
 * 
 * Handles landing page content management including:
 * - Hero section content
 * - Featured courses selection
 * - Testimonials management
 * - Platform statistics
 * - Category highlights
 */

// Input schemas for content management
const heroContentSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  titleTranslations: z.record(z.string()).optional(),
  subtitle: z.string().optional(),
  subtitleTranslations: z.record(z.string()).optional(),
  description: z.string().optional(),
  descriptionTranslations: z.record(z.string()).optional(),
  ctaButtonText: z.string().optional(),
  ctaButtonTextTranslations: z.record(z.string()).optional(),
  ctaButtonUrl: z.string().optional(),
  backgroundImage: z.string().url().optional(),
  overlayOpacity: z.number().min(0).max(1).optional(),
});

const testimonialSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(1, 'Name is required'),
  title: z.string().optional(),
  content: z.string().min(1, 'Content is required'),
  contentTranslations: z.record(z.string()).optional(),
  avatar: z.string().url().optional(),
  rating: z.number().min(1).max(5).optional(),
  isVerified: z.boolean().default(false),
  isActive: z.boolean().default(true),
  displayOrder: z.number().default(0),
});

const platformStatsSchema = z.object({
  totalStudents: z.number().default(0),
  totalCourses: z.number().default(0),
  totalOrganizations: z.number().default(0),
  totalCertificates: z.number().default(0),
  satisfactionRate: z.number().min(0).max(100).default(95),
  completionRate: z.number().min(0).max(100).default(85),
});

const categoryHighlightSchema = z.object({
  categoryId: z.string().uuid(),
  title: z.string().optional(),
  titleTranslations: z.record(z.string()).optional(),
  description: z.string().optional(),
  descriptionTranslations: z.record(z.string()).optional(),
  image: z.string().url().optional(),
  displayOrder: z.number().default(0),
  isActive: z.boolean().default(true),
});

export const cmsRouter = createTRPCRouter({
  /**
   * Get current landing page content
   * Using publicProcedure temporarily for debugging - should be adminProcedure in production
   */
  getLandingPageContent: publicProcedure
    .query(async ({ ctx }) => {
      try {
        // Get hero content
        const { data: heroData, error: heroError } = await ctx.supabase
          .from('landing_page_content')
          .select('*')
          .eq('section', 'hero')
          .single();

        // Get featured courses
        const { data: featuredCourses, error: coursesError } = await ctx.supabase
          .from('courses')
          .select(`
            id,
            title,
            title_translations,
            description,
            description_translations,
            thumbnail,
            price,
            currency,
            average_rating,
            enrollment_count,
            organizations (
              id,
              name,
              name_translations,
              logo
            )
          `)
          .eq('is_featured', true)
          .eq('is_published', true)
          .eq('is_approved', true)
          .order('display_order', { ascending: true })
          .limit(6);

        // Get testimonials
        const { data: testimonials, error: testimonialsError } = await ctx.supabase
          .from('testimonials')
          .select('*')
          .eq('is_active', true)
          .order('display_order', { ascending: true });

        // Get platform stats
        const { data: statsData, error: statsError } = await ctx.supabase
          .from('platform_stats')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(1)
          .single();

        // Get category highlights
        const { data: categoryHighlights, error: categoryError } = await ctx.supabase
          .from('category_highlights')
          .select(`
            id,
            title,
            title_translations,
            description,
            description_translations,
            image,
            display_order,
            is_active,
            categories (
              id,
              name,
              name_translations,
              icon,
              color
            )
          `)
          .eq('is_active', true)
          .order('display_order', { ascending: true });

        return {
          heroContent: heroData || null,
          featuredCourses: featuredCourses || [],
          testimonials: testimonials || [],
          platformStats: statsData || {
            total_students: 0,
            total_courses: 0,
            total_organizations: 0,
            total_certificates: 0,
            satisfaction_rate: 95,
            completion_rate: 85,
          },
          categoryHighlights: categoryHighlights || [],
        };

      } catch (error) {
        console.error('CMS get content error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch landing page content',
        });
      }
    }),

  /**
   * Update hero section content
   */
  updateHeroContent: adminProcedure
    .input(heroContentSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const { data, error } = await ctx.supabase
          .from('landing_page_content')
          .upsert({
            section: 'hero',
            title: input.title,
            title_translations: input.titleTranslations || {},
            subtitle: input.subtitle,
            subtitle_translations: input.subtitleTranslations || {},
            description: input.description,
            description_translations: input.descriptionTranslations || {},
            cta_button_text: input.ctaButtonText,
            cta_button_text_translations: input.ctaButtonTextTranslations || {},
            cta_button_url: input.ctaButtonUrl,
            background_image: input.backgroundImage,
            overlay_opacity: input.overlayOpacity,
            updated_at: new Date().toISOString(),
            updated_by: ctx.user.id,
          }, {
            onConflict: 'section',
          })
          .select()
          .single();

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Failed to update hero content: ${error.message}`,
          });
        }

        return { success: true, data };

      } catch (error) {
        console.error('Hero content update error:', error);
        
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while updating hero content',
        });
      }
    }),

  /**
   * Set featured courses
   */
  setFeaturedCourses: adminProcedure
    .input(z.object({
      courseIds: z.array(z.string().uuid()).max(8, 'Maximum 8 featured courses allowed'),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        // First, unset all currently featured courses
        await ctx.supabase
          .from('courses')
          .update({ is_featured: false })
          .eq('is_featured', true);

        // Then set the new featured courses
        const { error } = await ctx.supabase
          .from('courses')
          .update({ is_featured: true })
          .in('id', input.courseIds);

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Failed to update featured courses: ${error.message}`,
          });
        }

        return { success: true, featuredCount: input.courseIds.length };

      } catch (error) {
        console.error('Featured courses update error:', error);
        
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while updating featured courses',
        });
      }
    }),

  /**
   * Create or update testimonial
   */
  upsertTestimonial: adminProcedure
    .input(testimonialSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const testimonialData = {
          name: input.name,
          title: input.title,
          content: input.content,
          content_translations: input.contentTranslations || {},
          avatar: input.avatar,
          rating: input.rating,
          is_verified: input.isVerified,
          is_active: input.isActive,
          display_order: input.displayOrder,
          updated_at: new Date().toISOString(),
        };

        let result;
        if (input.id) {
          // Update existing testimonial
          const { data, error } = await ctx.supabase
            .from('testimonials')
            .update(testimonialData)
            .eq('id', input.id)
            .select()
            .single();

          if (error) {
            throw new TRPCError({
              code: 'INTERNAL_SERVER_ERROR',
              message: `Failed to update testimonial: ${error.message}`,
            });
          }

          result = data;
        } else {
          // Create new testimonial
          const { data, error } = await ctx.supabase
            .from('testimonials')
            .insert({
              ...testimonialData,
              created_at: new Date().toISOString(),
            })
            .select()
            .single();

          if (error) {
            throw new TRPCError({
              code: 'INTERNAL_SERVER_ERROR',
              message: `Failed to create testimonial: ${error.message}`,
            });
          }

          result = data;
        }

        return { success: true, data: result };

      } catch (error) {
        console.error('Testimonial upsert error:', error);
        
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while saving testimonial',
        });
      }
    }),

  /**
   * Delete testimonial
   */
  deleteTestimonial: adminProcedure
    .input(z.object({
      id: z.string().uuid(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const { error } = await ctx.supabase
          .from('testimonials')
          .delete()
          .eq('id', input.id);

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Failed to delete testimonial: ${error.message}`,
          });
        }

        return { success: true };

      } catch (error) {
        console.error('Testimonial delete error:', error);
        
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while deleting testimonial',
        });
      }
    }),

  /**
   * Update platform statistics
   */
  updatePlatformStats: adminProcedure
    .input(platformStatsSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const { data, error } = await ctx.supabase
          .from('platform_stats')
          .insert({
            total_students: input.totalStudents,
            total_courses: input.totalCourses,
            total_organizations: input.totalOrganizations,
            total_certificates: input.totalCertificates,
            satisfaction_rate: input.satisfactionRate,
            completion_rate: input.completionRate,
            created_at: new Date().toISOString(),
            updated_by: ctx.user.id,
          })
          .select()
          .single();

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Failed to update platform stats: ${error.message}`,
          });
        }

        return { success: true, data };

      } catch (error) {
        console.error('Platform stats update error:', error);
        
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while updating platform stats',
        });
      }
    }),

  /**
   * Get available courses for featuring
   */
  getAvailableCoursesForFeaturing: adminProcedure
    .input(z.object({
      search: z.string().optional(),
      limit: z.number().default(20),
    }))
    .query(async ({ ctx, input }) => {
      try {
        let query = ctx.supabase
          .from('courses')
          .select(`
            id,
            title,
            title_translations,
            thumbnail,
            is_featured,
            enrollment_count,
            average_rating,
            organizations (
              name,
              name_translations
            )
          `)
          .eq('is_published', true)
          .eq('is_approved', true);

        if (input.search) {
          query = query.or(`title.ilike.%${input.search}%`);
        }

        const { data, error } = await query
          .order('enrollment_count', { ascending: false })
          .limit(input.limit);

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: `Failed to fetch courses: ${error.message}`,
          });
        }

        return { courses: data || [] };

      } catch (error) {
        console.error('Available courses fetch error:', error);
        
        if (error instanceof TRPCError) {
          throw error;
        }

        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'An unexpected error occurred while fetching courses',
        });
      }
    }),

  /**
   * Get real-time platform statistics
   */
  getRealTimePlatformStats: adminProcedure
    .query(async ({ ctx }) => {
      try {
        // Get actual counts from database
        const [usersResult, coursesResult, orgsResult, certsResult] = await Promise.all([
          ctx.supabase.from('users').select('id', { count: 'exact', head: true }),
          ctx.supabase.from('courses').select('id', { count: 'exact', head: true }).eq('is_published', true),
          ctx.supabase.from('organizations').select('id', { count: 'exact', head: true }).eq('is_active', true),
          ctx.supabase.from('certificates').select('id', { count: 'exact', head: true }).eq('is_revoked', false),
        ]);

        return {
          totalStudents: usersResult.count || 0,
          totalCourses: coursesResult.count || 0,
          totalOrganizations: orgsResult.count || 0,
          totalCertificates: certsResult.count || 0,
          updatedAt: new Date().toISOString(),
        };

      } catch (error) {
        console.error('Real-time stats error:', error);
        
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch real-time platform statistics',
        });
      }
    }),
});