/**
 * Course approval and publishing workflow system
 * Handles course lifecycle from creation to publication
 */

export const COURSE_STATUSES = {
  DRAFT: 'DRAFT',
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  NEEDS_REVISION: 'NEEDS_REVISION',
  APPROVED: 'APPROVED',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
  REJECTED: 'REJECTED',
} as const;

export type CourseStatus = typeof COURSE_STATUSES[keyof typeof COURSE_STATUSES];

export const APPROVAL_ACTIONS = {
  SUBMIT_FOR_REVIEW: 'SUBMIT_FOR_REVIEW',
  START_REVIEW: 'START_REVIEW',
  REQUEST_REVISION: 'REQUEST_REVISION',
  APPROVE: 'APPROVE',
  REJECT: 'REJECT',
  PUBLISH: 'PUBLISH',
  UNPUBLISH: 'UNPUBLISH',
  ARCHIVE: 'ARCHIVE',
  RESTORE: 'RESTORE',
} as const;

export type ApprovalAction = typeof APPROVAL_ACTIONS[keyof typeof APPROVAL_ACTIONS];

/**
 * Course approval workflow rules
 */
export const WORKFLOW_TRANSITIONS: Record<CourseStatus, ApprovalAction[]> = {
  [COURSE_STATUSES.DRAFT]: [APPROVAL_ACTIONS.SUBMIT_FOR_REVIEW, APPROVAL_ACTIONS.ARCHIVE],
  [COURSE_STATUSES.SUBMITTED]: [APPROVAL_ACTIONS.START_REVIEW],
  [COURSE_STATUSES.UNDER_REVIEW]: [APPROVAL_ACTIONS.APPROVE, APPROVAL_ACTIONS.REQUEST_REVISION, APPROVAL_ACTIONS.REJECT],
  [COURSE_STATUSES.NEEDS_REVISION]: [APPROVAL_ACTIONS.SUBMIT_FOR_REVIEW, APPROVAL_ACTIONS.ARCHIVE],
  [COURSE_STATUSES.APPROVED]: [APPROVAL_ACTIONS.PUBLISH, APPROVAL_ACTIONS.REQUEST_REVISION],
  [COURSE_STATUSES.PUBLISHED]: [APPROVAL_ACTIONS.UNPUBLISH, APPROVAL_ACTIONS.ARCHIVE],
  [COURSE_STATUSES.ARCHIVED]: [APPROVAL_ACTIONS.RESTORE],
  [COURSE_STATUSES.REJECTED]: [APPROVAL_ACTIONS.RESTORE, APPROVAL_ACTIONS.ARCHIVE],
};

/**
 * Status transitions based on actions
 */
export const ACTION_TRANSITIONS: Record<ApprovalAction, CourseStatus> = {
  [APPROVAL_ACTIONS.SUBMIT_FOR_REVIEW]: COURSE_STATUSES.SUBMITTED,
  [APPROVAL_ACTIONS.START_REVIEW]: COURSE_STATUSES.UNDER_REVIEW,
  [APPROVAL_ACTIONS.REQUEST_REVISION]: COURSE_STATUSES.NEEDS_REVISION,
  [APPROVAL_ACTIONS.APPROVE]: COURSE_STATUSES.APPROVED,
  [APPROVAL_ACTIONS.REJECT]: COURSE_STATUSES.REJECTED,
  [APPROVAL_ACTIONS.PUBLISH]: COURSE_STATUSES.PUBLISHED,
  [APPROVAL_ACTIONS.UNPUBLISH]: COURSE_STATUSES.APPROVED,
  [APPROVAL_ACTIONS.ARCHIVE]: COURSE_STATUSES.ARCHIVED,
  [APPROVAL_ACTIONS.RESTORE]: COURSE_STATUSES.DRAFT,
};

/**
 * Status display information
 */
