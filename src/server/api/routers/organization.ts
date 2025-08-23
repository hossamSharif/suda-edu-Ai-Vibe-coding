import { createTRPCRouter, publicProcedure, adminProcedure } from '@/server/api/trpc';
import { TRPCError } from '@trpc/server';
import { z } from 'zod';

const organizationSchema = z.object({
  name: z.string().min(1),
  nameTranslations: z.record(z.string()).optional(),
  description: z.string().optional(),
  descriptionTranslations: z.record(z.string()).optional(),
  logo: z.string().url().optional(),
  contactEmail: z.string().email().optional(),
  website: z.string().url().optional(),
  isActive: z.boolean().optional().default(true),
});

export const organizationRouter = createTRPCRouter({
  // Get all public organizations
  getPublicOrganizations: publicProcedure
    .input(z.object({
      isActive: z.boolean().optional(),
    }))
    .query(async ({ ctx, input }) => {
      try {
        let query = ctx.supabase
          .from('organizations')
          .select('*');

        if (input.isActive !== undefined) {
          query = query.eq('is_active', input.isActive);
        } else {
          query = query.eq('is_active', true); // Default to active only
        }

        const { data: organizations, error } = await query.order('name');

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to fetch organizations',
          });
        }

        return organizations || [];
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch organizations',
        });
      }
    }),

  // Get organization by ID with its courses
  getOrganizationById: publicProcedure
    .input(z.object({
      id: z.string().uuid(),
    }))
    .query(async ({ ctx, input }) => {
      try {
        // Get organization details
        const { data: organization, error: orgError } = await ctx.supabase
          .from('organizations')
          .select('*')
          .eq('id', input.id)
          .eq('is_active', true)
          .single();

        if (orgError || !organization) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Organization not found',
          });
        }

        // Get organization's courses
        const { data: courses, error: coursesError } = await ctx.supabase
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
            subscription_type,
            level,
            estimated_duration,
            enrollment_count,
            average_rating,
            review_count,
            is_public,
            is_approved,
            is_featured
          `)
          .eq('organization_id', input.id)
          .eq('is_public', true)
          .eq('is_approved', true)
          .order('created_at', { ascending: false });

        if (coursesError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to fetch organization courses',
          });
        }

        return {
          organization,
          courses: courses || [],
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch organization',
        });
      }
    }),

  // Admin: Create organization
  createOrganization: adminProcedure
    .input(organizationSchema)
    .mutation(async ({ ctx, input }) => {
      try {
        const { data: newOrganization, error } = await ctx.supabase
          .from('organizations')
          .insert({
            ...input,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .select()
          .single();

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to create organization',
          });
        }

        return newOrganization;
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to create organization',
        });
      }
    }),

  // Admin: Update organization
  updateOrganization: adminProcedure
    .input(z.object({
      id: z.string().uuid(),
      data: organizationSchema.partial(),
    }))
    .mutation(async ({ ctx, input }) => {
      try {
        const { data: updatedOrganization, error } = await ctx.supabase
          .from('organizations')
          .update({
            ...input.data,
            updated_at: new Date().toISOString(),
          })
          .eq('id', input.id)
          .select()
          .single();

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to update organization',
          });
        }

        return updatedOrganization;
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to update organization',
        });
      }
    }),

  // Admin: Get all organizations (including inactive)
  getAllOrganizations: adminProcedure
    .input(z.object({
      limit: z.number().min(1).max(100).optional().default(50),
      offset: z.number().min(0).optional().default(0),
    }))
    .query(async ({ ctx, input }) => {
      try {
        const { data: organizations, error } = await ctx.supabase
          .from('organizations')
          .select('*')
          .order('created_at', { ascending: false })
          .range(input.offset, input.offset + input.limit - 1);

        if (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to fetch organizations',
          });
        }

        // Get total count
        const { count, error: countError } = await ctx.supabase
          .from('organizations')
          .select('*', { count: 'exact', head: true });

        if (countError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to count organizations',
          });
        }

        return {
          organizations: organizations || [],
          total: count || 0,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch organizations',
        });
      }
    }),

  // Admin: Get organization analytics
  getOrganizationAnalytics: adminProcedure
    .input(z.object({
      organizationId: z.string().uuid(),
    }))
    .query(async ({ ctx, input }) => {
      try {
        // Count courses
        const { count: courseCount, error: courseError } = await ctx.supabase
          .from('courses')
          .select('*', { count: 'exact', head: true })
          .eq('organization_id', input.organizationId);

        if (courseError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to count courses',
          });
        }

        // Count enrollments
        const { count: enrollmentCount, error: enrollmentError } = await ctx.supabase
          .from('subscriptions')
          .select('*, courses!inner(*)', { count: 'exact', head: true })
          .eq('courses.organization_id', input.organizationId)
          .eq('status', 'ACTIVE');

        if (enrollmentError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to count enrollments',
          });
        }

        // Count certificates
        const { count: certificateCount, error: certificateError } = await ctx.supabase
          .from('certificates')
          .select('*, courses!inner(*)', { count: 'exact', head: true })
          .eq('courses.organization_id', input.organizationId);

        if (certificateError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to count certificates',
          });
        }

        // Calculate revenue (sum of completed payments)
        const { data: revenueData, error: revenueError } = await ctx.supabase
          .from('subscriptions')
          .select('amount, courses!inner(*)')
          .eq('courses.organization_id', input.organizationId)
          .eq('payment_status', 'COMPLETED');

        if (revenueError) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: 'Failed to calculate revenue',
          });
        }

        const totalRevenue = revenueData?.reduce((sum, sub) => sum + (sub.amount || 0), 0) || 0;

        return {
          courseCount: courseCount || 0,
          enrollmentCount: enrollmentCount || 0,
          certificateCount: certificateCount || 0,
          revenue: totalRevenue,
        };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to fetch analytics',
        });
      }
    }),
});