/**
 * tRPC router for course approval and publishing workflow
 * Uses Supabase MCP server for all database operations
 */

import { z } from 'zod';
import { createTRPCRouter, adminProcedure, protectedProcedure } from '../trpc';
import { 
  COURSE_STATUSES,
  APPROVAL_ACTIONS,
  type CourseStatus,
  type ApprovalAction,
  isActionAllowed,
  getNextStatus,
  validateTransition,
  checkApprovalRequirements,
} from '@/lib/course-workflow';

// Validation schemas
const CourseStatusSchema = z.enum(['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'NEEDS_REVISION', 'APPROVED', 'PUBLISHED', 'ARCHIVED', 'REJECTED']);
const ApprovalActionSchema = z.enum(['SUBMIT_FOR_REVIEW', 'START_REVIEW', 'REQUEST_REVISION', 'APPROVE', 'REJECT', 'PUBLISH', 'UNPUBLISH', 'ARCHIVE', 'RESTORE']);

export const courseWorkflowRouter = createTRPCRouter({
  // Get course workflow status and available actions
  getCourseWorkflowStatus: protectedProcedure
    .input(z.object({
      courseId: z.string(),
    }))
    .query(async ({ input }) => {
      const { mcp__supabase__read_records } = global as any;
      
      try {
        // Get course with current status
        const courseResponse = await mcp__supabase__read_records({
          table: 'courses',
          filter: { id: input.courseId },
          select: ['*'],
        });
        
        const course = courseResponse?.data?.[0];
        if (!course) {
          throw new Error('Course not found');
        }
        
        // Get workflow logs
        const logsResponse = await mcp__supabase__read_records({
          table: 'course_workflow_logs',
          filter: { course_id: input.courseId },
          select: ['*'],
        });
        
        const logs = logsResponse?.data || [];
        
        // Check approval requirements
        const requirements = checkApprovalRequirements(course);
        
        // Get available actions
        const currentStatus = (course.approval_status || COURSE_STATUSES.DRAFT) as CourseStatus;
        const availableActions = Object.values(APPROVAL_ACTIONS).filter(action =>
          isActionAllowed(currentStatus, action)
        );
        
        return {
          course: {
            id: course.id,
            title: course.title,
            status: currentStatus,
            isPublic: course.is_public,
            isApproved: course.is_approved,
            createdAt: course.created_at,
            updatedAt: course.updated_at,
          },
          availableActions,
          workflowLogs: logs.sort((a: any, b: any) => 
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
          ),
          requirements,
        };
      } catch (error) {
        console.error('Failed to get course workflow status:', error);
        throw new Error('Failed to retrieve course workflow status');
      }
    }),

  // Perform workflow action
  performWorkflowAction: adminProcedure
    .input(z.object({
      courseId: z.string(),
      action: ApprovalActionSchema,
      comment: z.string().optional(),
      metadata: z.record(z.any()).optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { mcp__supabase__read_records, mcp__supabase__update_record, mcp__supabase__create_record } = global as any;
      
      try {
        // Get current course status
        const courseResponse = await mcp__supabase__read_records({
          table: 'courses',
          filter: { id: input.courseId },
          select: ['id', 'approval_status', 'is_public', 'is_approved'],
        });
        
        const course = courseResponse?.data?.[0];
        if (!course) {
          throw new Error('Course not found');
        }
        
        const currentStatus = (course.approval_status || COURSE_STATUSES.DRAFT) as CourseStatus;
        
        // Validate transition
        const validation = validateTransition(currentStatus, input.action);
        if (!validation.isValid) {
          throw new Error(validation.error);
        }
        
        // Get next status
        const nextStatus = getNextStatus(input.action);
        
        // Update course status
        const updateData: any = {
          approval_status: nextStatus,
          updated_at: new Date().toISOString(),
        };
        
        // Update visibility flags based on status
        if (nextStatus === COURSE_STATUSES.PUBLISHED) {
          updateData.is_public = true;
          updateData.is_approved = true;
          updateData.published_at = new Date().toISOString();
        } else if (nextStatus === COURSE_STATUSES.APPROVED) {
          updateData.is_approved = true;
        } else if ([COURSE_STATUSES.ARCHIVED, COURSE_STATUSES.REJECTED].includes(nextStatus)) {
          updateData.is_public = false;
        }
        
        const updatedCourse = await mcp__supabase__update_record({
          table: 'courses',
          filter: { id: input.courseId },
          data: updateData,
        });
        
        // Create workflow log entry
        await mcp__supabase__create_record({
          table: 'course_workflow_logs',
          data: {
            course_id: input.courseId,
            from_status: currentStatus,
            to_status: nextStatus,
            action: input.action,
            performed_by: ctx.session.user.id,
            comment: input.comment,
            metadata: input.metadata,
            created_at: new Date().toISOString(),
          },
        });
        
        return {
          success: true,
          course: updatedCourse,
          fromStatus: currentStatus,
          toStatus: nextStatus,
          action: input.action,
        };
      } catch (error) {
        console.error('Failed to perform workflow action:', error);
        throw new Error('Failed to perform workflow action');
      }
    }),

  // Get courses by workflow status
  getCoursesByStatus: adminProcedure
    .input(z.object({
      status: CourseStatusSchema.optional(),
      limit: z.number().optional().default(50),
      offset: z.number().optional().default(0),
    }))
    .query(async ({ input }) => {
      const { mcp__supabase__read_records } = global as any;
      
      try {
        const filter: any = {};
        if (input.status) {
          filter.approval_status = input.status;
        }
        
        const coursesResponse = await mcp__supabase__read_records({
          table: 'courses',
          filter,
          select: ['*'],
        });
        
        const courses = coursesResponse?.data || [];
        
        // Get workflow stats for each course
        const coursesWithWorkflow = await Promise.all(
          courses.slice(input.offset, input.offset + input.limit).map(async (course: any) => {
            // Check requirements
            const requirements = checkApprovalRequirements(course);
            
            // Get latest workflow log
            const logsResponse = await mcp__supabase__read_records({
              table: 'course_workflow_logs',
              filter: { course_id: course.id },
              select: ['*'],
            });
            
            const logs = logsResponse?.data || [];
            const latestLog = logs.sort((a: any, b: any) => 
              new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
            )[0];
            
            return {
              ...course,
              requirements,
              latestLog,
              availableActions: Object.values(APPROVAL_ACTIONS).filter(action =>
                isActionAllowed(course.approval_status || COURSE_STATUSES.DRAFT, action)
              ),
            };
          })
        );
        
        return {
          courses: coursesWithWorkflow,
          total: courses.length,
          hasMore: input.offset + input.limit < courses.length,
        };
      } catch (error) {
        console.error('Failed to get courses by status:', error);
        throw new Error('Failed to retrieve courses by status');
      }
    }),

  // Get workflow statistics
  getWorkflowStatistics: adminProcedure
    .query(async () => {
      const { mcp__supabase__read_records } = global as any;
      
      try {
        // Get all courses with their statuses
        const coursesResponse = await mcp__supabase__read_records({
          table: 'courses',
          select: ['id', 'approval_status', 'created_at', 'published_at'],
        });
        
        const courses = coursesResponse?.data || [];
        
        // Calculate statistics
        const stats = {
          total: courses.length,
          byStatus: {} as Record<CourseStatus, number>,
          recentActivity: 0,
          avgApprovalTime: 0,
        };
        
        // Count by status
        Object.values(COURSE_STATUSES).forEach(status => {
          stats.byStatus[status] = courses.filter((c: any) => 
            (c.approval_status || COURSE_STATUSES.DRAFT) === status
          ).length;
        });
        
        // Get recent workflow activity (last 7 days)
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        
        const recentLogsResponse = await mcp__supabase__read_records({
          table: 'course_workflow_logs',
          filter: {}, // We'll filter by date in a real implementation
        });
        
        const recentLogs = recentLogsResponse?.data || [];
        stats.recentActivity = recentLogs.filter((log: any) =>
          new Date(log.created_at) > sevenDaysAgo
        ).length;
        
        // Calculate average approval time
        const publishedCourses = courses.filter((c: any) => c.published_at);
        if (publishedCourses.length > 0) {
          const totalApprovalTime = publishedCourses.reduce((sum: number, course: any) => {
            const createdAt = new Date(course.created_at);
            const publishedAt = new Date(course.published_at);
            return sum + (publishedAt.getTime() - createdAt.getTime());
          }, 0);
          
          stats.avgApprovalTime = Math.round(
            totalApprovalTime / publishedCourses.length / (1000 * 60 * 60 * 24)
          ); // Convert to days
        }
        
        return stats;
      } catch (error) {
        console.error('Failed to get workflow statistics:', error);
        throw new Error('Failed to retrieve workflow statistics');
      }
    }),

  // Get workflow history for a course
  getCourseWorkflowHistory: protectedProcedure
    .input(z.object({
      courseId: z.string(),
      limit: z.number().optional().default(20),
    }))
    .query(async ({ input }) => {
      const { mcp__supabase__read_records } = global as any;
      
      try {
        const logsResponse = await mcp__supabase__read_records({
          table: 'course_workflow_logs',
          filter: { course_id: input.courseId },
          select: ['*'],
        });
        
        const logs = logsResponse?.data || [];
        
        // Get user profiles for performed_by
        const userIds = [...new Set(logs.map((log: any) => log.performed_by))];
        const usersResponse = await mcp__supabase__read_records({
          table: 'user_profiles',
          filter: { id: userIds },
          select: ['id', 'name'],
        });
        
        const users = usersResponse?.data || [];
        const userMap = users.reduce((acc: any, user: any) => {
          acc[user.id] = user;
          return acc;
        }, {});
        
        // Enhance logs with user information
        const enhancedLogs = logs
          .sort((a: any, b: any) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, input.limit)
          .map((log: any) => ({
            ...log,
            performedByUser: userMap[log.performed_by] || { name: 'Unknown User' },
          }));
        
        return enhancedLogs;
      } catch (error) {
        console.error('Failed to get course workflow history:', error);
        throw new Error('Failed to retrieve course workflow history');
      }
    }),

  // Bulk workflow actions
  bulkWorkflowAction: adminProcedure
    .input(z.object({
      courseIds: z.array(z.string()).min(1).max(50),
      action: ApprovalActionSchema,
      comment: z.string().optional(),
    }))
    .mutation(async ({ input, ctx }) => {
      const { mcp__supabase__read_records, mcp__supabase__update_record, mcp__supabase__create_record } = global as any;
      
      try {
        const results = [];
        const errors = [];
        
        for (const courseId of input.courseIds) {
          try {
            // Get current course status
            const courseResponse = await mcp__supabase__read_records({
              table: 'courses',
              filter: { id: courseId },
              select: ['id', 'title', 'approval_status'],
            });
            
            const course = courseResponse?.data?.[0];
            if (!course) {
              errors.push({ courseId, error: 'Course not found' });
              continue;
            }
            
            const currentStatus = (course.approval_status || COURSE_STATUSES.DRAFT) as CourseStatus;
            
            // Validate transition
            const validation = validateTransition(currentStatus, input.action);
            if (!validation.isValid) {
              errors.push({ courseId, error: validation.error });
              continue;
            }
            
            // Perform action (similar to single action logic)
            const nextStatus = getNextStatus(input.action);
            
            const updateData: any = {
              approval_status: nextStatus,
              updated_at: new Date().toISOString(),
            };
            
            if (nextStatus === COURSE_STATUSES.PUBLISHED) {
              updateData.is_public = true;
              updateData.is_approved = true;
              updateData.published_at = new Date().toISOString();
            } else if (nextStatus === COURSE_STATUSES.APPROVED) {
              updateData.is_approved = true;
            } else if ([COURSE_STATUSES.ARCHIVED, COURSE_STATUSES.REJECTED].includes(nextStatus)) {
              updateData.is_public = false;
            }
            
            await mcp__supabase__update_record({
              table: 'courses',
              filter: { id: courseId },
              data: updateData,
            });
            
            // Create workflow log
            await mcp__supabase__create_record({
              table: 'course_workflow_logs',
              data: {
                course_id: courseId,
                from_status: currentStatus,
                to_status: nextStatus,
                action: input.action,
                performed_by: ctx.session.user.id,
                comment: input.comment,
                metadata: { bulk_action: true },
                created_at: new Date().toISOString(),
              },
            });
            
            results.push({
              courseId,
              courseTitle: course.title,
              fromStatus: currentStatus,
              toStatus: nextStatus,
              success: true,
            });
          } catch (error) {
            errors.push({ 
              courseId, 
              error: error instanceof Error ? error.message : 'Unknown error' 
            });
          }
        }
        
        return {
          success: results.length > 0,
          results,
          errors,
          totalProcessed: input.courseIds.length,
          successCount: results.length,
          errorCount: errors.length,
        };
      } catch (error) {
        console.error('Failed to perform bulk workflow action:', error);
        throw new Error('Failed to perform bulk workflow action');
      }
    }),
});