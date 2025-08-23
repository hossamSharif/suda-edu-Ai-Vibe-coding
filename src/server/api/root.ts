import { createTRPCRouter } from '@/server/api/trpc';
import { courseRouter } from '@/server/api/routers/course';
import { userRouter } from '@/server/api/routers/user';
import { authRouter } from '@/server/api/routers/auth';
import { organizationRouter } from '@/server/api/routers/organization';
import { subscriptionRouter } from '@/server/api/routers/subscription';
import { questionRouter } from '@/server/api/routers/question';
import { examinationRouter } from '@/server/api/routers/examination';
import { evaluationRouter } from '@/server/api/routers/evaluation';
import { uploadRouter } from '@/server/api/routers/upload';
import { cmsRouter } from '@/server/api/routers/cms';
import { realtimeRouter } from '@/server/api/routers/realtime';
import { lifecycleRouter } from '@/server/api/routers/lifecycle';
import { multilangRouter } from '@/server/api/routers/multilang';
import { courseWorkflowRouter } from '@/server/api/routers/course-workflow';
import { certificateRouter } from '@/server/api/routers/certificate';
import { notificationsRouter } from '@/server/api/routers/notifications';

/**
 * This is the primary router for your server.
 *
 * All routers added in /api/routers should be manually added here.
 */
export const appRouter = createTRPCRouter({
  auth: authRouter,
  certificate: certificateRouter,
  cms: cmsRouter,
  course: courseRouter,
  courseWorkflow: courseWorkflowRouter,
  evaluation: evaluationRouter,
  examination: examinationRouter,
  lifecycle: lifecycleRouter,
  multilang: multilangRouter,
  notifications: notificationsRouter,
  organization: organizationRouter,
  question: questionRouter,
  realtime: realtimeRouter,
  subscription: subscriptionRouter,
  upload: uploadRouter,
  user: userRouter,
});

// export type definition of API
export type AppRouter = typeof appRouter;