export const STATUS_INFO: Record<CourseStatus, {
  label: string;
  labelAr: string;
  color: 'gray' | 'yellow' | 'blue' | 'red' | 'green' | 'purple';
  icon: string;
  description: string;
  descriptionAr: string;
}> = {
  [COURSE_STATUSES.DRAFT]: {
    label: 'Draft',
    labelAr: 'مسودة',
    color: 'gray',
    icon: '📝',
    description: 'Course is being created and edited',
    descriptionAr: 'الدورة قيد الإنشاء والتحرير',
  },
  [COURSE_STATUSES.SUBMITTED]: {
    label: 'Submitted',
    labelAr: 'مقدمة للمراجعة',
    color: 'yellow',
    icon: '📤',
    description: 'Course has been submitted for review',
    descriptionAr: 'تم تقديم الدورة للمراجعة',
  },
  [COURSE_STATUSES.UNDER_REVIEW]: {
    label: 'Under Review',
    labelAr: 'قيد المراجعة',
    color: 'blue',
    icon: '👀',
    description: 'Course is being reviewed by administrators',
    descriptionAr: 'الدورة قيد المراجعة من قبل المسؤولين',
  },
  [COURSE_STATUSES.NEEDS_REVISION]: {
    label: 'Needs Revision',
    labelAr: 'تحتاج مراجعة',
    color: 'red',
    icon: '✏️',
    description: 'Course requires changes before approval',
    descriptionAr: 'الدورة تحتاج تعديلات قبل الموافقة',
  },
  [COURSE_STATUSES.APPROVED]: {
    label: 'Approved',
    labelAr: 'موافق عليها',
    color: 'green',
    icon: '✅',
    description: 'Course is approved and ready to publish',
    descriptionAr: 'الدورة موافق عليها وجاهزة للنشر',
  },
  [COURSE_STATUSES.PUBLISHED]: {
    label: 'Published',
    labelAr: 'منشورة',
    color: 'green',
    icon: '🌟',
    description: 'Course is live and available to students',
    descriptionAr: 'الدورة منشورة ومتاحة للطلاب',
  },
  [COURSE_STATUSES.ARCHIVED]: {
    label: 'Archived',
    labelAr: 'مؤرشفة',
    color: 'gray',
    icon: '📦',
    description: 'Course is archived and not visible to students',
    descriptionAr: 'الدورة مؤرشفة وغير مرئية للطلاب',
  },
  [COURSE_STATUSES.REJECTED]: {
    label: 'Rejected',
    labelAr: 'مرفوضة',
    color: 'red',
    icon: '❌',
    description: 'Course has been rejected and cannot be published',
    descriptionAr: 'الدورة مرفوضة ولا يمكن نشرها',
  },
};

/**
 * Action display information
 */
export const ACTION_INFO: Record<ApprovalAction, {
  label: string;
  labelAr: string;
  color: 'gray' | 'yellow' | 'blue' | 'red' | 'green' | 'purple';
  icon: string;
  description: string;
  descriptionAr: string;
  requiresComment?: boolean;
}> = {
  [APPROVAL_ACTIONS.SUBMIT_FOR_REVIEW]: {
    label: 'Submit for Review',
    labelAr: 'تقديم للمراجعة',
    color: 'blue',
    icon: '📤',
    description: 'Submit course for administrator review',
    descriptionAr: 'تقديم الدورة لمراجعة المسؤول',
  },
  [APPROVAL_ACTIONS.START_REVIEW]: {
    label: 'Start Review',
    labelAr: 'بدء المراجعة',
    color: 'blue',
    icon: '👀',
    description: 'Begin reviewing the submitted course',
    descriptionAr: 'بدء مراجعة الدورة المقدمة',
  },
  [APPROVAL_ACTIONS.REQUEST_REVISION]: {
    label: 'Request Revision',
    labelAr: 'طلب مراجعة',
    color: 'yellow',
    icon: '✏️',
    description: 'Request changes to the course',
    descriptionAr: 'طلب تعديلات على الدورة',
    requiresComment: true,
  },
  [APPROVAL_ACTIONS.APPROVE]: {
    label: 'Approve',
    labelAr: 'الموافقة',
    color: 'green',
    icon: '✅',
    description: 'Approve the course for publication',
    descriptionAr: 'الموافقة على الدورة للنشر',
  },
  [APPROVAL_ACTIONS.REJECT]: {
    label: 'Reject',
    labelAr: 'رفض',
    color: 'red',
    icon: '❌',
    description: 'Reject the course permanently',
    descriptionAr: 'رفض الدورة نهائياً',
    requiresComment: true,
  },
  [APPROVAL_ACTIONS.PUBLISH]: {
    label: 'Publish',
    labelAr: 'نشر',
    color: 'green',
    icon: '🌟',
    description: 'Make course available to students',
    descriptionAr: 'جعل الدورة متاحة للطلاب',
  },
  [APPROVAL_ACTIONS.UNPUBLISH]: {
    label: 'Unpublish',
    labelAr: 'إلغاء النشر',
    color: 'yellow',
    icon: '📴',
    description: 'Remove course from student access',
    descriptionAr: 'إزالة الدورة من وصول الطلاب',
    requiresComment: true,
  },
  [APPROVAL_ACTIONS.ARCHIVE]: {
    label: 'Archive',
    labelAr: 'أرشفة',
    color: 'gray',
    icon: '📦',
    description: 'Move course to archive',
    descriptionAr: 'نقل الدورة إلى الأرشيف',
  },
  [APPROVAL_ACTIONS.RESTORE]: {
    label: 'Restore',
    labelAr: 'استعادة',
    color: 'blue',
    icon: '🔄',
    description: 'Restore course from archive',
    descriptionAr: 'استعادة الدورة من الأرشيف',
  },
};

/**
 * Check if an action is allowed for the current status
 */
export function isActionAllowed(currentStatus: CourseStatus, action: ApprovalAction): boolean {
  return WORKFLOW_TRANSITIONS[currentStatus]?.includes(action) || false;
}

/**
 * Get available actions for a course status
 */
export function getAvailableActions(currentStatus: CourseStatus): ApprovalAction[] {
  return WORKFLOW_TRANSITIONS[currentStatus] || [];
}

/**
 * Get the next status after performing an action
 */
export function getNextStatus(action: ApprovalAction): CourseStatus {
  return ACTION_TRANSITIONS[action];
}

/**
 * Validate if a workflow transition is valid
 */
export function validateTransition(
  currentStatus: CourseStatus,
  action: ApprovalAction
): { isValid: boolean; error?: string } {
  if (!isActionAllowed(currentStatus, action)) {
    return {
      isValid: false,
      error: `Action ${action} is not allowed for status ${currentStatus}`,
    };
  }
  
  return { isValid: true };
}

/**
 * Course approval workflow log entry
 */
export interface WorkflowLogEntry {
  id: string;
  courseId: string;
  fromStatus: CourseStatus;
  toStatus: CourseStatus;
  action: ApprovalAction;
  performedBy: string;
  performedAt: string;
  comment?: string;
  metadata?: Record<string, any>;
}

/**
 * Course approval requirements
 */
export interface ApprovalRequirements {
  hasTitle: boolean;
  hasDescription: boolean;
  hasThumbnail: boolean;
  hasModules: boolean;
  hasLessons: boolean;
  hasExamination: boolean;
  hasTranslations: boolean;
  minimumLessons: number;
  requiredLanguages: string[];
}

/**
 * Check course approval requirements
 */
export function checkApprovalRequirements(course: any): {
  isReady: boolean;
  requirements: ApprovalRequirements;
  missingRequirements: string[];
} {
  const requirements: ApprovalRequirements = {
    hasTitle: !!(course.title || course.titleTranslations),
    hasDescription: !!(course.description || course.descriptionTranslations),
    hasThumbnail: !!course.thumbnail,
    hasModules: course.modules && course.modules.length > 0,
    hasLessons: course.lessonCount > 0,
    hasExamination: course.examinationCount > 0,
    hasTranslations: !!(course.titleTranslations && course.descriptionTranslations),
    minimumLessons: 3,
    requiredLanguages: ['ar'],
  };

  const missingRequirements = [];

  if (!requirements.hasTitle) missingRequirements.push('Title is required');
  if (!requirements.hasDescription) missingRequirements.push('Description is required');
  if (!requirements.hasThumbnail) missingRequirements.push('Thumbnail image is required');
  if (!requirements.hasModules) missingRequirements.push('At least one module is required');
  if (!requirements.hasLessons) missingRequirements.push('At least one lesson is required');
  if (course.lessonCount < requirements.minimumLessons) {
    missingRequirements.push(`Minimum ${requirements.minimumLessons} lessons required`);
  }
  if (!requirements.hasExamination) missingRequirements.push('Examination is required');
  if (!requirements.hasTranslations) missingRequirements.push('Arabic translation is required');

  return {
    isReady: missingRequirements.length === 0,
    requirements,
    missingRequirements,
  };
}

/**
 * Get workflow status badge color class
 */
export function getStatusBadgeClass(status: CourseStatus): string {
  const info = STATUS_INFO[status];
  const colorMap = {
    gray: 'bg-gray-100 text-gray-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    blue: 'bg-blue-100 text-blue-800',
    red: 'bg-red-100 text-red-800',
    green: 'bg-green-100 text-green-800',
    purple: 'bg-purple-100 text-purple-800',
  };
  
  return colorMap[info.color];
}

/**
 * Get workflow action button class
 */
export function getActionButtonClass(action: ApprovalAction): string {
  const info = ACTION_INFO[action];
  const colorMap = {
    gray: 'bg-gray-600 hover:bg-gray-700 text-white',
    yellow: 'bg-yellow-600 hover:bg-yellow-700 text-white',
    blue: 'bg-blue-600 hover:bg-blue-700 text-white',
    red: 'bg-red-600 hover:bg-red-700 text-white',
    green: 'bg-green-600 hover:bg-green-700 text-white',
    purple: 'bg-purple-600 hover:bg-purple-700 text-white',
  };
  
  return colorMap[info.color];
}

/**
 * Get workflow progress percentage
 */
export function getWorkflowProgress(status: CourseStatus): number {
  const progressMap: Record<CourseStatus, number> = {
    [COURSE_STATUSES.DRAFT]: 0,
    [COURSE_STATUSES.SUBMITTED]: 20,
    [COURSE_STATUSES.UNDER_REVIEW]: 40,
    [COURSE_STATUSES.NEEDS_REVISION]: 30,
    [COURSE_STATUSES.APPROVED]: 80,
    [COURSE_STATUSES.PUBLISHED]: 100,
    [COURSE_STATUSES.ARCHIVED]: 100,
    [COURSE_STATUSES.REJECTED]: 0,
  };
  
  return progressMap[status] || 0;
}